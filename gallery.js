import { toggleButtonState } from './ui.js';
import { loadChart } from './icebergGeneration.js';

/**
 * Saves the current iceberg data to the Websim collection.
 */
export async function saveToGallery(topic, type, levels, icebergData, room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  if (!icebergData || icebergData.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }
  if (!currentUser) {
    alert('Cannot save to gallery: User information not available.');
    return;
  }

  const saveToGalleryBtn = document.getElementById('saveToGalleryBtn');
  toggleButtonState(saveToGalleryBtn, true, 'Saving...');

  try {
    console.log("Saving to gallery with data:", {
      topic, 
      type, 
      levels,
      icebergLevels: icebergData.length,
      user: currentUser.username
    });

    // Determine a preview image from the data
    let previewImage = 'https://via.placeholder.com/300?text=Iceberg';
    if (icebergData[0]?.facts?.[0]?.imageURL && !icebergData[0].facts[0].imageURL.includes('placeholder.com')) {
      previewImage = icebergData[0].facts[0].imageURL;
    } else {
      // Look for the first available non-placeholder image
      outerLoop:
      for (const level of icebergData) {
        if (level.facts) {
          for (const fact of level.facts) {
            if (fact.imageURL && !fact.imageURL.includes('placeholder.com')) {
              previewImage = fact.imageURL;
              break outerLoop;
            }
          }
        }
      }
    }

    // Create a clean copy of the iceberg data to avoid any reference issues
    const cleanIcebergData = JSON.parse(JSON.stringify(icebergData));

    // Generate summary data for the gallery preview
    const factCount = icebergData.reduce((count, level) => count + (level.facts?.length || 0), 0);
    
    const galleryItem = {
      topic: topic || 'Untitled Iceberg',
      type: type,
      levels: parseInt(levels) || icebergData.length,
      data: cleanIcebergData,
      timestamp: new Date().toISOString(),
      username: currentUser.username,
      clientId: currentUser.id,
      previewImage: previewImage,
      likes: 0,
      liked_by: [],
      factCount: factCount,
      description: `${icebergData.length} levels with ${factCount} facts about ${topic || 'an interesting topic'}.`
    };

    // Use Websim collection API to create the item
    const savedItem = await room.collection('iceberg_charts').create(galleryItem);
    console.log("Successfully saved iceberg chart to gallery:", savedItem);

    // Reload gallery data if modal is open
    const galleryModal = document.getElementById('galleryModal');
    if (galleryModal.style.display === 'block') {
      loadGallery(room, currentUser);
    }

    alert('Your iceberg chart has been saved to the gallery!');

  } catch (error) {
    console.error('Error saving to gallery:', error);
    if (error.stack) console.error(error.stack);
    alert('Error saving to gallery: ' + (error.message || 'Unknown error. Data may be too large or connection issues.'));
  } finally {
    toggleButtonState(saveToGalleryBtn, false, 'Save to Gallery');
  }
}

/**
 * Opens the gallery modal and loads items.
 */
export async function openGallery(room, currentUser) {
  if (!room) {
    alert("Gallery feature requires Websim connection.");
    return;
  }
  
  const galleryModal = document.getElementById('galleryModal');
  galleryModal.style.display = 'block';
  loadGallery(room, currentUser);
}

/**
 * Closes the gallery modal.
 */
export function closeGallery() {
  const galleryModal = document.getElementById('galleryModal');
  galleryModal.style.display = 'none';
  
  const galleryContent = document.getElementById('galleryContent');
  galleryContent.innerHTML = '';
}

/**
 * Loads and displays iceberg charts from the Websim collection.
 */
async function loadGallery(room, currentUser) {
  if (!room) return;
  
  const galleryContent = document.getElementById('galleryContent');
  galleryContent.innerHTML = '<p>Loading gallery...</p>';

  try {
    console.log("Fetching gallery data...");
    const charts = await room.collection('iceberg_charts').getList();
    console.log("Retrieved charts from gallery:", charts);

    if (!charts || charts.length === 0) {
      galleryContent.innerHTML = '<p class="no-items-message">The gallery is empty. Create and save an iceberg to be the first!</p>';
      return;
    }

    displayGalleryItems(charts, currentUser, room);

  } catch (error) {
    console.error('Error loading gallery:', error);
    galleryContent.innerHTML = `<p class="no-items-message">Error loading gallery: ${error.message || 'Unknown error'}<br>Please check the console or try again later.</p>`;
  }
}

