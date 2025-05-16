import { toggleButtonState } from './ui.js';

/**
 * Saves the current iceberg data to the Websim collection.
 * This function acts as part of the "backend" logic for the gallery,
 * by persisting iceberg data using Websim's record storage.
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
      user: currentUser.username
    });

    let previewImage = 'https://via.placeholder.com/300?text=Iceberg';
    const firstFactWithImage = icebergData.flatMap(l => l.facts || []).find(f => f.imageURL && !f.imageURL.includes('placeholder.com'));
    if (firstFactWithImage) {
      previewImage = firstFactWithImage.imageURL;
    }

    const cleanIcebergData = JSON.parse(JSON.stringify(icebergData));
    const factCount = icebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    
    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type,
      levels: parseInt(levels) || icebergData.length,
      data: cleanIcebergData, // The iceberg data itself
      timestamp: new Date().toISOString(),
      username: currentUser.username,
      clientId: currentUser.id,
      previewImage: previewImage,
      likes: 0, // Future feature: like count
      liked_by: [], // Future feature: list of users who liked
      factCount: factCount,
      description: `${icebergData.length} levels with ${factCount} facts about ${topic || 'an interesting topic'}.`
    };

    // Creating a record in the 'iceberg_charts' collection. This is the "save to backend" operation.
    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    console.log("Successfully saved iceberg chart to gallery:", savedItem);

    if (window.icebergApp && window.icebergApp.icebergCardsInstance && document.getElementById('galleryModal').style.display === 'block') {
      window.icebergApp.icebergCardsInstance.loadData(); // Refresh gallery if open
    }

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
 * Manages the IcebergCards instance via window.icebergApp.
 */
export async function openGallery(room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  
  const galleryModal = document.getElementById('galleryModal');
  const galleryContainerNew = document.getElementById('galleryContainer');
  const galleryContentOld = document.getElementById('galleryContent');

  galleryModal.style.display = 'block';
  
  if (galleryContainerNew) galleryContainerNew.style.display = 'block';
  if (galleryContentOld) galleryContentOld.style.display = 'none';

  let currentInstance = window.icebergApp ? window.icebergApp.icebergCardsInstance : null;

  if (!currentInstance) {
    if (window.IcebergCards) {
      currentInstance = new window.IcebergCards(room, currentUser);
      if (window.icebergApp) {
        window.icebergApp.setGalleryInstance(currentInstance);
      } else {
        window.icebergCardsInstanceGalleryFallback = currentInstance;
      }
    } else {
      console.error("IcebergCards class not found. Gallery cannot be initialized.");
      if (galleryContainerNew) galleryContainerNew.innerHTML = "<p>Error: Gallery component failed to load.</p>";
      return;
    }
  }
  
  if (currentInstance.canvas && currentInstance.canvas.offsetParent !== null) {
      currentInstance.canvas.width = currentInstance.canvas.offsetWidth;
      currentInstance.canvas.height = currentInstance.canvas.offsetHeight;
  }
  currentInstance.loadData();

}

/**
 * Closes the gallery modal.
 */
export function closeGallery() {
  const galleryModal = document.getElementById('galleryModal');
  if(galleryModal) galleryModal.style.display = 'none';
  
  const currentInstance = window.icebergApp ? window.icebergApp.icebergCardsInstance : (window.icebergCardsInstanceGalleryFallback || null);
  if (currentInstance && currentInstance.messageContainer) {
      currentInstance.hideMessage();
  }
}