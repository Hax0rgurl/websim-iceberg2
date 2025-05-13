// Main application logic
import { setupUI, updatePlaceholder as updatePlaceholderUI, toggleButtonState, setProgress, resetProgress, showNotification } from './modules/ui.js'; 
import { generateIceberg, generateResearchText, loadChart as loadChartFromIcebergGeneration } from './modules/icebergGeneration.js';
import { saveToGallery, openGallery, closeGallery } from './modules/gallery.js';
import { getCurrentUser } from './modules/user.js';
import { createZipPackage } from './modules/exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from './modules/utils/fileUtils.js';

// Global state
let icebergDataGlobal = []; 
let currentUser = null;
let quickMode = false;
let room;
let icebergCardsInstanceGallery = null; 

// Note: This application does not intentionally use or initialize any audio features.
// Any AudioContext warnings observed in the console are likely from the underlying Websim platform.

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const researchTextEl = document.getElementById('researchText'); 
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  const viewGalleryBtn = document.getElementById('viewGalleryBtn');
  const galleryModal = document.getElementById('galleryModal');
  const closeButton = galleryModal ? galleryModal.querySelector('.close-button') : null;
  const quickModeCheckbox = document.getElementById('quickModeCheckbox');

  // Initialize jQuery behavior for the progress bar if jQuery is available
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

  // Initialize WebsimSocket
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize();
      console.log("WebsimSocket initialized successfully.");
      
      currentUser = await getCurrentUser(room);
      if(saveToGalleryBtn) saveToGalleryBtn.disabled = false;
      if(viewGalleryBtn) viewGalleryBtn.disabled = false;

    } else {
      console.warn("WebsimSocket not found. Gallery features might be limited.");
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
  }

  setupUI();
  if (topicType) updatePlaceholderUI(topicType); 
  
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }
  if (quickModeCheckbox) {
    quickMode = quickModeCheckbox.checked; 
  }

  // Event Listeners
  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room);
    });
  }
  
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      downloadAllResearch(categoryInput.value.trim(), window.icebergApp.icebergData, topicType.value, researchTextEl);
    });
  }
  
  if (topicType) topicType.addEventListener('change', () => updatePlaceholderUI(topicType));
  
  if (categoryInput) {
    categoryInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') {
         generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room);
      }
    });
  }
  
  if (quickModeCheckbox) {
    quickModeCheckbox.addEventListener('change', (e) => {
      quickMode = e.target.checked;
      window.icebergApp.quickMode = quickMode; 
    });
  }

  if (saveToGalleryBtn) {
    saveToGalleryBtn.addEventListener('click', () => {
      if (!room) {
        showNotification("Gallery feature requires Websim connection.");
        return;
      }
      saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, window.icebergApp.icebergData, room, currentUser);
    });
  }
  
  if (viewGalleryBtn) {
    viewGalleryBtn.addEventListener('click', () => {
      if (!room) {
        showNotification("Gallery feature requires Websim connection.");
        return;
      }
      openGallery(room, currentUser, icebergCardsInstanceGallery, (instance) => icebergCardsInstanceGallery = instance);
    });
  }
  
  if (closeButton) closeButton.addEventListener('click', () => closeGallery(icebergCardsInstanceGallery));
  
  if (galleryModal) {
    window.addEventListener('click', (e) => {
      if (e.target === galleryModal) {
        closeGallery(icebergCardsInstanceGallery);
      }
    });
  }
  
  window.icebergApp = {
    icebergData: icebergDataGlobal, 
    currentUser,
    room,
    quickMode,
    icebergCardsInstance: icebergCardsInstanceGallery, 
    setIcebergData(data) {
      icebergDataGlobal = data; 
      window.icebergApp.icebergData = icebergDataGlobal; 
      if (saveToGalleryBtn && room && data && data.length > 0) {
        saveToGalleryBtn.disabled = false;
      } else if (saveToGalleryBtn) {
        saveToGalleryBtn.disabled = true;
      }
    },
    setGalleryInstance(instance) { 
        icebergCardsInstanceGallery = instance;
        window.icebergApp.icebergCardsInstance = instance;
    },
    updatePlaceholder: updatePlaceholderUI, 
  };
  window.icebergApp.setIcebergData(icebergDataGlobal);
  // Make loadChart available globally for gallery cards or other modules if needed
  window.icebergApp.loadChart = (chartData) => {
    if (typeof loadChartFromIcebergGeneration === 'function') {
      loadChartFromIcebergGeneration(chartData);
    } else {
      console.error("loadChart function not available.");
      showNotification("Error: Could not load chart.");
    }
  };
});

/**
 * Creates a zip file containing the iceberg website and research text.
 */
async function downloadAllResearch(category, icebergData, currentTopicType, researchTextElement) {
  if (!category || !icebergData || icebergData.length === 0) {
    showNotification('Please generate an iceberg chart first!');
    return;
  }

  const downloadButton = document.getElementById('downloadBtn');
  
  toggleButtonState(downloadButton, true, 'Packaging...');
  resetProgress(); // Reset progress to 0 before starting package creation
  setProgress(1); // Show a slight initial progress

  try {
    let researchContent = researchTextElement.textContent;
    // Ensure research content is available, generate if not (e.g. if element was hidden or cleared)
    if (!researchContent || researchContent.trim() === "") {
      console.warn("Research text element content is empty or missing, re-generating for download.");
      researchContent = generateResearchText(icebergData, currentTopicType, category);
      if (researchTextElement) researchTextElement.textContent = researchContent; // Update element if exists
    }
    
    // Pass setProgress directly as the progressCallback
    const zipBlob = await createZipPackage(category, icebergData, currentTopicType, researchContent, setProgress);

    triggerDownload(zipBlob, `${sanitizeFilename(category)}_iceberg_website.zip`);
    // setProgress(100); // Progress callback in createZipPackage should handle final 100%

  } catch (error) {
    console.error('Error downloading research package:', error);
    showNotification('Error creating download package: ' + error.message);
    setProgress(0); // Reset progress on error
  } finally {
    toggleButtonState(downloadButton, false, 'Download All');
    // setProgress(100) might be premature if error happened before completion.
    // Let progress naturally complete or reset on error.
    // If successful, progress should already be at 100 from the callback.
    // Add a small delay then reset if not already 100% by error path.
    setTimeout(() => {
        if(document.getElementById('progressBar').style.width !== '100%') { 
            resetProgress(); 
        }
    }, 1500);
  }
}