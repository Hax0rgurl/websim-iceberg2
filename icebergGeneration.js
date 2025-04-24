import { toggleButtonState, setProgress, resetProgress, displayIceberg } from './ui.js';
import { fetchIcebergData, fetchAllImages } from './api.js';

/**
 * Generates the iceberg chart based on user input.
 * @param {string} topic - The topic for the iceberg chart.
 * @param {string} type - The type of iceberg.
 * @param {number} levels - The number of levels for the iceberg.
 * @param {boolean} quickMode - Whether to use quick mode.
 * @param {object} room - The WebsimSocket room object.
 * @param {Array} icebergData - The existing iceberg data array (to be updated).
 */
export async function generateIceberg(topic, type, levels, quickMode, room, icebergData) {
  const generateBtn = document.getElementById('generateBtn');
  const icebergChart = document.getElementById('icebergChart');
  const researchTextEl = document.getElementById('researchText');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  
  if (!topic) {
    alert('Please enter a topic.');
    return;
  }
  
  levels = Math.min(20, Math.max(3, levels || 5));

  toggleButtonState(generateBtn, true, 'Generating...');
  resetProgress();
  icebergChart.innerHTML = '';
  researchTextEl.textContent = '';
  let newIcebergData = [];
  saveToGalleryBtn.disabled = true;

  try {
    localStorage.setItem('lastTopic', topic);
    newIcebergData = await fetchIcebergData(topic, type, levels);

    if (!newIcebergData || newIcebergData.length === 0) {
      throw new Error("Received no data from AI. Please try again.");
    }

    if (!quickMode) {
      setProgress(50);
      await fetchAllImages(newIcebergData);
    } else {
      newIcebergData.forEach(level => {
        if (level.facts && Array.isArray(level.facts)) {
          level.facts.forEach(fact => {
            fact.imageURL = `https://via.placeholder.com/300?text=${encodeURIComponent(fact.name || 'Mystery')}`;
          });
        } else {
          console.warn(`Level ${level.depth} has missing or invalid facts array.`);
          level.facts = [];
        }
      });
      setProgress(80);
    }

    displayIceberg(newIcebergData, type);
    generateResearchText(newIcebergData, type, topic);

    if (room && newIcebergData.length > 0) {
      saveToGalleryBtn.disabled = false;
    }
    setProgress(100);
    
    // Update the global icebergData reference
    window.icebergApp.setIcebergData(newIcebergData);
    
  } catch (error) {
    console.error('Error generating iceberg:', error);
    alert('Error generating iceberg: ' + error.message);
    setProgress(0);
  } finally {
    toggleButtonState(generateBtn, false, 'Generate');
  }
}

/**
 * Generates a detailed text representation of the iceberg data.
 * @param {Array} levelsData - The array of iceberg levels.
 * @param {string} type - The type of the iceberg topic.
 * @param {string} topic - The main topic of the iceberg.
 */
export function generateResearchText(levelsData, type, topic) {
  const researchTextEl = document.getElementById('researchText');
  
  const researchContent = levelsData.reduce((acc, level) => {
    acc += `\n=== Level ${level.depth} - ${getLevelTitle(level.depth, type)} ===\n\n`;
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        acc += `--- ${fact.name} ---\n`;
        acc += `Description: ${fact.description || 'N/A'}\n`;
        acc += `Significance: ${fact.significance || 'N/A'}\n`;
        if (fact.controversy) {
          acc += `Controversy: ${fact.controversy}\n`;
        }
        acc += `\n`;
      });
    }
    return acc;
  }, `COMPLETE RESEARCH: ${topic.toUpperCase()}\nGenerated: ${new Date().toLocaleString()}\nType: ${type}\nLevels: ${levelsData.length}\n`);

  if (researchTextEl) {
    researchTextEl.textContent = researchContent;
  } else {
    console.warn("researchTextEl not found. Research text won't be displayed/downloaded correctly.");
  }
}

/**
 * Loads a selected chart from the gallery into the main interface.
 * @param {object} chart - The chart object data.
 */
