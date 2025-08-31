// Minimal in-browser API shim for /api/iceberg_backend_server
// Serves persisted icebergs from Websim records to the gallery via fetch()

(function attachIcebergBackendShim() {
  if (!window.fetch) return;

  const ORIGINAL_FETCH = window.fetch;
  let roomPromise = null;

  async function getRoom() {
    if (roomPromise) return roomPromise;
    roomPromise = (async () => {
      if (typeof WebsimSocket === 'undefined') return null;
      const r = new WebsimSocket();
      await r.initialize();
      return r;
    })();
    return roomPromise;
  }

  async function waitForRecords(collection, timeoutMs = 2000) {
    // getList can be empty while loading; retry briefly
    const start = Date.now();
    let list = collection.getList();
    while (Date.now() - start < timeoutMs && Array.isArray(list) && list.length === 0) {
      await new Promise(r => setTimeout(r, 150));
      list = collection.getList();
    }
    return list || [];
  }

  async function loadAllIcebergs(room) {
    if (!room) return [];
    const candidates = [
      'iceberg',
      'icebergs',
      'gallery_iceberg',
      'iceberg_v1',
      'iceberg_v2'
    ];

    let all = [];
    for (const name of candidates) {
      try {
        const col = room.collection(name);
        const list = await waitForRecords(col);
        if (Array.isArray(list) && list.length) all = all.concat(list);
      } catch (_) {}
    }

    // Newest first already; normalize shape
    return all.map(rec => {
      const levels = rec.levels || rec.data?.levels || [];
      const firstFactImg =
        levels?.[0]?.facts?.[0]?.imageURL ||
        rec.previewImage ||
        null;
      return {
        id: rec.id,
        username: rec.username,
        created_at: rec.created_at,
        title: rec.title || rec.topic || 'Untitled Iceberg',
        topic: rec.topic || rec.title || 'Unknown',
        type: rec.type || rec.mode || 'custom',
        levelsCount: Array.isArray(levels) ? levels.length : 0,
        previewImage: firstFactImg,
        levels // include raw levels for consumers that need it
      };
    });
  }

  async function handleApiRequest(urlObj) {
    const action = urlObj.searchParams.get('action') || 'list';
    const id = urlObj.searchParams.get('id') || null;

    const room = await getRoom();
    if (!room) {
      return new Response(JSON.stringify({ error: 'WebsimSocket unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const items = await loadAllIcebergs(room);

    if (action === 'get' && id) {
      const item = items.find(i => i.id === id);
      if (!item) {
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404, headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response(JSON.stringify({ item }), {
        status: 200, headers: { 'Content-Type': 'application/json' }
      });
    }

    // list with optional limit
    const limit = Math.max(1, Math.min(200, parseInt(urlObj.searchParams.get('limit') || '50', 10)));
    return new Response(JSON.stringify({ items: items.slice(0, limit) }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  }

  window.fetch = async function patchedFetch(input, init) {
    try {
      const reqUrl = typeof input === 'string' ? input : (input && input.url) || '';
      if (reqUrl && new URL(reqUrl, window.location.href).pathname === '/api/iceberg_backend_server') {
        const urlObj = new URL(reqUrl, window.location.href);
        if (init && init.method && init.method.toUpperCase() !== 'GET') {
          return new Response(JSON.stringify({ error: 'Method not allowed' }), {
            status: 405, headers: { 'Content-Type': 'application/json' }
          });
        }
        return await handleApiRequest(urlObj);
      }
    } catch (_) {
      // fall through to original fetch on any parsing error
    }
    return ORIGINAL_FETCH.apply(this, arguments);
  };
})();