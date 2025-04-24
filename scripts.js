// Main application logic
import { setupUI, updatePlaceholder, toggleButtonState, setProgress, resetProgress } from './modules/ui.js';
import { generateIceberg, loadChart } from './modules/icebergGeneration.js';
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
      $('#progressBar').removeClass('timelapse');
      setTimeout(function() {
        $('#progressBar').addClass('timelapse');
      }, 500);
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
        console.log(`Collection access successful, found ${testCollection.length} items`);
      } catch (collectionError) {
        console.error("Error accessing collection:", collectionError);
        alert("Warning: Gallery features may not work properly due to database access issues.");
      }
      
      currentUser = await getCurrentUser(room);
      console.log("Current user:", currentUser);
    } else {
      console.warn("WebsimSocket not found. Gallery and advanced AI features might be limited.");
      currentUser = { username: "local_user", id: "local_" + Date.now() };
      saveToGalleryBtn.disabled = true;
      viewGalleryBtn.disabled = true;
      saveToGalleryBtn.title = "Gallery requires Websim connection.";
      viewGalleryBtn.title = "Gallery requires Websim connection.";
    }
  } catch (error) {
    console.error("Error initializing WebsimSocket:", error);
    alert("Warning: Gallery features may not work properly due to connection issues.");
    currentUser = { username: "local_user", id: "local_" + Date.now() };
    saveToGalleryBtn.disabled = true;
    viewGalleryBtn.disabled = true;
  }

  // Set initial UI state
  setupUI();
  updatePlaceholder(topicType);
  saveToGalleryBtn.disabled = true;
  
  // Check local storage for last topic
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic) {
    categoryInput.value = lastTopic;
  }

  // Event Listeners
  generateBtn.addEventListener('click', () => {
    generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room, icebergData);
  });
  
  downloadBtn.addEventListener('click', () => {
    downloadAllResearch(categoryInput.value.trim(), icebergData, topicType.value);
  });
  
  topicType.addEventListener('change', () => updatePlaceholder(topicType));
  
  categoryInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
      generateIceberg(categoryInput.value.trim(), topicType.value, parseInt(levelCount.value), quickMode, room, icebergData);
    }
  });
  
  quickModeCheckbox.addEventListener('change', () => {
    quickMode = quickModeCheckbox.checked;
  });

  // Gallery Listeners (try to enable even if initial WebsimSocket setup had issues)
  saveToGalleryBtn.addEventListener('click', () => {
    if (!room) {
      alert("Gallery feature requires Websim connection. Please reload the page and try again.");
      return;
    }
    saveToGallery(categoryInput.value.trim(), topicType.value, levelCount.value, icebergData, room, currentUser);
  });
  
  viewGalleryBtn.addEventListener('click', () => {
    if (!room) {
      alert("Gallery feature requires Websim connection. Please reload the page and try again.");
      return;
    }
    openGallery(room, currentUser);
  });
  
  closeButton.addEventListener('click', closeGallery);
  
  window.addEventListener('click', (e) => {
    if (e.target === galleryModal) {
      closeGallery();
    }
  });
  
  // Event listener for Close Details button in the message container
  const closeDetailsBtn = document.getElementById('close-details-btn');
  if (closeDetailsBtn) {
    closeDetailsBtn.addEventListener('click', () => {
      const messageContainer = document.getElementById('message-container');
      if (messageContainer) {
        messageContainer.classList.remove('visible');
      }
      
      // Unflip all cards
      document.querySelectorAll('.card.flipped').forEach(card => {
        card.classList.remove('flipped');
      });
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
      return icebergData;
    }
  };
});