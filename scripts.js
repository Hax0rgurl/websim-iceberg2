// Main application logic
import { setupUI, updatePlaceholder as updatePlaceholderUI, toggleButtonState, setProgress, resetProgress, showNotification } from './modules/ui.js'; 
import { generateIceberg, generateResearchText } from './modules/icebergGeneration.js';
import { downloadAllResearch } from './modules/download.js';
import { getCurrentUser } from './modules/user.js';
import { generateIndexHTML } from './modules/exporters/htmlExporter.js';

// Global state variables
let icebergDataGlobal = []; // Holds the current iceberg levels and facts.
let researchTextGlobal = ''; // Holds the complete research text for the current iceberg.
let currentUser = null; // Holds information about the current user.
let room; // WebsimSocket room instance for real-time features.

// Initialize the application once the DOM is fully loaded.
document.addEventListener('DOMContentLoaded', async () => {
  // DOM Element References
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  const openGalleryBtn = document.getElementById('openGalleryBtn');

  // Initialize jQuery behavior for the progress bar animation if jQuery is loaded.
  if (typeof $ !== 'undefined' && generateBtn) { 
    $(generateBtn).click(function() { 
      const progressBarShrinker = $('#progressBar.shrinker');
      if(progressBarShrinker.length) {
        progressBarShrinker.removeClass('timelapse');
        void progressBarShrinker[0].offsetWidth; 
        setTimeout(function() {
          progressBarShrinker.addClass('timelapse'); 
        }, 50); 
      }
    });
  }

  // Initialize WebsimSocket for real-time features.
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize(); 
      console.log("WebsimSocket initialized successfully.");
      
      currentUser = await getCurrentUser(room); 
      if (!currentUser || !currentUser.username || currentUser.username.startsWith('anonymous_')) {
          showNotification("User not fully identified. Some features might be limited.", "warn");
      }
      
    } else {
      console.warn("WebsimSocket not found. Some features might be limited or disabled.");
      showNotification("Websim features are unavailable.", "error");
      currentUser = { username: "local_user", id: "local_" + Date.now() }; 
    }
  } catch (error) {
    console.error("Error initializing WebsimSocket:", error);
    currentUser = { username: "error_user", id: "error_" + Date.now() }; 
    showNotification("Error connecting to Websim. Some features disabled.", "error");
  }

  // Initial UI setup.
  setupUI(); 
  if (topicType) updatePlaceholderUI(topicType); 
  
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }

  // --- Event Listeners ---

  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      const topic = categoryInput.value.trim();
      const type = topicType.value;
      const levelsVal = parseInt(levelCount.value);
      generateIceberg(topic, type, levelsVal, room);
    });
  }
  
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      if (!icebergDataGlobal || icebergDataGlobal.length === 0) {
        showNotification("Please generate an iceberg first to download it.", "warn");
        return;
      }
      downloadAllResearch(categoryInput.value.trim(), icebergDataGlobal, topicType.value);
    });
  }
  
  if (topicType) {
    topicType.addEventListener('change', () => updatePlaceholderUI(topicType));
  }
  
  if (categoryInput) {
    categoryInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') { 
         const topic = categoryInput.value.trim();
         const type = topicType.value;
         const levelsVal = parseInt(levelCount.value);
         generateIceberg(topic, type, levelsVal, room);
      }
    });
  }
  
  // --- Global Application Object ---
  window.icebergApp = {
    icebergData: icebergDataGlobal, 
    researchText: researchTextGlobal, 
    currentUser, 
    room, 
    
    setIcebergData(data, researchTextContent) {
      icebergDataGlobal = data; 
      researchTextGlobal = researchTextContent;
      window.icebergApp.icebergData = icebergDataGlobal; 
      window.icebergApp.researchText = researchTextGlobal;
    },
    
    updatePlaceholder: updatePlaceholderUI, 
    getResearchText: () => researchTextGlobal, 
    showNotification: showNotification, 
  };
  window.icebergApp.setIcebergData([], ''); // Initialize with empty data

  // Deep link: detail view
  const url = new URL(window.location.href);
  if (url.searchParams.get('view') === 'iceberg' && url.searchParams.get('id')) {
    await renderIcebergDetail(url.searchParams.get('id'));
  } else {
    // preload gallery silently
    loadGallery();
  }
});

