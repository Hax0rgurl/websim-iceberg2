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
  
  // Initialize the particle system
  initParticleSystem();
  
  // Load gallery items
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
  
  // Stop particle animation if it exists
  if (window.galleryAnimationFrame) {
    cancelAnimationFrame(window.galleryAnimationFrame);
    window.galleryAnimationFrame = null;
  }
}

/**
 * Initialize the particle system for the gallery
 */
function initParticleSystem() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
  
  const particles = [];
  const particleColors = ["#9969ff", "#ff69a1", "#69b4ff", "#ff9f69"];
  
  // Create initial particles
  for (let i = 0; i < 50; i++) {
    createParticle(
      Math.random() * canvas.width,
      Math.random() * canvas.height
    );
  }
  
  function createParticle(x, y, isBurst = false) {
    const color = particleColors[
      Math.floor(Math.random() * particleColors.length)
    ];
    
    particles.push({
      x,
      y,
      size: Math.random() * 4 + 1,
      color,
      speedX: (Math.random() - 0.5) * (isBurst ? 8 : 1),
      speedY: (Math.random() - 0.5) * (isBurst ? 8 : 1),
      life: 100,
      maxLife: 100
    });
  }
  
  function animateParticles() {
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
    
    window.galleryAnimationFrame = requestAnimationFrame(animateParticles);
  }
  
  // Start animation
  animateParticles();
  
  // Handle resize
  window.addEventListener("resize", () => {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  });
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

    displayGalleryCards(charts, currentUser, room);

  } catch (error) {
    console.error('Error loading gallery:', error);
    galleryContent.innerHTML = `<p class="no-items-message">Error loading gallery: ${error.message || 'Unknown error'}<br>Please check the console or try again later.</p>`;
  }
}

/**
 * Displays the gallery items as flip cards.
 * @param {Array} charts - Array of chart objects from the database.
 */
function displayGalleryCards(charts, currentUser, room) {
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

    // Create card element
    const cardElement = document.createElement('div');
    cardElement.className = 'gallery-card';
    cardElement.dataset.chartId = chart.id;
    
    // Get chart data
    const createdAt = new Date(chart.created_at || chart.timestamp || Date.now());
    const formattedDate = createdAt.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
    
    const isLiked = currentUser && chart.liked_by && chart.liked_by.includes(currentUser.id);
    const likeCount = chart.likes || 0;
    const previewImage = chart.previewImage || 'https://via.placeholder.com/300?text=No+Preview';
    
    // Get level 1 facts (if available)
    let level1Facts = [];
    if (chart.data && Array.isArray(chart.data)) {
      const level1 = chart.data.find(level => level.depth === 1);
      if (level1 && Array.isArray(level1.facts)) {
        level1Facts = level1.facts.map(fact => fact.name).filter(Boolean);
      }
    }
    
    cardElement.innerHTML = `
      <div class="card-face card-back">
        <div class="card-title">${chart.topic || 'Untitled Iceberg'}</div>
        <div class="card-username">by ${chart.username || 'anonymous'}</div>
        <div class="card-preview" style="background-image: url('${previewImage}')"></div>
        <div class="like-count">
          <span class="like-heart">${isLiked ? '❤️' : '🤍'}</span>
          <span>${likeCount}</span>
        </div>
        <div class="card-date">${formattedDate}</div>
      </div>
      <div class="card-face card-front">
        <div class="card-title">${chart.topic || 'Untitled Iceberg'}</div>
        <div class="card-description">${chart.description || `A ${chart.type || 'custom'} iceberg with ${chart.levels || '?'} levels`}</div>
        
        ${level1Facts.length > 0 ? `
          <div class="card-facts">
            ${level1Facts.map(fact => `<div class="card-fact">${fact}</div>`).join('')}
          </div>
        ` : ''}
        
        <div class="card-actions">
          <button class="card-button view-chart-btn">View Chart</button>
          <button class="card-button like-btn">${isLiked ? 'Unlike' : 'Like'}</button>
        </div>
      </div>
    `;

    // Add event listeners
    cardElement.addEventListener('click', function(e) {
      // Don't flip if clicking on a button
      if (e.target.tagName === 'BUTTON') return;
      
      // Toggle flipped state
      this.classList.toggle('flipped');
      
      // Create sparkle effect
      createSparkleEffect(e.clientX, e.clientY);
    });
    
    const viewButton = cardElement.querySelector('.view-chart-btn');
    viewButton.addEventListener('click', () => loadChart(chart));
    
    if (currentUser) {
      const likeButton = cardElement.querySelector('.like-btn');
      likeButton.addEventListener('click', () => toggleLike(chart.id, likeButton, room, currentUser));
    }

    galleryContent.appendChild(cardElement);
  });
}

/**
 * Creates sparkle effect at the specified coordinates
 */
function createSparkleEffect(x, y) {
  // Create particles burst
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  
  const rect = canvas.getBoundingClientRect();
  const canvasX = x - rect.left;
  const canvasY = y - rect.top;
  
  // Create sparkles
  for (let i = 0; i < 15; i++) {
    const sparkle = document.createElement('div');
    sparkle.className = 'magical-sparkle';
    
    // Random position around the click point
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 30;
    const posX = x + Math.cos(angle) * distance;
    const posY = y + Math.sin(angle) * distance;
    
    // Set position
    sparkle.style.left = `${posX}px`;
    sparkle.style.top = `${posY}px`;
    
    // Random colors
    const colors = ['#9969ff', '#ff69a1', '#69b4ff', '#ffeb3b'];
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
      button.textContent = 'Like';
    } else {
      // Like
      likedBy.push(currentUserId);
      likes++;
      button.textContent = 'Unlike';
    }

    // Update the chart in the database
    await room.collection('iceberg_charts').update(chartId, {
      liked_by: likedBy,
      likes: likes
    });

    // Update card display
    const card = button.closest('.gallery-card');
    const heartIcon = card.querySelector('.like-heart');
    const likeCountElement = card.querySelector('.like-count span:last-child');
    
    if (heartIcon) {
      heartIcon.textContent = isCurrentlyLiked ? '🤍' : '❤️';
    }
    
    if (likeCountElement) {
      likeCountElement.textContent = likes;
    }
    
    // Create sparkle effect on like interaction
    createSparkleEffect(
      button.offsetLeft + button.offsetWidth / 2,
      button.offsetTop + button.offsetHeight / 2
    );

  } catch (error) {
    console.error('Error toggling like:', error);
    alert('Error updating like status: ' + error.message);
  } finally {
    button.disabled = false;
  }
}