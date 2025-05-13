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
    showNotification('Please enter a topic.');
    return;
  }
  
  levels = Math.min(20, Math.max(3, parseInt(levels) || 5));

  toggleButtonState(generateBtn, true, 'Generating...');
  resetProgress();
  icebergChart.innerHTML = '<p>Generating iceberg structure...</p>';
  researchTextEl.textContent = '';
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
    
    const currentResearchText = generateResearchText(generatedIcebergData, type, topic); 
    researchTextEl.textContent = currentResearchText;
    console.log("Research text generated:", currentResearchText.substring(0,100) + "...");


    if (!quickMode) {
      icebergChart.innerHTML = '<p>Fetching images...</p>';
      await fetchAllImages(generatedIcebergData); 
    } else {
      generatedIcebergData.forEach(level => {
        if (level.facts && Array.isArray(level.facts)) {
          level.facts.forEach(fact => {
            fact.imageURL = `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image')}`;
          });
        }
      });
      setProgress(100); 
    }

    displayIceberg(generatedIcebergData, type);
    
    window.icebergApp.setIcebergData(generatedIcebergData); 
    
    if (room && generatedIcebergData.length > 0 && saveToGalleryBtn) {
      saveToGalleryBtn.disabled = false;
    }
    
  } catch (error) {
    console.error('Error generating iceberg:', error);
    icebergChart.innerHTML = `<p style="color: red;">Error generating iceberg: ${error.message}</p>`;
    showNotification('Error generating iceberg: ' + error.message);
    setProgress(0); 
  } finally {
    toggleButtonState(generateBtn, false, 'Generate');
  }
}

/**
 * Generates a detailed text representation of the iceberg data.
 */
export function generateResearchText(levelsData, type, topic) { 
  const researchTextEl = document.getElementById('researchText');
  
  const researchContent = levelsData.reduce((acc, level) => {
    acc += `\n=== Level ${level.depth} - ${getIcebergLevelTitleForDisplay(level.depth, type)} ===\n\n`;
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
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
  }, `COMPLETE RESEARCH: ${topic.toUpperCase()}\nGenerated: ${new Date().toLocaleString()}\nType: ${type}\nLevels: ${levelsData.length}\n`);

  if (researchTextEl) {
    researchTextEl.textContent = researchContent;
  } else {
    console.warn("researchTextEl not found. Research text won't be displayed/downloaded correctly.");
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
  const researchTextEl = document.getElementById('researchText');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  
  if (!chart || !chart.data || !Array.isArray(chart.data)) {
    showNotification("Selected chart data is invalid or incomplete.");
    console.error("Invalid chart data:", chart);
    return;
  }

  const galleryModal = document.getElementById('galleryModal');
  if (galleryModal) galleryModal.style.display = 'none';
  if (window.IcebergCards && window.icebergApp && window.icebergApp.icebergCardsInstance) {
      window.icebergApp.icebergCardsInstance.hideMessage(); 
  }

  if (categoryInput) categoryInput.value = chart.topic || '';
  if (topicType) topicType.value = chart.type || 'custom';
  if (levelCountInput) levelCountInput.value = chart.levels || chart.data.length || 5;
  
  if (topicType && typeof window.icebergApp.updatePlaceholder === 'function') {
    window.icebergApp.updatePlaceholder(topicType);
  }

  window.icebergApp.setIcebergData(chart.data);

  icebergChart.innerHTML = '<p>Loading chart...</p>';
  researchTextEl.textContent = '';

  displayIceberg(chart.data, chart.type || 'custom');
  const newResearchText = generateResearchText(chart.data, chart.type || 'custom', chart.topic || '');
  researchTextEl.textContent = newResearchText;

  if (saveToGalleryBtn) {
      saveToGalleryBtn.disabled = !(window.icebergApp.room && chart.data && chart.data.length > 0);
  }

  const chartContainer = document.getElementById('icebergChart') || document.body;
  chartContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

  showNotification(`Loaded iceberg: "${chart.topic || 'Untitled'}" from gallery.`);
}