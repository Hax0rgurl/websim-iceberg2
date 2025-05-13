// UI related functions
export function setupUI() {
  // Initialize UI elements
  const lastTopic = localStorage.getItem('lastTopic');
  const categoryInput = document.getElementById('categoryInput');
  if (lastTopic) {
    categoryInput.value = lastTopic;
  }
}

/**
 * Updates the placeholder text of the category input based on the selected topic type.
 */
export function updatePlaceholder(topicTypeElement) {
  const categoryInput = document.getElementById('categoryInput');
  const type = topicTypeElement.value;
  let placeholder = 'Enter your topic...'; // Default for 'custom'
  if (type === 'mystery') {
    placeholder = 'e.g., Ancient Civilizations, UFO Sightings...';
  } else if (type === 'danger') {
    placeholder = 'e.g., Natural Disasters, Deep Sea Exploration...';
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
  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  
  // Remove any existing animation class
  progressBar.classList.remove('timelapse');
  
  // Set the width manually based on the percentage
  progressBar.style.width = `${100 - clampedPercentage}%`;
  
  // If progress is starting (near 0), add the timelapse animation class
  if (percentage > 1 && percentage < 5) {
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
  progressBar.classList.remove('timelapse');
  progressBar.style.width = '100%';
}

/**
 * Generates the HTML content for a fact's detail panel.
 * @param {object} fact - The fact object.
 * @returns {string} - HTML string for the panel content.
 */
export function generateEntryContent(fact) {
  const imageSrc = fact.imageURL || `https://via.placeholder.com/300?text=${encodeURIComponent(fact.name || 'Image')}`;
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
 * Displays the generated iceberg chart in the DOM.
 * @param {Array} levels - The array of iceberg levels.
 * @param {string} type - The type of iceberg topic.
 */
export function displayIceberg(levels, type) {
  const icebergChart = document.getElementById('icebergChart');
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

    const titleEl = document.createElement('h2');
    titleEl.className = 'level-title';
    titleEl.textContent = `Level ${level.depth} - ${getLevelTitle(level.depth, type)}`;
    
    // Add click event to title - this will toggle all facts in the level
    titleEl.addEventListener('click', () => {
      toggleAllFactDetails(level.facts, levelDiv);
    });
    
    levelDiv.appendChild(titleEl);

    const entriesList = document.createElement('ul');
    entriesList.className = 'entries';

    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach((fact, factIndex) => {
        const li = document.createElement('li');
        li.textContent = fact.name || 'Unnamed Fact';
        
        // Change li click to toggle all fact details in the level
        li.addEventListener('click', () => {
          toggleAllFactDetails(level.facts, levelDiv);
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
  
  const listItems = entriesList.querySelectorAll('li');
  
  // Check if any panels are currently open
  const hasOpenPanels = entriesList.querySelector('.panel-content.active');
  
  // First, remove all existing panels
  entriesList.querySelectorAll('.panel-content').forEach(panel => {
    panel.classList.remove('active');
    panel.style.maxHeight = '0px';
    setTimeout(() => panel.remove(), 500);
  });
  
  // If we had open panels, we're done (we just closed them)
  if (hasOpenPanels) return;
  
  // Otherwise, create and open all panels
  facts.forEach((fact, index) => {
    if (index < listItems.length) {
      const listItem = listItems[index];
      const panel = document.createElement('div');
      panel.className = 'panel-content';
      panel.innerHTML = generateEntryContent(fact);
      
      // Insert after the list item
      listItem.parentNode.insertBefore(panel, listItem.nextSibling);
      
      // Force reflow
      void panel.offsetWidth;
      
      // Open the panel
      panel.classList.add('active');
      panel.style.maxHeight = panel.scrollHeight + "px";
    }
  });
}

/**
 * DEPRECATED: Now using toggleAllFactDetails instead
 * Toggles the visibility of the detailed information panel for a fact.
 */
export function toggleFactDetails(fact, element) {
  // This function is kept for backward compatibility
  // but we now use toggleAllFactDetails instead
  const levelDiv = element.closest('.level');
  const facts = window.icebergApp.icebergData.find(level => 
    level.depth === parseInt(levelDiv.dataset.depth)
  )?.facts || [];
  
  toggleAllFactDetails(facts, levelDiv);
}

export { getLevelTitle } from './utils/icebergUtils.js';

/**
 * Displays a temporary notification message on the screen.
 * @param {string} message - The message to display.
 */
export function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  document.body.appendChild(notification);

  // Trigger fade in
  setTimeout(() => {
    notification.classList.add('visible');
  }, 10);

  // Fade out and remove after 5 seconds
  setTimeout(() => {
    notification.classList.remove('visible');
    notification.classList.add('fade-out');
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 500); // Wait for fade-out animation
  }, 5000);
}