import { toggleButtonState, showNotification } from './ui.js';
import { getCurrentUser } from './user.js';

/**
 * Saves the current iceberg data to the Websim collection.
 * FIXED: Added comprehensive error handling and logging to debug save issues
 */
export async function saveToGallery(topic, type, levelsInput, icebergData, room, currentUser) {
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');

  if (!room) {
    showNotification("Gallery feature requires Websim connection. Please ensure you are connected.", "error");
    console.error("Gallery save failed: No room connection");
    return;
  }
  if (!icebergData || icebergData.length === 0) {
    showNotification('Please generate an iceberg chart first before saving!', 'error');
    console.error("Gallery save failed: No iceberg data");
    return;
  }
  if (!currentUser || !currentUser.username || currentUser.username === 'anonymous' || currentUser.username.startsWith('anonymous_')) {
    showNotification('Cannot save to gallery: Valid user information is required. Please ensure you are logged in.', 'error');
    console.error("Gallery save failed: Invalid user", currentUser);
    return;
  }

  toggleButtonState(saveToGalleryBtn, true, 'Saving...');
  showNotification("Saving iceberg to gallery...", "info");
  console.log("Starting gallery save process...");

  try {
    // FIXED: Better preview image selection
    let previewImage = 'https://via.placeholder.com/300x150?text=Iceberg+Preview'; 
    const firstFactWithRealImage = icebergData
      .flatMap(l => l.facts || [])
      .find(f => f.imageURL && !f.imageURL.includes('via.placeholder.com')); 
    
    if (firstFactWithRealImage) {
      previewImage = firstFactWithRealImage.imageURL;
      console.log("Using real image as preview:", previewImage);
    } else {
      console.log("No real images found, using placeholder");
    }

    // FIXED: Deep copy with error handling
    let cleanIcebergData;
    try {
        cleanIcebergData = JSON.parse(JSON.stringify(icebergData));
        console.log("Successfully deep-copied iceberg data");
    } catch (e) {
        console.error("Error deep-copying icebergData:", e);
        showNotification("Failed to prepare iceberg data for saving. Data contains circular references.", "error");
        toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
        return;
    }
    
    const factCount = cleanIcebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    const numericLevels = parseInt(levelsInput) || (cleanIcebergData ? cleanIcebergData.length : 0);

    // FIXED: More robust gallery item structure
    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type || 'custom',
      levels: numericLevels,
      data: cleanIcebergData, 
      previewImage: previewImage,
      likes: 0,
      liked_by: {}, 
      factCount: factCount,
      description: `${numericLevels} levels with ${factCount} facts about "${topic || 'an interesting topic'}".`,
      // FIXED: Add timestamp for better debugging
      created_at: new Date().toISOString(),
      // FIXED: Add user info for debugging
      created_by: currentUser.username
    };

    console.log("Prepared gallery item:", {
        topic: galleryItem.topic,
        type: galleryItem.type,
        levels: galleryItem.levels,
        factCount: galleryItem.factCount,
        dataSize: JSON.stringify(galleryItem.data).length,
        username: galleryItem.created_by
    });

    // FIXED: Added verbose save process with try-catch
    console.log("Attempting to save to collection 'iceberg_charts'...");
    showNotification("Uploading to gallery database...", "info");
    
    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    
    console.log("Save operation completed. Response:", savedItem);
    
    if (savedItem && savedItem.id) {
        console.log("Successfully saved iceberg chart to gallery with ID:", savedItem.id);
        showNotification('Your iceberg chart has been saved to the gallery successfully!', 'success');
        
        // FIXED: Force refresh gallery if it's open
        if (window.icebergApp && window.icebergApp.icebergCardsInstance) {
            console.log("Refreshing gallery display...");
            setTimeout(() => {
                if (window.icebergApp.icebergCardsInstance.loadData) {
                    window.icebergApp.icebergCardsInstance.loadData();
                }
            }, 1000); // Give the database a moment to update
        }
        
    } else {
        console.error("Save to gallery: 'create' call returned unexpected response:", savedItem);
        showNotification("Failed to save to gallery. The server returned an unexpected response.", "error");
    }

  } catch (error) {
    console.error('Error saving to gallery:', error);
    
    // FIXED: Better error messages
    let errorMessage = 'Error saving to gallery: ';
    if (error.message) {
        errorMessage += error.message;
        if (error.message.toLowerCase().includes("size") || error.message.toLowerCase().includes("too large")) {
            errorMessage += " The iceberg data might be too large to save.";
        } else if (error.message.toLowerCase().includes("network")) {
            errorMessage += " Network connection issue.";
        } else if (error.message.toLowerCase().includes("permission")) {
            errorMessage += " Permission denied - check your login status.";
        }
    } else {
        errorMessage += 'Unknown error occurred. Check console for details.';
    }
    
    showNotification(errorMessage, 'error');
    console.error("Full error details:", error);
    
    // FIXED: Log the stack trace for debugging
    if (error.stack) {
        console.error("Error stack:", error.stack);
    }
    
  } finally {
    toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
  }
}

/**
 * Opens the gallery modal and loads items using the IcebergCards class.
 * FIXED: Better error handling and logging for gallery opening
 */
export async function openGallery(room, currentUser) {
  console.log("Opening gallery...");
  
  if (!room) {
    showNotification("Gallery feature requires Websim connection.", "error");
    console.error("Cannot open gallery: No room connection");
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
  
  console.log("Showing gallery modal...");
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
          console.error("Gallery init failed: No active room");
          return;
      }
      if (!activeUser) {
          showNotification("Cannot initialize gallery: User information is not available.", "error");
          console.error("Gallery init failed: No active user");
          return;
      }

      console.log("Creating new IcebergCards instance...");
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
  
  // FIXED: Canvas resize with error handling
  if (currentInstance && currentInstance.canvas && currentInstance.canvas.offsetParent !== null) {
      try {
          currentInstance.canvas.width = currentInstance.canvas.offsetWidth;
          currentInstance.canvas.height = currentInstance.canvas.offsetHeight;
          console.log("Gallery canvas resized successfully.");
      } catch (error) {
          console.error("Error resizing gallery canvas:", error);
      }
  }
  
  // FIXED: Load data with better error handling
  if (currentInstance && typeof currentInstance.loadData === 'function') {
    console.log("Loading gallery data...");
    showNotification("Loading gallery items...", "info");
    try {
        await currentInstance.loadData(); 
        console.log("Gallery data loaded successfully.");
    } catch (error) {
        console.error("Error loading gallery data:", error);
        showNotification("Failed to load gallery data. Check console for details.", "error");
    }
  } else if (currentInstance) {
    console.warn("Gallery instance found, but loadData method is missing or not a function.");
    showNotification("Could not load gallery data: internal error.", "error");
  }
}

/**
 * Closes the gallery modal.
 */
export function closeGallery() {
  console.log("Closing gallery...");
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