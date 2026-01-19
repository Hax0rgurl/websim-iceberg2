// Main application logic
import { setupUI, updatePlaceholder as updatePlaceholderUI, toggleButtonState, setProgress, resetProgress, showNotification } from './modules/ui.js'; 
import { generateIceberg, generateResearchText } from './modules/icebergGeneration.js';
import { downloadAllResearch } from './modules/download.js';
import { getCurrentUser } from './modules/user.js';

// Global state variables
let icebergDataGlobal = []; // Holds the current iceberg levels and facts.
let researchTextGlobal = ''; // Holds the complete research text for the current iceberg.
let currentUser = null; // Holds information about the current user.
let room; // WebsimSocket room instance for real-time features.

// Initialize the application once the DOM is fully loaded.
document.addEventListener('DOMContentLoaded', async () => {
  // DOM Element References
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const donateBtn = document.getElementById('donateBtn');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');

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

  // Initialize WebsimSocket for real-time features.
  try {
    if (typeof WebsimSocket !== 'undefined') {
      console.log("Initializing WebsimSocket...");
      room = new WebsimSocket();
      await room.initialize(); 
      console.log("WebsimSocket initialized successfully.");
      
      currentUser = await getCurrentUser(room); 
      if (!currentUser || !currentUser.username || currentUser.username.startsWith('anonymous_')) {
          showNotification("User not fully identified. Some features might be limited.", "warn");
      }
      
    } else {
      console.warn("WebsimSocket not found. Some features might be limited or disabled.");
      showNotification("Websim features are unavailable.", "error");
      currentUser = { username: "local_user", id: "local_" + Date.now() }; 
    }
  } catch (error) {
    console.error("Error initializing WebsimSocket:", error);
    currentUser = { username: "error_user", id: "error_" + Date.now() }; 
    showNotification("Error connecting to Websim. Some features disabled.", "error");
  }

  // Initial UI setup.
  setupUI(); 
  if (topicType) updatePlaceholderUI(topicType); 
  
  const lastTopic = localStorage.getItem('lastTopic');
  if (lastTopic && categoryInput) {
    categoryInput.value = lastTopic;
  }

  // --- Event Listeners ---

  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      const topic = categoryInput.value.trim();
      const type = topicType.value;
      const levelsVal = parseInt(levelCount.value);
      generateIceberg(topic, type, levelsVal, room);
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

  if (donateBtn) {
    donateBtn.addEventListener('click', () => {
      window.websim.postComment({
        content: "Love the Iceberg Generator! Here is a tip to keep the servers cold.",
        credits: 50
      }).catch(err => {
        console.error("Donation flow cancelled or failed", err);
      });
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
         generateIceberg(topic, type, levelsVal, room);
      }
    });
  }
  
  // --- Global Application Object ---
  window.icebergApp = {
    icebergData: icebergDataGlobal, 
    researchText: researchTextGlobal, 
    currentUser, 
    room, 
    
    setIcebergData(data, researchTextContent) {
      icebergDataGlobal = data; 
      researchTextGlobal = researchTextContent;
      window.icebergApp.icebergData = icebergDataGlobal; 
      window.icebergApp.researchText = researchTextGlobal;
    },
    
    updatePlaceholder: updatePlaceholderUI, 
    getResearchText: () => researchTextGlobal, 
    showNotification: showNotification, 
  };
  window.icebergApp.setIcebergData([], ''); // Initialize with empty data
});