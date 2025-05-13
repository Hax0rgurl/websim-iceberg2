import { toggleButtonState } from './ui.js';

// Keep a reference to the IcebergCards instance
let icebergCardsInstance = null;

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
      user: currentUser.username
    });

    // Determine a preview image from the data
    let previewImage = 'https://via.placeholder.com/300?text=Iceberg'; // Default
    const firstFactWithImage = icebergData.flatMap(l => l.facts || []).find(f => f.imageURL && !f.imageURL.includes('placeholder.com'));
    if (firstFactWithImage) {
      previewImage = firstFactWithImage.imageURL;
    }

    // Create a clean copy of the iceberg data to avoid any reference issues
    const cleanIcebergData = JSON.parse(JSON.stringify(icebergData));

    // Generate summary data for the gallery preview
    const factCount = icebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    
    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type,
      levels: parseInt(levels) || icebergData.length,
      data: cleanIcebergData, // Store full data
      timestamp: new Date().toISOString(),
      username: currentUser.username,
      clientId: currentUser.id,
      previewImage: previewImage,
      likes: 0, // Likes might be added later if design accommodates
      liked_by: [],
      factCount: factCount,
      description: `${icebergData.length} levels with ${factCount} facts about ${topic || 'an interesting topic'}.`
    };

    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    console.log("Successfully saved iceberg chart to gallery:", savedItem);

    // If new gallery is open, refresh it
    if (icebergCardsInstance && document.getElementById('galleryModal').style.display === 'block') {
      icebergCardsInstance.loadData();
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
 * Opens the gallery modal and loads items using the new IcebergCards class.
 */
export async function openGallery(room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  
  const galleryModal = document.getElementById('galleryModal');
  const galleryContainerNew = document.getElementById('galleryContainer'); // New gallery container
  const galleryContentOld = document.getElementById('galleryContent'); // Old gallery container

  galleryModal.style.display = 'block';
  
  if (galleryContainerNew) galleryContainerNew.style.display = 'block'; // Show new
  if (galleryContentOld) galleryContentOld.style.display = 'none'; // Hide old

  if (!icebergCardsInstance) {
    if (window.IcebergCards) {
      icebergCardsInstance = new window.IcebergCards(room, currentUser);
    } else {
      console.error("IcebergCards class not found. Gallery cannot be initialized.");
      if (galleryContainerNew) galleryContainerNew.innerHTML = "<p>Error: Gallery component failed to load.</p>";
      return;
    }
  }
  // Ensure canvas is resized if modal was hidden
  if (icebergCardsInstance.canvas && icebergCardsInstance.canvas.offsetParent !== null) {
      icebergCardsInstance.canvas.width = icebergCardsInstance.canvas.offsetWidth;
      icebergCardsInstance.canvas.height = icebergCardsInstance.canvas.offsetHeight;
  }
  icebergCardsInstance.loadData(); // Load or refresh data
}

/**
 * Closes the gallery modal.
 */
export function closeGallery() {
  const galleryModal = document.getElementById('galleryModal');
  galleryModal.style.display = 'none';
  
  // Optionally clear content or hide specific containers if needed
  // const cardsContainer = document.getElementById('cards-container');
  // if (cardsContainer) cardsContainer.innerHTML = ''; 
  if (icebergCardsInstance && icebergCardsInstance.messageContainer) {
      icebergCardsInstance.hideMessage(); // Ensure message card is hidden
  }
}