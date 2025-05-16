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
// let icebergCardsInstanceGallery = null; // Instance managed by window.icebergApp.icebergCardsInstance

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

  // Initialize WebsimSocket for gallery and user features.
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize(); 
      console.log("WebsimSocket initialized successfully.");
      
      currentUser = await getCurrentUser(room); 
      if (!currentUser || !currentUser.username || currentUser.username.startsWith('anonymous_')) {
          showNotification("User not fully identified. Gallery features might be limited.", "warn");
          // Disable buttons if user is not properly identified, but allow viewing if room exists
          if(saveToGalleryBtn) {
              saveToGalleryBtn.disabled = true;
              saveToGalleryBtn.title = "Saving to gallery requires a fully identified user.";
          }
          if(viewGalleryBtn && !room) viewGalleryBtn.disabled = true; // Only disable view if room also failed

      } else {
        if(saveToGalleryBtn) saveToGalleryBtn.disabled = false; // Initially enable if room and user are good
        if(viewGalleryBtn) viewGalleryBtn.disabled = false; 
      }
      
      // If icebergDataGlobal is already populated (e.g. from a previous generation before a page refresh if state was saved)
      // and user/room are now valid, re-evaluate saveToGalleryBtn state.
      if (saveToGalleryBtn && room && currentUser && currentUser.username && !currentUser.username.startsWith('anonymous_') && icebergDataGlobal && icebergDataGlobal.length > 0) {
          saveToGalleryBtn.disabled = false;
      } else if (saveToGalleryBtn) {
          // If user is not valid, or no data, keep it disabled or disable it.
          saveToGalleryBtn.disabled = true;
      }


    } else {
      console.warn("WebsimSocket not found. Gallery features might be limited or disabled.");
      showNotification("Websim features are unavailable. Gallery is disabled.", "error");
      currentUser = { username: "local_user", id: "local_" + Date.now() }; 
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
    console.error("Error initializing WebsimSocket:", error);
    currentUser = { username: "error_user", id: "error_" + Date.now() }; 
    if(saveToGalleryBtn) saveToGalleryBtn.disabled = true;
    if(viewGalleryBtn) viewGalleryBtn.disabled = true;
    showNotification("Error connecting to Websim. Gallery features disabled.", "error");
  }

  // Initial UI setup.
  setupUI(); 
  if (topicType) updatePlaceholderUI(topicType); 
  
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }
  if (quickModeCheckbox) {
    quickMode = quickModeCheckbox.checked; 
  }

  // --- Event Listeners ---

  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      const topic = categoryInput.value.trim();
      const type = topicType.value;
      const levelsVal = parseInt(levelCount.value);
      generateIceberg(topic, type, levelsVal, quickMode, room);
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
         generateIceberg(topic, type, levelsVal, quickMode, room);
      }
    });
  }
  
  if (quickModeCheckbox) {
    quickModeCheckbox.addEventListener('change', (e) => {
      quickMode = e.target.checked;
      window.icebergApp.quickMode = quickMode; 
      showNotification(`Quick Mode ${quickMode ? 'Enabled' : 'Disabled'}. ${quickMode ? 'Images will be placeholders.' : 'Full images will be generated.'}`, "info");
    });
  }

  if (saveToGalleryBtn) {
    saveToGalleryBtn.addEventListener('click', () => {
      if (!room) {
        showNotification("Gallery feature requires Websim connection.", "error");
        return;
      }
       if (!currentUser || !currentUser.username || currentUser.username.startsWith('anonymous_')) {
        showNotification('Cannot save to gallery: A valid user session is required.', 'error');
        return;
      }
      if (!icebergDataGlobal || icebergDataGlobal.length === 0) {
        showNotification('Please generate an iceberg chart first before saving!', 'error');
        return;
      }
      saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, icebergDataGlobal, room, currentUser);
    });
  }
  
  if (viewGalleryBtn) {
    viewGalleryBtn.addEventListener('click', () => {
      if (!room) {
        showNotification("Gallery feature requires Websim connection.", "error");
        return;
      }
       if (!currentUser) { // currentUser might be null if websim init failed partially
        showNotification("Cannot view gallery: User information is unavailable.", "error");
        return;
      }
      openGallery(room, currentUser); 
    });
  }
  
  if (closeButton) {
    closeButton.addEventListener('click', () => closeGallery()); 
  }
  
  if (galleryModal) {
    window.addEventListener('click', (e) => {
      if (e.target === galleryModal) {
        closeGallery(); 
      }
    });
  }
  
  // --- Global Application Object ---
  window.icebergApp = {
    icebergData: icebergDataGlobal, 
    researchText: researchTextGlobal, 
    currentUser, 
    room, 
    quickMode, 
    icebergCardsInstance: null, 
    
    setIcebergData(data, researchTextContent) {
      icebergDataGlobal = data; 
      researchTextGlobal = researchTextContent;
      window.icebergApp.icebergData = icebergDataGlobal; 
      window.icebergApp.researchText = researchTextGlobal;

      if (saveToGalleryBtn && room && currentUser && currentUser.username && !currentUser.username.startsWith('anonymous_') && data && data.length > 0) {
        saveToGalleryBtn.disabled = false;
      } else if (saveToGalleryBtn) {
        saveToGalleryBtn.disabled = true;
         if (!room || !currentUser || !currentUser.username || currentUser.username.startsWith('anonymous_')) {
            saveToGalleryBtn.title = "Saving requires a valid user and Websim connection.";
        } else if (!data || data.length === 0) {
            saveToGalleryBtn.title = "Generate an iceberg to enable saving.";
        }
      }
    },
    
    setGalleryInstance(instance) { 
        window.icebergApp.icebergCardsInstance = instance;
    },
    
    updatePlaceholder: updatePlaceholderUI, 
    getResearchText: () => researchTextGlobal, 
    showNotification: showNotification, 
  };
  window.icebergApp.setIcebergData([], ''); // Initialize with empty data, disables save button initially
});
