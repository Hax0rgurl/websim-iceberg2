// UI related functions
export function setupUI() {
  // Initialize UI elements
  const lastTopic = localStorage.getItem('lastTopic');
  const categoryInput = document.getElementById('categoryInput');
  if (lastTopic && categoryInput) { // Added null check for categoryInput
    categoryInput.value = lastTopic;
  }
}

/**
 * Updates the placeholder text of the category input based on the selected topic type.
 */
export function updatePlaceholder(topicTypeElement) {
  const categoryInput = document.getElementById('categoryInput');
  if (!categoryInput || !topicTypeElement) return; // Added null checks

  const type = topicTypeElement.value;
  let placeholder = 'Enter your topic...'; // Default for 'custom'
  if (type === 'mystery') {
    placeholder = 'e.g., Ancient Civilizations, UFO Sightings...';
  } else if (type === 'danger') {
    placeholder = 'e.g., Natural Disasters, Deep Sea Exploration...';
  } else if (type === 'fiction') {
    placeholder = 'e.g., Lord of the Rings, Star Wars Universe...';
  }
  categoryInput.placeholder = placeholder;
}

/**
 * Toggles the loading state of a button.
 * @param {HTMLElement} button - The button element.
 * @param {boolean} isLoading - Whether the button should be in loading state.
 * @param {string} text - The text to display on the button.
 */
export function toggleButtonState(button, isLoading, text) {
  if (!button) return; // Added null check
  button.disabled = isLoading;
  const span = button.querySelector('span');

  if (isLoading) {
    button.classList.add('generating');
    if (span) {
      span.textContent = text;
    } else {
      button.textContent = text;
    }
  } else {
    button.classList.remove('generating');
    if (span) {
      span.textContent = text;
    } else {
      button.textContent = text;
    }
  }
}

/**
 * Sets the width of the progress bar.
 * @param {number} percentage - The progress percentage (0-100).
 */
export function setProgress(percentage) {
  const progressBar = document.getElementById('progressBar');
  if (!progressBar) return; // Added null check

  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  
  progressBar.classList.remove('timelapse');
  progressBar.style.width = `${100 - clampedPercentage}%`;
  
  if (percentage > 1 && percentage < 5) { // Adjusted condition to avoid triggering too early
    setTimeout(() => {
      progressBar.classList.add('timelapse');
    }, 50);
  }
}

/**
 * Resets the progress bar to 0%.
 */
export function resetProgress() {
  const progressBar = document.getElementById('progressBar');
  if (!progressBar) return; // Added null check
  progressBar.classList.remove('timelapse');
  progressBar.style.width = '100%';
}

/**
 * Generates the HTML content for a fact's detail panel.
 * @param {object} fact - The fact object.
 * @returns {string} - HTML string for the panel content.
 */
export function generateEntryContent(fact) {
  const imageSrc = fact.imageURL || `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image')}`;
  const imageAlt = fact.imagePrompt || fact.name || 'Fact image';

  return `
    <img src="${imageSrc}" alt="${imageAlt}" width="300" height="300" class="float-left" loading="lazy"/>
    <h3>${fact.name || 'Unnamed Fact'}</h3>
    <p><strong>Description:</strong> ${fact.description || 'No description available.'}</p>
    <p><strong>Significance:</strong> ${fact.significance || 'No significance noted.'}</p>
    ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
    <div style="clear: both;"></div>
  `;
}

import { getLevelTitle } from './utils/icebergUtils.js';

/**
 * Displays the generated iceberg chart in the DOM with section photographs.
 * @param {Array} levels - The array of iceberg levels.
 * @param {string} type - The type of iceberg topic.
 */
