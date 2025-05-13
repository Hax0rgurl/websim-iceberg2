// Main application logic
import { setupUI, updatePlaceholder, toggleButtonState, setProgress, resetProgress } from './modules/ui.js';
import { generateIceberg } from './modules/icebergGeneration.js';
import { downloadAllResearch } from './modules/download.js';
import { saveToGallery, openGallery, closeGallery } from './modules/gallery.js';
import { getCurrentUser } from './modules/user.js';

// Global state
let icebergData = [];
let currentUser = null;
let quickMode = false;
let room;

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
  const closeButton = document.querySelector('.close-button');
  const quickModeCheckbox = document.getElementById('quickModeCheckbox');
  const progressBar = document.getElementById('progressBar');

  // Initialize jQuery behavior for the progress bar if jQuery is available
  if (typeof $ !== 'undefined') {
    $("#generateBtn").click(function() {
      const progressBarShrinker = $('#progressBar.shrinker');
      if(progressBarShrinker.length) {
        progressBarShrinker.removeClass('timelapse');
        setTimeout(function() {
          progressBarShrinker.addClass('timelapse');
        }, 100);
      }
    });
  }

  // Initialize WebsimSocket for multiplayer and database (if available)
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize();
      console.log("WebsimSocket initialized successfully");
      
      // Test the collection access
      try {
        const testCollection = await room.collection('iceberg_charts').getList();
        console.log(`Collection 'iceberg_charts' access successful, found ${testCollection.length} items`);
      } catch (collectionError) {
        console.error("Error accessing collection 'iceberg_charts':", collectionError);
        alert("Warning: Gallery features may not work properly due to database access issues with 'iceberg_charts'.");
      }
      
      currentUser = await getCurrentUser(room);
      console.log("Current user:", currentUser);
      if(saveToGalleryBtn) saveToGalleryBtn.disabled = false;
      if(viewGalleryBtn) viewGalleryBtn.disabled = false;

    } else {
      console.warn("WebsimSocket not found. Gallery and advanced AI features might be limited.");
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
    alert("Warning: Gallery features may not work properly due to connection issues.");
    currentUser = { username: "local_user", id: "local_" + Date.now() };
    if(saveToGalleryBtn) saveToGalleryBtn.disabled = true;
    if(viewGalleryBtn) viewGalleryBtn.disabled = true;
  }

  // Set initial UI state
  setupUI();
  updatePlaceholder(topicType);
  
  // Check local storage for last topic
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }

  // Event Listeners
  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room, icebergData);
    });
  }
  
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      downloadAllResearch(categoryInput.value.trim(), window.icebergApp.icebergData, topicType.value);
    });
  }
  
  if (topicType) topicType.addEventListener('change', () => updatePlaceholder(topicType));
  
  if (categoryInput) {
    categoryInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') {
        generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room, icebergData);
      }
    });
  }
  
  if (quickModeCheckbox) {
    quickModeCheckbox.addEventListener('change', () => {
      quickMode = quickModeCheckbox.checked;
    });
  }

  // Gallery Listeners
  if (saveToGalleryBtn) {
    saveToGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection. Please reload the page and try again.");
        return;
      }
      saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, window.icebergApp.icebergData, room, currentUser);
    });
  }
  
  if (viewGalleryBtn) {
    viewGalleryBtn.addEventListener('click', () => {
      if (!room) {
        alert("Gallery feature requires Websim connection. Please reload the page and try again.");
        return;
      }
      openGallery(room, currentUser);
    });
  }
  
  if (closeButton) closeButton.addEventListener('click', closeGallery);
  
  if (galleryModal) {
    window.addEventListener('click', (e) => {
      if (e.target === galleryModal) {
        closeGallery();
      }
    });
  }
  
  // Make necessary functions and data available to other modules
  window.icebergApp = {
    icebergData,
    currentUser,
    room,
    quickMode,
    setIcebergData(data) {
      icebergData = data; 
      window.icebergApp.icebergData = data;
      if (saveToGalleryBtn && room && data && data.length > 0) {
        saveToGalleryBtn.disabled = false;
      } else if (saveToGalleryBtn) {
        saveToGalleryBtn.disabled = true;
      }
      return icebergData;
    },
  };
  window.icebergApp.setIcebergData(icebergData);
});