// Save current iceberg to gallery (persists via Websim records)
async function saveCurrentIcebergToGallery() {
  try {
    if (!room) throw new Error('Realtime unavailable.');
    const data = window.icebergApp.icebergData || [];
    if (!Array.isArray(data) || data.length === 0) {
      showNotification('Generate an iceberg first.'); return;
    }
    const topic = (document.getElementById('categoryInput')?.value || 'Untitled').trim();
    const type = document.getElementById('topicType')?.value || 'custom';
    const research = window.icebergApp.getResearchText ? window.icebergApp.getResearchText() : '';
    const html = generateIndexHTML(topic, data, type, research);
    const previewImage = data?.[0]?.facts?.[0]?.imageURL || null;

    const rec = await room.collection('iceberg').create({
      title: topic,
      topic,
      type,
      levels: data,
      research,
      html,
      previewImage
    });
    showNotification('Saved to gallery.');
    // refresh gallery view if open
    const sec = document.getElementById('gallerySection');
    if (sec && sec.style.display !== 'none') loadGallery();
  } catch (e) {
    console.error(e);
    showNotification(`Save failed: ${e.message}`);
  }
}

// Load and render gallery cards
async function loadGallery() {
  try {
    const res = await fetch('/api/iceberg_backend_server?action=list&limit=50');
    const body = await res.json();
    renderGalleryCards(body.items || []);
  } catch (e) {
    console.error(e);
    renderGalleryCards([]);
  }
}

function renderGalleryCards(items) {
  const wrap = document.getElementById('galleryCards');
  const empty = document.getElementById('galleryEmpty');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!items.length) {
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  items.forEach(item => {
    const summary = (item.levels?.[0]?.facts?.map(f => f.name).join(', ') || '').slice(0, 140);
    const htmlSnippet = (item.html || '').slice(0, 240).replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const img = item.previewImage || 'https://via.placeholder.com/600x360?text=Iceberg';

    const card = document.createElement('article');
    card.style.cssText = 'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:10px;overflow:hidden;text-align:left;';
    card.innerHTML = `
      <div style="aspect-ratio:16/9;background:#111;overflow:hidden;">
        <img src="${img}" alt="${item.title}" style="width:100%;height:100%;object-fit:cover;display:block;">
      </div>
      <div style="padding:12px 14px;">
        <h3 style="margin:0 0 6px 0;font-size:18px;">${item.title}</h3>
        <div style="opacity:.8;font-size:12px;margin-bottom:6px;">Theme: ${item.type} • Levels: ${item.levelsCount || item.levels?.length || 0}</div>
        <p style="margin:6px 0 8px 0;opacity:.95;">${summary || 'No summary available.'}</p>
        <pre style="max-height:84px;overflow:auto;background:rgba(0,0,0,0.25);padding:8px;border-radius:6px;font-size:11px;">${htmlSnippet || '&lt;no html stored&gt;'}</pre>
        <button data-id="${item.id}" class="open-card-btn"><span>Open</span></button>
      </div>
    `;
    wrap.appendChild(card);
  });

  wrap.querySelectorAll('.open-card-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const base = window.baseUrl || (window.location.origin + window.location.pathname);
      window.open(`${base}?view=iceberg&id=${encodeURIComponent(id)}`, '_blank');
    });
  });
}

// Render full iceberg detail view from a saved record id
async function renderIcebergDetail(id) {
  try {
    const res = await fetch(`/api/iceberg_backend_server?action=get&id=${encodeURIComponent(id)}`);
    const body = await res.json();
    if (!body.item) throw new Error('Not found');

    document.querySelector('.controls')?.setAttribute('style','display:none;');
    document.querySelector('.button-group')?.setAttribute('style','display:none;');
    document.getElementById('gallerySection')?.setAttribute('style','display:none;');

    const item = body.item;
    const chart = document.getElementById('icebergChart');
    const researchTextEl = document.getElementById('researchText');

    chart.innerHTML = '<p>Loading saved iceberg...</p>';
    // Use stored levels to render
    if (Array.isArray(item.levels) && item.levels.length) {
      // hydrate globals for interactions
      window.icebergApp.setIcebergData(item.levels, item.research || '');
      // display
      const type = item.type || 'custom';
      const { displayIceberg } = await import('./modules/ui.js');
      displayIceberg(item.levels, type);
      if (researchTextEl) researchTextEl.textContent = item.research || '';
      document.title = `Iceberg 2.0 • ${item.title}`;
    } else {
      chart.innerHTML = '<p>No data in saved iceberg.</p>';
    }
  } catch (e) {
    console.error(e);
    showNotification(`Failed to open: ${e.message}`);
  }
}