export function displayIceberg(levels, type) {
  const icebergChart = document.getElementById('icebergChart');
  if (!icebergChart) return; // Added null check
  icebergChart.innerHTML = '';
  
  if (!levels || levels.length === 0) {
    icebergChart.innerHTML = '<p>No iceberg data to display.</p>';
    return;
  }

  levels.forEach((level, levelIndex) => {
    const levelDiv = document.createElement('div');
    levelDiv.className = 'level';
    levelDiv.setAttribute('data-depth', level.depth);
    levelDiv.style.animationDelay = `${levelIndex * 0.15}s`;

    // Add section photograph if available
    if (level.sectionImageURL) {
      const sectionImageDiv = document.createElement('div');
      sectionImageDiv.className = 'section-photograph';
      sectionImageDiv.style.cssText = `
        margin-bottom: 15px;
        text-align: center;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      `;
      
      const sectionImage = document.createElement('img');
      sectionImage.src = level.sectionImageURL;
      sectionImage.alt = `Photograph representing Level ${level.depth} content`;
      sectionImage.style.cssText = `
        width: 100%;
        max-width: 400px;
        height: 250px;
        object-fit: cover;
        border-radius: 8px;
      `;
      sectionImage.loading = 'lazy';
      
      sectionImageDiv.appendChild(sectionImage);
      levelDiv.appendChild(sectionImageDiv);
    }

    const titleEl = document.createElement('h2');
    titleEl.className = 'level-title';
    titleEl.textContent = `Level ${level.depth} - ${getLevelTitle(level.depth, type)}`;
    
    titleEl.addEventListener('click', () => {
      if (window.icebergApp && window.icebergApp.icebergData) {
        const currentLevelData = window.icebergApp.icebergData.find(l => l.depth === level.depth);
        if (currentLevelData) {
            toggleAllFactDetails(currentLevelData.facts, levelDiv);
        }
      }
    });
    
    levelDiv.appendChild(titleEl);

    const entriesList = document.createElement('ul');
    entriesList.className = 'entries';

    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach((fact, factIndex) => {
        const li = document.createElement('li');
        li.textContent = fact.name || 'Unnamed Fact';
        
        li.addEventListener('click', () => {
          if (window.icebergApp && window.icebergApp.icebergData) {
            const currentLevelData = window.icebergApp.icebergData.find(l => l.depth === level.depth);
            if (currentLevelData) {
                toggleAllFactDetails(currentLevelData.facts, levelDiv);
            }
          }
        });
        
        li.style.animationDelay = `${(factIndex * 0.1)}s`;
        entriesList.appendChild(li);
      });
    } else {
      const li = document.createElement('li');
      li.textContent = 'No facts available for this level.';
      li.style.fontStyle = 'italic';
      entriesList.appendChild(li);
    }

    levelDiv.appendChild(entriesList);
    icebergChart.appendChild(levelDiv);
  });
}

/**
 * Toggles all fact details panels in a level simultaneously
 * @param {Array} facts - The array of facts in the level
 * @param {HTMLElement} levelDiv - The level container element
 */
export function toggleAllFactDetails(facts, levelDiv) {
  if (!facts || !Array.isArray(facts) || !levelDiv) return;
  
  const entriesList = levelDiv.querySelector('.entries');
  if (!entriesList) return;
  
  const listItems = Array.from(entriesList.querySelectorAll('li')); // Ensure it's an array
  
  const hasOpenPanels = entriesList.querySelector('.panel-content.active');
  
  entriesList.querySelectorAll('.panel-content').forEach(panel => {
    panel.classList.remove('active');
    panel.style.maxHeight = '0px';
    setTimeout(() => panel.remove(), 500);
  });
  
  if (hasOpenPanels) return;
  
  facts.forEach((fact, index) => {
    if (index < listItems.length) {
      const listItem = listItems[index];
      // Check if this list item is one that should have a panel (i.e., not 'No facts available')
      if (listItem.textContent !== 'No facts available for this level.') {
        const panel = document.createElement('div');
        panel.className = 'panel-content';
        panel.innerHTML = generateEntryContent(fact);
        
        listItem.parentNode.insertBefore(panel, listItem.nextSibling);
        
        void panel.offsetWidth;
        
        panel.classList.add('active');
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
    }
  });
}

/**
 * Displays a temporary notification message on the screen.
 * @param {string} message - The message to display.
 */
export function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add('visible');
  }, 10);

  setTimeout(() => {
    notification.classList.remove('visible');
    notification.classList.add('fade-out');
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 500); 
  }, 5000);
}