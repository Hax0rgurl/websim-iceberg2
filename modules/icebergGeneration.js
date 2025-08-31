import { toggleButtonState, setProgress, resetProgress, displayIceberg, showNotification } from './ui.js';
import { generateIcebergData, fetchAllImages } from './api.js';
import { getLevelTitle as getIcebergLevelTitleForDisplay } from './utils/icebergUtils.js';

/**
 * Generates the iceberg chart based on user input.
 * Manages UI state (buttons, progress bar) and calls AI services.
 */
export async function generateIceberg(topic, type, levels, quickMode, room) {
  const generateBtn = document.getElementById('generateBtn');
  const icebergChart = document.getElementById('icebergChart');
  const researchTextEl = document.getElementById('researchText');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  
  if (!topic) {
    alert('Please enter a topic.');
    return;
  }
  
  // Ensure levels are within a reasonable range (3-20).
  levels = Math.min(20, Math.max(3, parseInt(levels) || 5));

  // --- UI Updates: Start Generation ---
  toggleButtonState(generateBtn, true, 'Generating...');
  resetProgress(); // Reset progress bar for new generation.
  icebergChart.innerHTML = '<p>Generating iceberg structure (Stage 1/3)...</p>';
  showNotification("Starting iceberg generation...");
  if (researchTextEl) researchTextEl.textContent = ''; // Clear previous research text from UI.
  let generatedIcebergData = []; 
  if (saveToGalleryBtn) saveToGalleryBtn.disabled = true; // Disable save while generating.

  try {
    localStorage.setItem('lastTopic', topic); // Remember last topic for user convenience.
    setProgress(10); // Initial progress.
    showNotification(`Requesting ${levels} levels for topic: "${topic}"...`);

    // --- Stage 1: Fetch Iceberg Structure from AI ---
    const aiDataResponse = await generateIcebergData(topic, type, levels);
    generatedIcebergData = aiDataResponse.levels;
    setProgress(50); // AI structure generation complete.
    showNotification("Iceberg structure received from AI.");

    // Notify user if AI returned fewer levels than requested.
    if (aiDataResponse.adjustedLevels && aiDataResponse.adjustedLevels < levels) {
      showNotification(`AI adjusted to ${aiDataResponse.adjustedLevels} levels due to complexity/content limits.`);
      const levelCountInput = document.getElementById('levelCount');
      if (levelCountInput) levelCountInput.value = aiDataResponse.adjustedLevels;
    }

    if (!generatedIcebergData || generatedIcebergData.length === 0) {
      throw new Error("Received no valid data from AI. Please try a different topic or fewer levels.");
    }
    
    // --- Stage 2: Generate Research Text (locally) & Prepare for Images ---
    // This uses the 'type' and 'topic' consistent with the generation.
    const currentResearchText = generateResearchText(generatedIcebergData, type, topic); 
    if (researchTextEl) researchTextEl.textContent = currentResearchText; // Update hidden UI element.
    console.log("Research text generated locally:", currentResearchText.substring(0,100) + "...");
    showNotification("Research text compiled.");

    // --- Stage 3: Fetch Images (if not quickMode) ---
    if (!quickMode) {
      icebergChart.innerHTML = '<p>Fetching images for facts (Stage 2/3)...</p>';
      showNotification("Starting image generation for facts...");
      // Pass topic and type for section-level photograph generation
      await fetchAllImages(generatedIcebergData, (factName, status) => {
        showNotification(`Image for "${factName}": ${status}`);
      }, topic, type);
    } else {
      // Assign placeholder images for quick mode (both facts and sections)
      showNotification("Quick mode: Assigning placeholder images.");
      generatedIcebergData.forEach(level => {
        // Section placeholder
        level.sectionImageURL = `https://via.placeholder.com/400x300?text=Level+${level.depth}+Photo`;
        
        // Fact placeholders  
        if (level.facts && Array.isArray(level.facts)) {
          level.facts.forEach(fact => {
            fact.imageURL = `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image')}`;
          });
        }
      });
      setProgress(100); // Quick mode skips image fetching, so jump to 100%.
    }

    // --- Final Stage: Display Iceberg and Update Global State ---
    showNotification("Displaying iceberg chart (Stage 3/3)...");
    displayIceberg(generatedIcebergData, type);
    
    // Update global app state with the new iceberg data AND the generated research text.
    // This makes it available for download and gallery saving.
    window.icebergApp.setIcebergData(generatedIcebergData, currentResearchText); 
    
    if (room && generatedIcebergData.length > 0 && saveToGalleryBtn) {
      saveToGalleryBtn.disabled = false; // Enable save button if successful.
    }
    showNotification("Iceberg generation complete!");
    
  } catch (error) {
    console.error('Error generating iceberg:', error);
    icebergChart.innerHTML = `<p style="color: red;">Error generating iceberg: ${error.message}</p>`;
    showNotification(`Error: ${error.message}`);
    alert('Error generating iceberg: ' + error.message); // Also show an alert for critical errors.
    setProgress(0); 
  } finally {
    toggleButtonState(generateBtn, false, 'Generate'); // Re-enable generate button.
  }
}

