import { toggleButtonState, setProgress, resetProgress, displayIceberg, showNotification } from './ui.js';
import { generateIcebergData, fetchAllImages } from './api.js';
import { getLevelTitle as getIcebergLevelTitleForDisplay } from './utils/icebergUtils.js';

/**
 * Generates the iceberg chart based on user input.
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
  
  levels = Math.min(20, Math.max(3, parseInt(levels) || 5));

  toggleButtonState(generateBtn, true, 'Generating...');
  resetProgress();
  icebergChart.innerHTML = '<p>Generating iceberg structure...</p>';
  researchTextEl.textContent = ''; // Clear previous research text from UI
  let generatedIcebergData = []; 
  if (saveToGalleryBtn) saveToGalleryBtn.disabled = true;

  try {
    localStorage.setItem('lastTopic', topic);
    setProgress(10); 

    const aiDataResponse = await generateIcebergData(topic, type, levels);
    generatedIcebergData = aiDataResponse.levels;
    setProgress(50); 

    if (aiDataResponse.adjustedLevels && aiDataResponse.adjustedLevels < levels) {
      showNotification(`Generated ${aiDataResponse.adjustedLevels} levels instead of ${levels} due to complexity or content limits.`);
      const levelCountInput = document.getElementById('levelCount');
      if (levelCountInput) levelCountInput.value = aiDataResponse.adjustedLevels;
    }

    if (!generatedIcebergData || generatedIcebergData.length === 0) {
      throw new Error("Received no data from AI. Please try again.");
    }
    
    // Generate and store research text. This will also update the hidden <pre> tag.
    // It's important that this uses the 'type' and 'topic' consistent with the generation.
    const currentResearchText = generateResearchText(generatedIcebergData, type, topic); 
    if (researchTextEl) researchTextEl.textContent = currentResearchText; // Update UI element if it exists
    console.log("Research text generated:", currentResearchText.substring(0,100) + "...");


    if (!quickMode) {
      icebergChart.innerHTML = '<p>Fetching images...</p>';
      await fetchAllImages(generatedIcebergData); 
    } else {
      // Assign placeholder images for quick mode
      generatedIcebergData.forEach(level => {
        if (level.facts && Array.isArray(level.facts)) {
          level.facts.forEach(fact => {
            fact.imageURL = `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image')}`;
          });
        }
      });
      setProgress(100); // Quick mode skips image fetching, so jump to 100%
    }

    displayIceberg(generatedIcebergData, type);
    
    // Update global app state with the new iceberg data AND the generated research text
    window.icebergApp.setIcebergData(generatedIcebergData, currentResearchText); 
    
    if (room && generatedIcebergData.length > 0 && saveToGalleryBtn) {
      saveToGalleryBtn.disabled = false;
    }
    
  } catch (error) {
    console.error('Error generating iceberg:', error);
    icebergChart.innerHTML = `<p style="color: red;">Error generating iceberg: ${error.message}</p>`;
    alert('Error generating iceberg: ' + error.message);
    setProgress(0); 
  } finally {
    toggleButtonState(generateBtn, false, 'Generate');
  }
}

/**
 * Generates a detailed text representation of the iceberg data.
 * @param {Array} levelsData - The array of iceberg levels.
 * @param {string} type - The type of iceberg (e.g., 'custom', 'mystery').
 * @param {string} topic - The topic of the iceberg.
 * @returns {string} The generated research text.
 */
export function generateResearchText(levelsData, type, topic) { 
  const researchTextEl = document.getElementById('researchText'); // Still useful for quick UI update
  
  // Ensure levelsData is an array before reducing
  if (!Array.isArray(levelsData)) {
    console.error("generateResearchText: levelsData is not an array.", levelsData);
    return `Error: Invalid data provided for research text generation. Topic: ${topic}, Type: ${type}`;
  }

  const researchContent = levelsData.reduce((acc, level) => {
    // Ensure level is an object and has a depth property
    if (typeof level !== 'object' || level === null || typeof level.depth !== 'number') {
      console.warn("Skipping invalid level structure in generateResearchText:", level);
      return acc;
    }
    acc += `\n=== Level ${level.depth} - ${getIcebergLevelTitleForDisplay(level.depth, type)} ===\n\n`;
    
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        // Ensure fact is an object
        if (typeof fact !== 'object' || fact === null) {
          console.warn("Skipping invalid fact structure in generateResearchText:", fact);
          return;
        }
        acc += `--- ${fact.name || 'Unnamed Fact'} ---\n`;
        acc += `Description: ${fact.description || 'N/A'}\n`;
        acc += `Significance: ${fact.significance || 'N/A'}\n`;
        if (fact.controversy) {
          acc += `Controversy: ${fact.controversy}\n`;
        }
        acc += `\n`;
      });
    } else {
       acc += `No facts available for this level.\n\n`;
    }
    return acc;
  }, `COMPLETE RESEARCH: ${topic ? topic.toUpperCase() : 'UNTITLED'}\nGenerated: ${new Date().toLocaleString()}\nType: ${type || 'custom'}\nLevels: ${levelsData.length}\n`);

  // Update the hidden pre tag if it exists, for potential direct use or debugging
  if (researchTextEl) {
    researchTextEl.textContent = researchContent;
  } else {
    // This is not critical if the function returns the content, but good to know.
    console.warn("Research <pre> element not found. UI won't show raw text, but download should use returned content.");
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