export function loadChart(chart) {
  const categoryInput = document.getElementById('categoryInput');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const icebergChart = document.getElementById('icebergChart');
  const researchTextEl = document.getElementById('researchText');
  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  
  if (!chart || !chart.data || !Array.isArray(chart.data)) {
    alert("Selected chart data is invalid or incomplete.");
    console.error("Invalid chart data:", chart);
    return;
  }

  // Close the gallery modal
  document.getElementById('galleryModal').style.display = 'none';

  // Update form values
  categoryInput.value = chart.topic || '';
  topicType.value = chart.type || 'custom';
  levelCount.value = chart.levels || chart.data.length || 5;
  
  // Update UI
  const updatePlaceholder = new Event('change');
  topicType.dispatchEvent(updatePlaceholder);

  // Load the iceberg data
  const icebergData = chart.data;
  window.icebergApp.setIcebergData(icebergData);

  // Clear current display and research text
  icebergChart.innerHTML = '<p>Loading chart...</p>';
  researchTextEl.textContent = '';

  // Display the loaded chart
  displayIceberg(icebergData, chart.type || 'custom');
  generateResearchText(icebergData, chart.type || 'custom', chart.topic || '');

  // Enable the save button if Websim is available
  saveToGalleryBtn.disabled = !window.icebergApp.room;

  // Scroll to the chart
  const chartContainer = document.getElementById('iceberg-display-area') || icebergChart;
  chartContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

  alert(`Loaded iceberg: "${chart.topic || 'Untitled'}"`);
}

function getLevelTitle(depth, type) {
  // Define title sets
  const dangerTitles = {
    low: ['Surface Skim', 'Shallow Concerns', 'Known Hazards', 'Documented Dangers', 'Serious Incidents'],
    mid: ['High Risk Zones', 'Critical Events', 'Deadly Occurrences', 'Catastrophic Failures', 'Widespread Disasters'],
    high: ['Existential Threats', 'Unprecedented Calamities', 'Nightmarish Realities', 'Civilization Enders?', 'Beyond Comprehension'],
    abyss: ['Theoretical Maximums', 'Cosmic Horrors', 'Reality Breakers', 'Ultimate Annihilation', 'The Final Event']
  };
  
  const mysteryTitles = {
    low: ['Common Knowledge', 'Widely Known', 'Discussed Online', 'Lesser Known Facts', 'Hidden Details'],
    mid: ['Obscure Information', 'Niche Communities', 'Lost Media', 'Unverified Accounts', 'Urban Legends'],
    high: ['Cryptic Clues', 'Deep Web Rumors', 'Forbidden Knowledge', 'Cover-ups & Conspiracies', 'Unexplained Phenomena'],
    abyss: ['Eldritch Secrets', 'Alternate Realities?', 'Beyond Human Understanding', 'The True Abyss', '???']
  };
  
  const customTitles = {
    low: ['Surface Level', 'Commonly Found', 'Well Documented', 'Intermediate Knowledge', 'Specialist Area'],
    mid: ['Advanced Topics', 'Expert Findings', 'Rare Occurrences', 'Obscure Examples', 'Highly Specific Cases'],
    high: ['Cutting Edge', 'Experimental Data', 'Theoretical Concepts', 'Forgotten History', 'Barely Documented'],
    abyss: ['Lost Knowledge', 'Unverified Reports', 'Single Source Claims', 'Pure Speculation', 'The Fringe']
  };

  let titleSet;
  if (type === 'danger') titleSet = dangerTitles;
  else if (type === 'mystery') titleSet = mysteryTitles;
  else titleSet = customTitles;

  const maxDepth = 20;
  const sectionSize = 5;
  let section;
  let index = (depth - 1) % sectionSize;

  if (depth <= 5) section = 'low';
  else if (depth <= 10) section = 'mid';
  else if (depth <= 15) section = 'high';
  else if (depth <= maxDepth) section = 'abyss';
  else return `Level ${depth}`;

  return titleSet[section][index] || `Level ${depth}`;
}