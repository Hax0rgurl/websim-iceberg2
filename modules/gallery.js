import { toggleButtonState } from './ui.js';

/**
 * Saves the current iceberg data to the Websim collection.
 */
export async function saveToGallery(topic, type, levels, icebergData, room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  if (!icebergData || icebergData.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }
  if (!currentUser) {
    alert('Cannot save to gallery: User information not available.');
    return;
  }

  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  toggleButtonState(saveToGalleryBtn, true, 'Saving...');

  try {
    console.log("Saving to gallery with data:", {
      topic, 
      type, 
      levels,
      icebergLevels: icebergData.length,
      user: currentUser.username // This is for logging; Websim handles actual username in record
    });

    let previewImage = 'https://via.placeholder.com/300?text=Iceberg';
    const firstFactWithImage = icebergData.flatMap(l => l.facts || []).find(f => f.imageURL && !f.imageURL.includes('placeholder.com'));
    if (firstFactWithImage) {
      previewImage = firstFactWithImage.imageURL;
    }

    // Create a deep copy to avoid modifying the original data or carrying proxies
    const cleanIcebergData = JSON.parse(JSON.stringify(icebergData));
    const factCount = icebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    
    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type, // iceberg type
      levels: parseInt(levels) || icebergData.length,
      data: cleanIcebergData, // The iceberg data itself
      // timestamp: new Date().toISOString(), // Websim handles created_at
      // username: currentUser.username, // Websim handles username
      // clientId: currentUser.id, // Not a standard field for records; username is key
      previewImage: previewImage,
      likes: 0, 
      liked_by: [], 
      factCount: factCount,
      description: `${icebergData.length} levels with ${factCount} facts about ${topic || 'an interesting topic'}.`
    };

    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    console.log("Successfully saved iceberg chart to gallery:", savedItem);

    // The gallery will update automatically via its subscription if it's open.
    // No need to call loadData() explicitly here.

    alert('Your iceberg chart has been saved to the gallery!');

  } catch (error) {
    console.error('Error saving to gallery:', error);
    if (error.stack) console.error(error.stack);
    alert('Error saving to gallery: ' + (error.message || 'Unknown error. Data may be too large or connection issues.'));
  } finally {
    toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
  }
}

/**
 * Opens the gallery modal and loads items using the IcebergCards class.
 */
export async function openGallery(room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  
  const galleryModal = document.getElementById('galleryModal');
  const galleryContainerNew = document.getElementById('galleryContainer');
  const galleryContentOld = document.getElementById('galleryContent');

  if (!galleryModal) return;
  galleryModal.style.display = 'block';
  
  if (galleryContainerNew) galleryContainerNew.style.display = 'block';
  if (galleryContentOld) galleryContentOld.style.display = 'none';

  let currentInstance = window.icebergApp ? window.icebergApp.icebergCardsInstance : null;

  if (!currentInstance) {
    if (window.IcebergCards) {
      // Pass the room from window.icebergApp.room if available, or the direct room parameter.
      const activeRoom = window.icebergApp && window.icebergApp.room ? window.icebergApp.room : room;
      currentInstance = new window.IcebergCards(activeRoom, currentUser);
      if (window.icebergApp) {
        window.icebergApp.setGalleryInstance(currentInstance);
      } else {
        // Fallback if icebergApp global isn't fully set up, though less ideal
        window.icebergCardsInstanceGalleryFallback = currentInstance; 
      }
    } else {
      console.error("IcebergCards class not found. Gallery cannot be initialized.");
      if (galleryContainerNew) galleryContainerNew.innerHTML = "<p>Error: Gallery component failed to load.</p>";
      return;
    }
  }
  
  // Ensure canvas resizes correctly if it's part of the instance
  if (currentInstance.canvas && currentInstance.canvas.offsetParent !== null) {
      currentInstance.canvas.width = currentInstance.canvas.offsetWidth;
      currentInstance.canvas.height = currentInstance.canvas.offsetHeight;
  }
  
  // Load data (which now sets up subscription)
  if (typeof currentInstance.loadData === 'function') {
    currentInstance.loadData();
  }
}

/**
 * Closes the gallery modal.
 */
export function closeGallery() {
  const galleryModal = document.getElementById('galleryModal');
  if(galleryModal) galleryModal.style.display = 'none';
  
  const currentInstance = window.icebergApp ? window.icebergApp.icebergCardsInstance : (window.icebergCardsInstanceGalleryFallback || null);
  if (currentInstance) {
      if (currentInstance.messageContainer) {
          currentInstance.hideMessage();
      }
      // Unsubscribe from data updates when gallery is closed
      if (typeof currentInstance.unsubscribeFromData === 'function') {
          currentInstance.unsubscribeFromData();
      }
  }
}