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
  
  // Setup particle canvas
  setupParticleCanvas();
  
  // Load gallery data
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
  
  // Stop particle animation
  if (window.particleAnimationId) {
    cancelAnimationFrame(window.particleAnimationId);
    window.particleAnimationId = null;
  }
  
  // Close message container if open
  const messageContainer = document.getElementById('message-container');
  if (messageContainer) {
    messageContainer.classList.remove('visible');
  }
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

    displayCardGallery(charts, currentUser, room);

  } catch (error) {
    console.error('Error loading gallery:', error);
    galleryContent.innerHTML = `<p class="no-items-message">Error loading gallery: ${error.message || 'Unknown error'}<br>Please check the console or try again later.</p>`;
  }
}

/**
 * Displays the gallery items using the card-based design
 * @param {Array} charts - Array of chart objects from the database.
 */
function displayCardGallery(charts, currentUser, room) {
  const galleryContent = document.getElementById('galleryContent');
  galleryContent.innerHTML = '';
  
  if (!charts || charts.length === 0) {
    galleryContent.innerHTML = '<p class="no-items-message">No iceberg charts found.</p>';
    return;
  }

  // Sort by creation date
  const sortedCharts = [...charts].sort((a, b) =>
    new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0)
  );

  sortedCharts.forEach(chart => {
    if (!chart || !chart.id) {
      console.warn("Skipping invalid chart data:", chart);
      return;
    }

    const cardElement = document.createElement("div");
    cardElement.className = "card";
    cardElement.dataset.chartId = chart.id;
    
    // Calculate chart statistics
    const createdAt = new Date(chart.created_at || chart.timestamp || Date.now());
    const formattedDate = createdAt.toLocaleDateString();
    const isLiked = currentUser && chart.liked_by && chart.liked_by.includes(currentUser.id);
    const likeCount = chart.likes || 0;
    const previewImage = chart.previewImage || 'https://via.placeholder.com/300?text=No+Preview';
    const factCount = chart.factCount || (chart.data ? chart.data.reduce((count, level) => count + (level.facts?.length || 0), 0) : '?');
    
    // Create emoji symbol based on chart type
    let symbol = '🧊';
    if (chart.type === 'mystery') symbol = '🔍';
    else if (chart.type === 'danger') symbol = '⚠️';
    
    cardElement.innerHTML = `
      <div class="card-face card-back"></div>
      <div class="card-face card-front">
        <div class="card-preview" style="background-image: url('${previewImage}')"></div>
        <div class="card-symbol">${symbol}</div>
        <div class="card-title">${chart.topic || 'Untitled Iceberg'}</div>
        <div class="card-desc">${chart.description || `${chart.levels || '?'} levels of ${chart.type || 'custom'} content.`}</div>
        <div class="card-bottom">
          <div class="card-stats">
            <span>Levels: ${chart.levels || '?'}</span>
            <span>Facts: ${factCount}</span>
          </div>
          <div class="card-likes">
            <span>${isLiked ? '❤️' : '🤍'}</span>
            <span>${likeCount}</span>
          </div>
        </div>
      </div>
    `;

    // Add a slight random rotation for natural look
    const randomRotation = Math.random() * 4 - 2;
    cardElement.style.transform = `rotateZ(${randomRotation}deg)`;

    // Add event listeners
    cardElement.addEventListener("click", () => showIcebergDetails(chart, room, currentUser, cardElement));

    galleryContent.appendChild(cardElement);
  });
}

/**
 * Shows the details of an iceberg chart in the message container
 */
function showIcebergDetails(chart, room, currentUser, cardElement) {
  if (!chart) return;
  
  // Create magical effect
  createMagicalEffect(cardElement);
  
  // Flip the card
  cardElement.classList.add('flipped');
  
  // Get message elements
  const messageContainer = document.getElementById('message-container');
  const messageTitle = document.getElementById('message-title');
  const messageText = document.getElementById('message-text');
  const loadButton = document.getElementById('load-iceberg-btn');
  const closeButton = document.getElementById('close-details-btn');
  
  // Set content
  messageTitle.textContent = chart.topic || 'Untitled Iceberg';
  
  // Create detailed content
  let detailsHTML = `
    <div class="iceberg-details">
      <p><strong>Type:</strong> ${chart.type || 'custom'}</p>
      <p><strong>Created by:</strong> ${chart.username || 'anonymous'}</p>
      <p><strong>Date:</strong> ${new Date(chart.created_at || chart.timestamp || Date.now()).toLocaleString()}</p>
      <p><strong>Total Levels:</strong> ${chart.levels || chart.data?.length || '?'}</p>
      <p><strong>Total Facts:</strong> ${chart.factCount || '?'}</p>
      <p><strong>Description:</strong> ${chart.description || 'No description available.'}</p>
      <hr>
      <h3>Preview of Levels</h3>
  `;
  
  // Add preview of levels
  if (chart.data && Array.isArray(chart.data)) {
    chart.data.slice(0, 3).forEach(level => {
      detailsHTML += `
        <div class="level-preview">
          <h4>Level ${level.depth}: ${level.title || `Level ${level.depth}`}</h4>
          <ul>
      `;
      
      if (level.facts && level.facts.length > 0) {
        level.facts.forEach(fact => {
          detailsHTML += `<li>${fact.name || 'Unnamed Fact'}</li>`;
        });
      } else {
        detailsHTML += `<li>No facts available</li>`;
      }
      
      detailsHTML += `</ul></div>`;
    });
    
    if (chart.data.length > 3) {
      detailsHTML += `<p>...and ${chart.data.length - 3} more levels</p>`;
    }
  } else {
    detailsHTML += `<p>No level data available</p>`;
  }
  
  detailsHTML += `</div>`;
  messageText.innerHTML = detailsHTML;
  
  // Setup button handlers
  loadButton.onclick = () => {
    loadChart(chart);
    messageContainer.classList.remove('visible');
    cardElement.classList.remove('flipped');
    closeGallery();
  };
  
  closeButton.onclick = () => {
    messageContainer.classList.remove('visible');
    cardElement.classList.remove('flipped');
  };
  
  // Show the message container
  messageContainer.classList.add('visible');
  
  // Create particles burst
  createParticleBurst();
}