/**
 * Displays the gallery items in the modal with expandable card functionality.
 * @param {Array} charts - Array of chart objects from the database.
 */
function displayGalleryItems(charts, currentUser, room) {
  const galleryContent = document.getElementById('galleryContent');
  
  if (!charts || charts.length === 0) {
    galleryContent.innerHTML = '<p class="no-items-message">No iceberg charts found.</p>';
    return;
  }

  galleryContent.innerHTML = '';

  // Sort by creation date
  const sortedCharts = [...charts].sort((a, b) =>
    new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0)
  );

  sortedCharts.forEach(chart => {
    if (!chart || !chart.id) {
      console.warn("Skipping invalid chart data:", chart);
      return;
    }

    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.dataset.chartId = chart.id;

    const createdAt = new Date(chart.created_at || chart.timestamp || Date.now());
    const formattedDate = createdAt.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const isLiked = currentUser && chart.liked_by && chart.liked_by.includes(currentUser.id);
    const likeCount = chart.likes || 0;
    const previewImage = chart.previewImage || 'https://via.placeholder.com/300?text=No+Preview';
    const factCount = chart.factCount || (chart.data ? chart.data.reduce((count, level) => count + (level.facts?.length || 0), 0) : '?');

    item.innerHTML = `
      <div class="gallery-item-header">
        <div class="gallery-img">
          <img src="${previewImage}" alt="Preview for ${chart.topic || 'Untitled'}" loading="lazy">
        </div>
        <div class="gallery-info-box">
          <h3 class="gallery-title">${chart.topic || 'Untitled Iceberg'}</h3>
          <p class="gallery-description">${chart.description || `${chart.levels || '?'} levels of ${chart.type || 'custom'} content.`}</p>
          <p class="gallery-info">Type: ${chart.type || 'custom'} | Levels: ${chart.levels || '?'} | Facts: ${factCount}</p>
          <p class="gallery-info">Created: ${formattedDate}</p>
          <p class="gallery-info">By: <span class="gallery-username">${chart.username || 'anonymous'}</span></p>
          <div class="gallery-actions">
            <div class="gallery-likes">
              <button class="like-button ${isLiked ? 'liked' : ''}" data-id="${chart.id}" aria-label="Like chart" ${!currentUser ? 'disabled' : ''}>
                ${isLiked ? '❤️' : '🤍'}
              </button>
              <span class="like-count">${likeCount}</span>
            </div>
            <div class="button-wrap gallery-button">
              <button class="view-chart-btn" data-id="${chart.id}">
                <span>View Chart</span>
              </button>
              <div class="button-shadow"></div>
            </div>
            <div class="button-wrap gallery-button">
              <button class="toggle-details-btn" data-id="${chart.id}">
                <span>Show Details</span>
              </button>
              <div class="button-shadow"></div>
            </div>
          </div>
        </div>
      </div>
      <div class="gallery-item-details" style="display: none;">
        <div class="gallery-details-content">
          <div class="gallery-details-loading">Loading details...</div>
        </div>
      </div>
    `;

    galleryContent.appendChild(item);

    // Add event listeners
    if (currentUser) {
      const likeButton = item.querySelector('.like-button');
      likeButton.addEventListener('click', () => toggleLike(chart.id, likeButton, room, currentUser));
    }

    const viewButton = item.querySelector('.view-chart-btn');
    viewButton.addEventListener('click', () => loadChart(chart));

    const toggleButton = item.querySelector('.toggle-details-btn');
    toggleButton.addEventListener('click', () => toggleChartDetails(chart.id, room));
  });
}

/**
 * Toggles the detailed view of a chart in the gallery
 */
