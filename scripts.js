// Main application logic
import { setupUI, updatePlaceholder as updatePlaceholderUI, toggleButtonState, setProgress, resetProgress, showNotification } from './modules/ui.js'; 
import { generateIceberg, generateResearchText } from './modules/icebergGeneration.js';
import { downloadAllResearch } from './modules/download.js';
import { saveToGallery, openGallery, closeGallery } from './modules/gallery.js';
import { getCurrentUser } from './modules/user.js';

// Global state variables
let icebergDataGlobal = []; // Holds the current iceberg levels and facts.
let researchTextGlobal = ''; // Holds the complete research text for the current iceberg.
let currentUser = null; // Holds information about the current user.
let quickMode = false; // Flag for quick generation mode (skips image fetching).
let room; // WebsimSocket room instance for real-time features.
let icebergCardsInstanceGallery = null; // Instance of the IcebergCards class for the gallery.

// Initialize the application once the DOM is fully loaded.
document.addEventListener('DOMContentLoaded', async () => {
  // DOM Element References
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  const viewGalleryBtn = document.getElementById('viewGalleryBtn');
  const galleryModal = document.getElementById('galleryModal');
  const closeButton = galleryModal ? galleryModal.querySelector('.close-button') : null;
  const quickModeCheckbox = document.getElementById('quickModeCheckbox');

  // Initialize jQuery behavior for the progress bar animation if jQuery is loaded.
  // This is a visual flair and not critical to core functionality.
  if (typeof $ !== 'undefined' && generateBtn) { 
    $(generateBtn).click(function() { 
      const progressBarShrinker = $('#progressBar.shrinker');
      if(progressBarShrinker.length) {
        progressBarShrinker.removeClass('timelapse'); // Reset animation.
        void progressBarShrinker[0].offsetWidth; // Force reflow to restart animation.
        setTimeout(function() {
          progressBarShrinker.addClass('timelapse'); // Re-apply animation class.
        }, 50); 
      }
    });
  }

  // Initialize WebsimSocket for gallery and user features.
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize(); // Establish connection with Websim room.
      console.log("WebsimSocket initialized successfully.");
      
      currentUser = await getCurrentUser(room); // Fetch current user details.
      // Enable gallery buttons if Websim is connected.
      if(saveToGalleryBtn) saveToGalleryBtn.disabled = false; 
      if(viewGalleryBtn) viewGalleryBtn.disabled = false; 

    } else {
      // Handle case where WebsimSocket is not available (e.g., local development without Websim).
      console.warn("WebsimSocket not found. Gallery features might be limited or disabled.");
      currentUser = { username: "local_user", id: "local_" + Date.now() }; // Fallback user.
      if(saveToGalleryBtn) {
        saveToGalleryBtn.disabled = true;
        saveToGalleryBtn.title = "Gallery requires Websim connection.";
      }
      if(viewGalleryBtn) {
        viewGalleryBtn.disabled = true;
        viewGalleryBtn.title = "Gallery requires Websim connection.";
      }
    }
  } catch (error) {
    // Handle errors during WebsimSocket initialization.
    console.error("Error initializing WebsimSocket:", error);
    currentUser = { username: "error_user", id: "error_" + Date.now() }; // Fallback user on error.
    if(saveToGalleryBtn) saveToGalleryBtn.disabled = true;
    if(viewGalleryBtn) viewGalleryBtn.disabled = true;
    showNotification("Error connecting to Websim. Gallery features may not work.");
  }

  // Initial UI setup.
  setupUI(); // Sets up initial UI elements, like loading last topic.
  if (topicType) updatePlaceholderUI(topicType); // Update input placeholder based on default topic type.
  
  // Restore last used topic from localStorage.
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }
  // Set initial quick mode state from checkbox.
  if (quickModeCheckbox) {
    quickMode = quickModeCheckbox.checked; 
  }

  // --- Event Listeners ---

  // Generate Iceberg Button
  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      const topic = categoryInput.value.trim();
      const type = topicType.value;
      const levelsVal = parseInt(levelCount.value);
      // Core function to generate the iceberg.
      generateIceberg(topic, type, levelsVal, quickMode, room);
    });
  }
  
  // Download All Button
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      // Downloads the current iceberg data as a zip package.
      downloadAllResearch(categoryInput.value.trim(), icebergDataGlobal, topicType.value);
    });
  }
  
  // Topic Type Selector Change
  if (topicType) {
    topicType.addEventListener('change', () => updatePlaceholderUI(topicType));
  }
  
  // Category Input Enter Key
  if (categoryInput) {
    categoryInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') { // Allow generation by pressing Enter.
         const topic = categoryInput.value.trim();
         const type = topicType.value;
         const levelsVal = parseInt(levelCount.value);
         generateIceberg(topic, type, levelsVal, quickMode, room);
      }
    });
  }
  
  // Quick Mode Checkbox Change
  if (quickModeCheckbox) {
    quickModeCheckbox.addEventListener('change', (e) => {
      quickMode = e.target.checked;
      window.icebergApp.quickMode = quickMode; // Update global state.
      showNotification(`Quick Mode ${quickMode ? 'Enabled' : 'Disabled'}.`);
    });
  }

  // Save to Gallery Button
  if (saveToGalleryBtn) {
    saveToGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection.");
        return;
      }
      // Saves the current iceberg to the Websim persistent storage.
      saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, icebergDataGlobal, room, currentUser);
    });
  }
  
  // View Gallery Button
  if (viewGalleryBtn) {
    viewGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection.");
        return;
      }
      // Opens the gallery modal.
      openGallery(room, currentUser); // Removed instance passing, gallery manages its own instance.
    });
  }
  
  // Gallery Modal Close Button
  if (closeButton) {
    closeButton.addEventListener('click', () => closeGallery()); // Removed instance passing.
  }
  
  // Close gallery modal if clicked outside of its content.
  if (galleryModal) {
    window.addEventListener('click', (e) => {
      if (e.target === galleryModal) {
        closeGallery(); // Removed instance passing.
      }
    });
  }
  
  // --- Global Application Object ---
  // `window.icebergApp` provides a central place to access and manage application state and functions.
  // This is useful for inter-module communication and debugging.
  window.icebergApp = {
    icebergData: icebergDataGlobal, // Current iceberg data.
    researchText: researchTextGlobal, // Current research text.
    currentUser, // Current user info.
    room, // Websim room instance.
    quickMode, // Current state of quick mode.
    icebergCardsInstance: null, // Will be set by gallery.js when IcebergCards is instantiated.
    
    /**
     * Updates the global iceberg data and research text.
     * Also enables/disables the "Save to Gallery" button based on data availability and Websim connection.
     * @param {Array} data - The new iceberg data.
     * @param {string} researchTextContent - The new research text.
     */
    setIcebergData(data, researchTextContent) {
      icebergDataGlobal = data; 
      researchTextGlobal = researchTextContent;
      window.icebergApp.icebergData = icebergDataGlobal; // Ensure global object reflects the change.
      window.icebergApp.researchText = researchTextGlobal;

      // Manage "Save to Gallery" button state.
      if (saveToGalleryBtn && room && data && data.length > 0) {
        saveToGalleryBtn.disabled = false;
      } else if (saveToGalleryBtn) {
        saveToGalleryBtn.disabled = true;
      }
    },
    
    /**
     * Stores the instance of the IcebergCards class used by the gallery.
     * @param {Object} instance - The IcebergCards instance.
     */
    setGalleryInstance(instance) { 
        window.icebergApp.icebergCardsInstance = instance;
    },
    
    // Expose UI utility functions globally if needed by other non-module scripts (though ideally everything is a module).
    updatePlaceholder: updatePlaceholderUI, 
    getResearchText: () => researchTextGlobal, // Getter for the current research text.
    showNotification: showNotification, // Expose notification function.
  };
  // Initialize global data with empty values.
  window.icebergApp.setIcebergData([], '');
});