/**
 * Generates a detailed text representation of the iceberg data for display or download.
 * @param {Array} levelsData - The array of iceberg levels.
 * @param {string} type - The type of iceberg (e.g., 'custom', 'mystery'). Used for level titles.
 * @param {string} topic - The topic of the iceberg. Used for the header.
 * @returns {string} The generated research text.
 */
export function generateResearchText(levelsData, type, topic) { 
  const researchTextEl = document.getElementById('researchText'); // Still useful for quick UI update of hidden pre tag.
  
  // Ensure levelsData is an array before processing.
  if (!Array.isArray(levelsData)) {
    console.error("generateResearchText: levelsData is not an array.", levelsData);
    return `Error: Invalid data provided for research text generation. Topic: ${topic}, Type: ${type}`;
  }

  const researchContent = levelsData.reduce((acc, level) => {
    // Ensure level is an object and has a depth property for robust processing.
    if (typeof level !== 'object' || level === null || typeof level.depth !== 'number') {
      console.warn("Skipping invalid level structure in generateResearchText:", level);
      return acc; // Skip this malformed level.
    }
    // Use `getIcebergLevelTitleForDisplay` for consistent titling.
    acc += `\n=== Level ${level.depth} - ${getIcebergLevelTitleForDisplay(level.depth, type)} ===\n\n`;
    
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        // Ensure fact is an object.
        if (typeof fact !== 'object' || fact === null) {
          console.warn("Skipping invalid fact structure in generateResearchText:", fact);
          return; // Skip this malformed fact.
        }
        acc += `--- ${fact.name || 'Unnamed Fact'} ---\n`;
        acc += `Description: ${fact.description || 'N/A'}\n`;
        acc += `Significance: ${fact.significance || 'N/A'}\n`;
        if (fact.controversy) { // Only add controversy if it exists.
          acc += `Controversy: ${fact.controversy}\n`;
        }
        acc += `\n`; // Add a blank line for readability between facts.
      });
    } else {
       acc += `No facts available for this level.\n\n`;
    }
    return acc;
  }, `COMPLETE RESEARCH: ${topic ? topic.toUpperCase() : 'UNTITLED ICEBERG'}\nGenerated: ${new Date().toLocaleString()}\nType: ${type || 'custom'}\nLevels: ${levelsData.length}\n`);

  // Update the hidden <pre> tag if it exists. This is for potential direct use or debugging.
  if (researchTextEl) {
    researchTextEl.textContent = researchContent;
  }
  return researchContent; 
}

/**
 * Loads a selected chart from the gallery into the main interface.
 */
export function loadChart(chart) {
  const categoryInput = document.getElementById('categoryInput');
  const topicType = document.getElementById('topicType');
  const levelCountInput = document.getElementById('levelCount'); 
  const icebergChart = document.getElementById('icebergChart');
  const researchTextEl = document.getElementById('researchText'); // UI element
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  
  if (!chart || !chart.data || !Array.isArray(chart.data)) {
    alert("Selected chart data is invalid or incomplete.");
    console.error("Invalid chart data:", chart);
    return;
  }

  // Close gallery modal and message if open
  const galleryModal = document.getElementById('galleryModal');
  if (galleryModal) galleryModal.style.display = 'none';
  if (window.icebergApp && window.icebergApp.icebergCardsInstance && typeof window.icebergApp.icebergCardsInstance.hideMessage === 'function') {
      window.icebergApp.icebergCardsInstance.hideMessage(); 
  }

  // Populate main page controls
  if (categoryInput) categoryInput.value = chart.topic || '';
  if (topicType) topicType.value = chart.type || 'custom';
  if (levelCountInput) levelCountInput.value = chart.levels || chart.data.length || 5;
  
  // Update placeholder if function exists
  if (topicType && window.icebergApp && typeof window.icebergApp.updatePlaceholder === 'function') {
    window.icebergApp.updatePlaceholder(topicType);
  }

  // Display iceberg and generate research text
  icebergChart.innerHTML = '<p>Loading chart...</p>';
  displayIceberg(chart.data, chart.type || 'custom');
  
  const newResearchText = generateResearchText(chart.data, chart.type || 'custom', chart.topic || '');
  if (researchTextEl) researchTextEl.textContent = newResearchText; // Update UI

  // Update global app state with loaded data AND its research text
  window.icebergApp.setIcebergData(chart.data, newResearchText);

  // Enable/disable save button
  if (saveToGalleryBtn) {
      saveToGalleryBtn.disabled = !(window.icebergApp.room && chart.data && chart.data.length > 0);
  }

  // Scroll to the chart
  const chartContainer = document.getElementById('icebergChart') || document.body;
  chartContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

  alert(`Loaded iceberg: "${chart.topic || 'Untitled'}" from gallery.`);
}