/**
 * Creates a magical effect around an element
 */
function createMagicalEffect(element) {
  if (!element) return;
  
  // Get element position
  const rect = element.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  
  // Create sparkles
  for (let i = 0; i < 15; i++) {
    const sparkle = document.createElement("div");
    sparkle.className = "magical-sparkle";
    
    // Random position around the card
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 100;
    const posX = centerX + Math.cos(angle) * distance;
    const posY = centerY + Math.sin(angle) * distance;
    
    // Set position
    sparkle.style.left = `${posX}px`;
    sparkle.style.top = `${posY}px`;
    
    // Random color
    const colors = ["#9969ff", "#ff69a1", "#ffeb3b", "#69b4ff"];
    sparkle.style.background = colors[Math.floor(Math.random() * colors.length)];
    
    // Random size
    const size = Math.random() * 8 + 3;
    sparkle.style.width = `${size}px`;
    sparkle.style.height = `${size}px`;
    
    // Add to DOM
    document.body.appendChild(sparkle);
    
    // Remove after animation
    setTimeout(() => {
      sparkle.remove();
    }, 1000);
  }
  
  // Create particles around the element
  for (let i = 0; i < 20; i++) {
    createParticle(centerX, centerY, true);
  }
}

/**
 * Creates a burst of particles at the center of the screen
 */
function createParticleBurst() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  
  for (let i = 0; i < 30; i++) {
    createParticle(centerX, centerY, true);
  }
}

// Particle system
let particles = [];
const particleColors = ["#9969ff", "#ff69a1", "#69b4ff", "#ff9f69"];

/**
 * Sets up the particle canvas
 */
function setupParticleCanvas() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  // Reset canvas
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  
  // Clear existing particles
  particles = [];
  
  // Create initial particles
  for (let i = 0; i < 50; i++) {
    createParticle(
      Math.random() * canvas.width,
      Math.random() * canvas.height
    );
  }
  
  // Start animation
  if (window.particleAnimationId) {
    cancelAnimationFrame(window.particleAnimationId);
  }
  animateParticles(ctx, canvas);
}

/**
 * Creates a particle
 */
function createParticle(x, y, isBurst = false) {
  const color = particleColors[Math.floor(Math.random() * particleColors.length)];
  
  const particle = {
    x,
    y,
    size: Math.random() * 4 + 1,
    color,
    speedX: (Math.random() - 0.5) * (isBurst ? 8 : 1),
    speedY: (Math.random() - 0.5) * (isBurst ? 8 : 1),
    life: 100,
    maxLife: 100
  };
  
  particles.push(particle);
}

/**
 * Animates the particles
 */
function animateParticles(ctx, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Update and draw particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    
    // Update position
    p.x += p.speedX;
    p.y += p.speedY;
    
    // Slowly reduce speed
    p.speedX *= 0.99;
    p.speedY *= 0.99;
    
    // Reduce life
    p.life--;
    
    // Calculate opacity based on life
    const opacity = p.life / p.maxLife;
    
    // Draw
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = `${p.color}${Math.floor(opacity * 255)
      .toString(16)
      .padStart(2, "0")}`;
    ctx.fill();
    
    // Remove dead particles
    if (p.life <= 0) {
      particles.splice(i, 1);
      i--;
      
      // Create new background particle to maintain density
      if (particles.length < 50) {
        createParticle(
          Math.random() * canvas.width,
          Math.random() * canvas.height
        );
      }
    }
  }
  
  window.particleAnimationId = requestAnimationFrame(() => animateParticles(ctx, canvas));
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