async function toggleChartDetails(chartId, room) {
  const item = document.querySelector(`.gallery-item[data-chart-id="${chartId}"]`);
  if (!item) return;

  const detailsSection = item.querySelector('.gallery-item-details');
  const toggleButton = item.querySelector('.toggle-details-btn span');
  
  if (detailsSection.style.display === 'none') {
    // Show details
    detailsSection.style.display = 'block';
    toggleButton.textContent = 'Hide Details';
    
    const detailsContent = detailsSection.querySelector('.gallery-details-content');
    
    // Load data if not already loaded
    if (detailsContent.classList.contains('gallery-details-loading') || 
        detailsContent.querySelector('.gallery-details-loading')) {
      
      try {
        const chart = await room.collection('iceberg_charts').get(chartId);
        if (!chart || !chart.data || !Array.isArray(chart.data)) {
          throw new Error("Chart data not found or invalid");
        }
        
        renderChartDetails(chart, detailsContent);
      } catch (error) {
        console.error("Error loading chart details:", error);
        detailsContent.innerHTML = '<p class="error-message">Failed to load chart details. Please try again.</p>';
      }
    }
  } else {
    // Hide details
    detailsSection.style.display = 'none';
    toggleButton.textContent = 'Show Details';
  }
}

/**
 * Renders the chart details inside the expanded card
 */
function renderChartDetails(chart, container) {
  if (!chart || !chart.data || !Array.isArray(chart.data)) {
    container.innerHTML = '<p class="error-message">No data available for this chart</p>';
    return;
  }

  let detailsHTML = `
    <div class="gallery-details-header">
      <h3>${chart.topic || 'Untitled Iceberg'} - Complete Data</h3>
    </div>
    <div class="gallery-details-body">
  `;

  chart.data.forEach(level => {
    detailsHTML += `
      <div class="gallery-level">
        <h4 class="gallery-level-title">Level ${level.depth}: ${level.title || `Level ${level.depth}`}</h4>
        <div class="gallery-level-facts">
    `;

    if (level.facts && level.facts.length > 0) {
      level.facts.forEach(fact => {
        const imageUrl = fact.imageURL || 'https://via.placeholder.com/150?text=No+Image';
        detailsHTML += `
          <div class="gallery-fact">
            <h5>${fact.name || 'Unnamed Fact'}</h5>
            <div class="gallery-fact-content">
              <img src="${imageUrl}" alt="${fact.name || 'Fact image'}" class="gallery-fact-image">
              <div class="gallery-fact-text">
                <p><strong>Description:</strong> ${fact.description || 'No description available.'}</p>
                <p><strong>Significance:</strong> ${fact.significance || 'No significance noted.'}</p>
                ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
              </div>
            </div>
          </div>
        `;
      });
    } else {
      detailsHTML += `<p class="no-facts-message">No facts available for this level</p>`;
    }

    detailsHTML += `
        </div>
      </div>
    `;
  });

  detailsHTML += `</div>`;
  
  container.innerHTML = detailsHTML;
  container.classList.remove('gallery-details-loading');
}

/**
 * Toggles the like status for a chart in the gallery.
 */
async function toggleLike(chartId, button, room, currentUser) {
  if (!room || !currentUser) {
    alert("You must be connected to like charts.");
    return;
  }

  button.disabled = true;

  try {
    // Fetch the latest chart data first to avoid race conditions
    const chart = await room.collection('iceberg_charts').get(chartId);
    if (!chart) throw new Error("Chart not found.");

    const currentUserId = currentUser.id;
    let likedBy = Array.isArray(chart.liked_by) ? [...chart.liked_by] : [];
    let likes = chart.likes || 0;
    const isCurrentlyLiked = likedBy.includes(currentUserId);

    if (isCurrentlyLiked) {
      // Unlike
      likedBy = likedBy.filter(id => id !== currentUserId);
      likes = Math.max(0, likes - 1);
      button.textContent = '🤍';
      button.classList.remove('liked');
    } else {
      // Like
      likedBy.push(currentUserId);
      likes++;
      button.textContent = '❤️';
      button.classList.add('liked');
    }

    // Update the chart in the database
    await room.collection('iceberg_charts').update(chartId, {
      liked_by: likedBy,
      likes: likes
    });

    // Update the like count display immediately
    const likeCountElement = button.nextElementSibling;
    if (likeCountElement && likeCountElement.classList.contains('like-count')) {
      likeCountElement.textContent = likes;
    }

  } catch (error) {
    console.error('Error toggling like:', error);
    alert('Error updating like status: ' + error.message);
    // Revert button state on error
    button.textContent = button.classList.contains('liked') ? '❤️' : '🤍';
  } finally {
    button.disabled = false;
  }
}