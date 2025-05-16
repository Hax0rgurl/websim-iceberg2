import { toggleButtonState, showNotification } from './ui.js';
import { getCurrentUser } from './user.js';

/**
 * Saves the current iceberg data to the Websim collection.
 */
export async function saveToGallery(topic, type, levelsInput, icebergData, room, currentUser) {
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');

  if (!room) {
    showNotification("Gallery feature requires Websim connection. Please ensure you are connected.", "error");
    return;
  }
  if (!icebergData || icebergData.length === 0) {
    showNotification('Please generate an iceberg chart first before saving!', 'error');
    return;
  }
  if (!currentUser || !currentUser.username || currentUser.username === 'anonymous' || currentUser.username.startsWith('anonymous_')) {
    showNotification('Cannot save to gallery: Valid user information is required. Please ensure you are logged in.', 'error');
    return;
  }

  toggleButtonState(saveToGalleryBtn, true, 'Saving...');
  showNotification("Attempting to save your iceberg to the gallery...", "info");

  try {
    console.log("Saving to gallery with initial data:", {
      topic, 
      type, 
      levelsInput, 
      icebergDataLength: icebergData.length,
      user: currentUser.username 
    });

    let previewImage = 'https://via.placeholder.com/300x150?text=Iceberg+Preview'; 
    const firstFactWithRealImage = icebergData
      .flatMap(l => l.facts || [])
      .find(f => f.imageURL && !f.imageURL.includes('via.placeholder.com') && !f.imageURL.includes('image.pollinations.ai')); 
    
    if (firstFactWithRealImage) {
      previewImage = firstFactWithRealImage.imageURL;
    } else {
       const firstFactAnyImage = icebergData
        .flatMap(l => l.facts || [])
        .find(f => f.imageURL && !f.imageURL.includes('via.placeholder.com'));
        if (firstFactAnyImage) {
            previewImage = firstFactAnyImage.imageURL;
        }
    }
    console.log("Using preview image:", previewImage);


    let cleanIcebergData;
    try {
        cleanIcebergData = JSON.parse(JSON.stringify(icebergData));
    } catch (e) {
        console.error("Error deep-copying icebergData:", e);
        showNotification("Failed to prepare iceberg data for saving. It might contain invalid content.", "error");
        toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
        return;
    }
    
    const factCount = cleanIcebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    const numericLevels = parseInt(levelsInput) || (cleanIcebergData ? cleanIcebergData.length : 0);

    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type,
      levels: numericLevels,
      data: cleanIcebergData, 
      previewImage: previewImage,
      likes: 0,
      liked_by: {}, 
      factCount: factCount,
      description: `${numericLevels} levels with ${factCount} facts about "${topic || 'an interesting topic'}".`
    };

    console.log("Gallery item to be saved (first 500 chars of data):", {
        ...galleryItem,
        data: JSON.stringify(galleryItem.data).substring(0,500) + "..."
    });
    console.log(`Total size of galleryItem.data (stringified): ${JSON.stringify(galleryItem.data).length} characters`);


    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    
    if (savedItem && savedItem.id) {
        console.log("Successfully saved iceberg chart to gallery:", savedItem);
        showNotification('Your iceberg chart has been saved to the gallery!', 'success');
    } else {
        console.error("Save to gallery: 'create' call returned an unexpected response:", savedItem);
        showNotification("Failed to save to gallery. The server returned an unexpected response.", "error");
    }

  } catch (error) {
    console.error('Error saving to gallery:', error);
    if (error.response && error.response.data) { 
        console.error('Websim error response:', error.response.data);
    }
    if (error.stack) console.error(error.stack);
    
    let errorMessage = 'Error saving to gallery. ';
    if (error.message) {
        errorMessage += error.message;
        if (error.message.toLowerCase().includes("size") || error.message.toLowerCase().includes("too large")) {
            errorMessage += " The iceberg data might be too large to save.";
        }
    } else {
        errorMessage += 'An unknown error occurred. Please check the console for details.';
    }
    showNotification(errorMessage, 'error');
  } finally {
    toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
  }
}

/**
 * Opens the gallery modal and loads items using the IcebergCards class.
 */
export async function openGallery(room, currentUser) {
  if (!room) {
    showNotification("Gallery feature requires Websim connection.", "error");
    return;
  }
  
  const galleryModal = document.getElementById('galleryModal');
  const galleryContainerNew = document.getElementById('galleryContainer'); 
  const galleryContentOld = document.getElementById('galleryContent'); 

  if (!galleryModal) {
      console.error("Gallery modal element not found.");
      showNotification("Cannot open gallery: Modal UI is missing.", "error");
      return;
  }
  galleryModal.style.display = 'block';
  
  if (galleryContainerNew) galleryContainerNew.style.display = 'block'; 
  if (galleryContentOld) galleryContentOld.style.display = 'none';

  let currentInstance = window.icebergApp ? window.icebergApp.icebergCardsInstance : null;

  if (!currentInstance) {
    if (window.IcebergCards) {
      const activeRoom = window.icebergApp && window.icebergApp.room ? window.icebergApp.room : room;
      const activeUser = window.icebergApp && window.icebergApp.currentUser ? window.icebergApp.currentUser : currentUser;
      
      if (!activeRoom) {
          showNotification("Cannot initialize gallery: Websim connection (room) is not available.", "error");
          return;
      }
      if (!activeUser) {
          showNotification("Cannot initialize gallery: User information is not available.", "error");
          return;
      }

      currentInstance = new window.IcebergCards(activeRoom, activeUser);
      if (window.icebergApp) {
        window.icebergApp.setGalleryInstance(currentInstance);
      } else {
        window.icebergCardsInstanceGalleryFallback = currentInstance; 
      }
      console.log("New IcebergCards instance created for gallery.");
    } else {
      console.error("IcebergCards class not found. Gallery cannot be initialized.");
      if (galleryContainerNew) galleryContainerNew.innerHTML = "<p class='no-items-message' style='color: #ff6b6b;'>Error: Gallery component failed to load. (IcebergCards class missing)</p>";
      showNotification("Gallery component is missing. Cannot display gallery.", "error");
      return;
    }
  }
  
  if (currentInstance && currentInstance.canvas && currentInstance.canvas.offsetParent !== null) {
      currentInstance.canvas.width = currentInstance.canvas.offsetWidth;
      currentInstance.canvas.height = currentInstance.canvas.offsetHeight;
      console.log("Gallery canvas resized.");
  }
  
  if (currentInstance && typeof currentInstance.loadData === 'function') {
    showNotification("Loading gallery items...", "info");
    await currentInstance.loadData(); 
  } else if (currentInstance) {
    console.warn("Gallery instance found, but loadData method is missing or not a function.");
    showNotification("Could not load gallery data: internal error.", "error");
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
      if (currentInstance.messageContainer && typeof currentInstance.hideMessage === 'function') {
          currentInstance.hideMessage();
      }
      if (typeof currentInstance.unsubscribeFromData === 'function') {
          currentInstance.unsubscribeFromData();
      } else {
          console.warn("Gallery instance found, but unsubscribeFromData method is missing.");
      }
  }
}