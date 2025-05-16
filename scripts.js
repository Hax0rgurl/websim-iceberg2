// Main application logic
import { setupUI, updatePlaceholder as updatePlaceholderUI, toggleButtonState, setProgress, resetProgress } from './modules/ui.js'; 
import { generateIceberg, generateResearchText } from './modules/icebergGeneration.js';
import { downloadAllResearch } from './modules/download.js';
import { saveToGallery, openGallery, closeGallery } from './modules/gallery.js';
import { getCurrentUser } from './modules/user.js';

// Global state
let icebergDataGlobal = []; 
let researchTextGlobal = ''; 
let currentUser = null;
let quickMode = false;
let room;
let icebergCardsInstanceGallery = null; 

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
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
      const topic = categoryInput.value.trim();
      const type = topicType.value;
      const levelsVal = parseInt(levelCount.value);
      generateIceberg(topic, type, levelsVal, quickMode, room);
    });
  }
  
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      downloadAllResearch(categoryInput.value.trim(), icebergDataGlobal, topicType.value);
    });
  }
  
  if (topicType) topicType.addEventListener('change', () => updatePlaceholderUI(topicType));
  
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
    });
  }

  if (saveToGalleryBtn) {
    saveToGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection.");
        return;
      }
      saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, icebergDataGlobal, room, currentUser);
    });
  }
  
  if (viewGalleryBtn) {
    viewGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection.");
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
    researchText: researchTextGlobal, 
    currentUser,
    room,
    quickMode,
    icebergCardsInstance: icebergCardsInstanceGallery, 
    setIcebergData(data, researchTextContent) {
      icebergDataGlobal = data; 
      researchTextGlobal = researchTextContent;
      window.icebergApp.icebergData = icebergDataGlobal; 
      window.icebergApp.researchText = researchTextGlobal; 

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
    getResearchText: () => researchTextGlobal, 
  };
  window.icebergApp.setIcebergData([], '');
});