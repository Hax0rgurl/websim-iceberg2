import { createZipPackage } from './modules/exporters/zipExporter.js';
import { triggerDownload, sanitizeFilename } from './modules/utils/fileUtils.js';
import { getLevelTitle as getIcebergLevelTitle } from './modules/utils/icebergUtils.js';

class IcebergCards {
    constructor(room, currentUser) {
        this.room = room;
        this.currentUser = currentUser;

        // DOM element references
        this.cardsContainer = document.getElementById("cards-container");
        this.messageContainer = document.getElementById("message-container");
        this.messageTitle = document.getElementById("message-title");
        this.messageTextContent = document.getElementById("message-text-content");
        this.closeMessageBtn = document.getElementById("closeMessageBtn");
        this.downloadMessageBtn = document.getElementById("downloadMessageBtn");
        
        this.canvas = document.getElementById("particle-canvas");
        this.ctx = this.canvas ? this.canvas.getContext("2d") : null;

        // State variables
        this.icebergEntries = []; // Stores fetched iceberg entries from the database.
        this.particles = []; // For canvas particle animation.
        this.particleColors = ["#9969ff", "#ff69a1", "#69b4ff", "#ff9f69"];
        this.selectedCardData = null; // Data of the currently selected/revealed card.
        this.isRevealed = false; // Flag if the message/details panel is open.
        this.unsubscribeGallery = null; // Function to unsubscribe from Websim data updates.

        this.init();
    }

    init() {
        // Event listener for closing the details message.
        if (this.closeMessageBtn) {
            this.closeMessageBtn.addEventListener("click", () => this.hideMessage());
        }
        // Event listener for downloading the selected iceberg from the details message.
        if (this.downloadMessageBtn) {
            this.downloadMessageBtn.addEventListener("click", () => this.downloadSelectedIceberg());
        }

        // Setup canvas for particle effects if available.
        if (this.canvas && this.ctx) {
            this.setupCanvas();
            this.animateParticles(); // Start animation loop.
        } else {
            console.warn("Canvas for particle effects not found or context could not be created.");
        }
    }

    /**
     * Loads iceberg entries from Websim's persistent record storage using a subscription.
     * The subscription automatically updates the UI when data changes in the 'iceberg_charts' collection.
     */
    async loadData() {
        if (!this.room) {
            console.error("Websim room not available for loading gallery data.");
            if (this.cardsContainer) this.cardsContainer.innerHTML = "<p class='no-items-message' style='color: #ff6b6b;'>Error: Connection not available.</p>";
            return;
        }

        // If an existing subscription is active for this instance, clean it up before creating a new one.
        // This prevents multiple subscriptions if `loadData` is called multiple times on the same instance.
        if (this.unsubscribeGallery) {
            console.warn("loadData called while a subscription was already active. Cleaning up old subscription.");
            this.unsubscribeGallery();
            this.unsubscribeGallery = null;
        }
        
        try {
            // Display a loading message while data is being fetched.
            if (this.cardsContainer) {
                 this.cardsContainer.innerHTML = "<p class='no-items-message'>Loading gallery items...</p>";
            }

            // Subscribe to the 'iceberg_charts' collection.
            // The callback function will be invoked initially with the current data,
            // and then subsequently whenever the data changes in the collection.
            this.unsubscribeGallery = this.room.collection('iceberg_charts').subscribe(entries => {
                // Check if the gallery (specifically cardsContainer) is still part of the visible DOM.
                // `offsetParent` will be null if the element or its parents are `display:none`.
                // This prevents attempting to update UI that isn't visible, which can be inefficient.
                if (!this.cardsContainer || this.cardsContainer.offsetParent === null) {
                    console.log("Gallery cards container is not visible, deferring UI update from subscription.");
                    // Store data so it's fresh if gallery becomes visible later, but don't render yet.
                    this.icebergEntries = entries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                    return;
                }

                console.log(`Gallery subscription update: Received ${entries.length} iceberg entries.`);
                // Sort entries by creation date, newest first.
                this.icebergEntries = entries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                this.createCardsUI(); // Re-render the cards UI with the new/updated entries.
            });
            // Note: The subscription fires immediately with the current list, so a separate `getList()` call is not needed here.

        } catch (error) {
            console.error("Error setting up gallery data subscription:", error);
            if (this.cardsContainer) this.cardsContainer.innerHTML = "<p class='no-items-message' style='color: #ff6b6b;'>Error loading gallery. Check console.</p>";
        }
    }
    
    /**
     * Unsubscribes from gallery data updates.
     * This should be called when the gallery is closed or the component is destroyed
     * to prevent memory leaks and unnecessary background updates.
     */
    unsubscribeFromData() {
        if (this.unsubscribeGallery) {
            this.unsubscribeGallery(); // Call the unsubscribe function returned by `room.collection().subscribe()`.
            this.unsubscribeGallery = null;
            console.log("Unsubscribed from gallery data updates.");
        }
    }

    createCardsUI() {
        if (!this.cardsContainer) {
            console.error("Cards container not found in createCardsUI.");
            return;
        }
        this.cardsContainer.innerHTML = ""; // Clear previous cards
        
        if (this.icebergEntries.length === 0) {
            this.cardsContainer.innerHTML = "<p class='no-items-message'>The gallery is empty. Create and save an iceberg to be the first!</p>";
            return;
        }

        this.icebergEntries.forEach((entry, index) => {
            const cardElement = document.createElement("div");
            cardElement.className = "card";

            const symbol = this.getSymbolForType(entry.type);
            const level1Facts = entry.data?.[0]?.facts;
            let level1Summary = "Level 1: No facts available.";
            if (level1Facts && level1Facts.length > 0) {
                level1Summary = `Level 1: ${level1Facts.map(f => f.name).slice(0, 2).join(', ')}${level1Facts.length > 2 ? '...' : ''}`;
            }
            
            const shortDesc = entry.description || `${entry.levels || (entry.data ? entry.data.length : '?')} levels about ${entry.topic || 'an interesting topic'}.`;

            cardElement.innerHTML = `
                <div class="card-face card-back">
                    <div class="card-symbol">${symbol}</div>
                    <div class="card-title">${entry.topic || 'Untitled Iceberg'}</div>
                    <div class="card-user">By: ${entry.username || 'Anonymous'}</div>
                </div>
                <div class="card-face card-front">
                    <div class="card-title">${entry.topic || 'Untitled Iceberg'}</div>
                    <div class="card-desc" style="font-size:0.75em;">${shortDesc}</div>
                    <p style="font-size:0.7em; margin-top: 5px;">${level1Summary}</p>
                    <button class="card-button download-card-btn" data-id="${entry.id}">Details & Download</button>
                </div>
            `;

            cardElement.addEventListener("click", (e) => {
                if (e.target.classList.contains('download-card-btn')) {
                    e.stopPropagation(); 
                    this.selectedCardData = entry; 
                    this.revealMessage(entry);
                } else {
                    this.selectCard(cardElement, entry);
                }
            });
            
            const randomRotation = Math.random() * 4 - 2; 
			cardElement.style.transform = `rotateZ(${randomRotation}deg)`;
			cardElement.style.animationDelay = `${index * 0.05}s`; 

            this.cardsContainer.appendChild(cardElement);
        });
    }

    getSymbolForType(type) {
        switch (type) {
            case 'mystery': return '❓';
            case 'danger': return '⚠️';
            case 'fiction': return '📜'; 
            case 'custom': return '❄️';
            default: return '🧊';
        }
    }

    selectCard(cardElement, cardData) {
        if (this.isRevealed && this.selectedCardData?.element === cardElement) { 
            cardElement.classList.toggle("flipped");
            return;
        }
        if (this.selectedCardData?.element && this.selectedCardData.element !== cardElement) {
            this.selectedCardData.element.classList.remove("flipped"); 
        }
        
        cardElement.classList.toggle("flipped");
        this.selectedCardData = { element: cardElement, data: cardData };
    }

    revealMessage(cardData) {
        this.isRevealed = true;
        this.selectedCardData = cardData; // Store the full data of the card being detailed.

        this.messageTitle.textContent = `${cardData.topic || 'Untitled Iceberg'} by ${cardData.username || 'Anonymous'}`;
        
        // Build HTML for the detailed content view.
        let fullDetailsHtml = `<p><strong>Type:</strong> ${cardData.type || 'custom'}</p>`;
        fullDetailsHtml += `<p><strong>Levels:</strong> ${cardData.levels || (cardData.data ? cardData.data.length : '?')}</p>`;
        // Use a more descriptive summary if available.
        const summary = cardData.description || (cardData.data ? `${cardData.data.length} levels with ${cardData.data.reduce((sum, lvl) => sum + (lvl.facts?.length || 0), 0)} facts.` : 'No summary available.');
        fullDetailsHtml += `<h4>Summary:</h4><p>${summary}</p>`;
        
        if (cardData.data && Array.isArray(cardData.data)) {
            fullDetailsHtml += '<h4>Detailed Content Preview:</h4>';
            cardData.data.forEach(level => {
                fullDetailsHtml += `<h5>${getIcebergLevelTitle(level.depth, cardData.type)}</h5>`;
                if (level.facts && level.facts.length > 0) {
                    fullDetailsHtml += '<ul>';
                    level.facts.forEach(fact => {
                        // Show only essential info in this preview. Full details are in the download.
                        fullDetailsHtml += `<li><strong>${fact.name || 'Unnamed Fact'}</strong>: ${(fact.description || 'No description.').substring(0, 100)}${ (fact.description || '').length > 100 ? '...' : ''}</li>`;
                    });
                    fullDetailsHtml += '</ul>';
                } else {
                    fullDetailsHtml += '<p>No facts for this level.</p>';
                }
            });
        }

        this.messageTextContent.innerHTML = fullDetailsHtml;
        this.messageContainer.classList.add("visible"); // Show the message panel.

        // Trigger particle burst effect if canvas is available.
        if (this.ctx && this.canvas) {
            for (let i = 0; i < 30; i++) { 
                this.createParticle(this.canvas.width / 2, this.canvas.height / 2, true); // Burst from center.
            }
        }
    }
    
    hideMessage() {
        this.messageContainer.classList.remove("visible");
        this.isRevealed = false;
        // Do not nullify selectedCardData here if download relies on it after message is hidden
    }

    async downloadSelectedIceberg() {
        if (!this.selectedCardData) {
            alert("No iceberg selected for download.");
            return;
        }
        // Ensure we use the full entry data. `this.selectedCardData` should hold the complete record.
        const entryData = this.selectedCardData; 
        const { topic, data, type } = entryData;

        if (!data || data.length === 0) {
            alert("This iceberg has no data to download.");
            return;
        }
        
        // Generate research text content specifically for this iceberg.
        let researchContent = `Iceberg Topic: ${topic || 'Untitled'}\nType: ${type || 'custom'}\nCreated by: ${entryData.username || 'Anonymous'} on ${new Date(entryData.created_at).toLocaleString()}\n\n`;
        data.forEach(level => {
            researchContent += `\n=== Level ${level.depth} - ${getIcebergLevelTitle(level.depth, type)} ===\n`;
            if (level.facts && Array.isArray(level.facts)) {
                level.facts.forEach(fact => {
                    researchContent += `\n-- ${fact.name || 'Unnamed Fact'} --\nDescription: ${fact.description || 'N/A'}\nSignificance: ${fact.significance || 'N/A'}\n`;
                    if (fact.controversy) researchContent += `Controversy: ${fact.controversy}\n`;
                    if (fact.imagePrompt) researchContent += `Image Idea: ${fact.imagePrompt}\n`;
                });
            }
        });

        try {
            this.downloadMessageBtn.textContent = "Packaging (0%)...";
            this.downloadMessageBtn.disabled = true;
            
            // IMPORTANT: Create a deep copy of the iceberg data (`data`) before passing to `createZipPackage`.
            // This is because `createZipPackage` might modify the fact objects (e.g., adding `zippedImageFilename`).
            // A deep copy ensures the original `entryData` (and thus `this.selectedCardData`) remains unchanged.
            const dataForZip = JSON.parse(JSON.stringify(data));

            const zipBlob = await createZipPackage(
                topic, 
                dataForZip, // Pass the deep copy
                type, 
                researchContent, 
                (progress) => { // Progress callback for zipping.
                    this.downloadMessageBtn.textContent = `Packaging (${Math.round(progress)}%)...`;
                    console.log(`Gallery item ZIP progress: ${progress}%`);
                },
                (message) => { // Notification callback for zipping steps.
                    console.log(`Gallery ZIP step: ${message}`);
                }
            );
            triggerDownload(zipBlob, `${sanitizeFilename(topic || 'iceberg')}_website.zip`);
        } catch (error) {
            console.error("Error creating ZIP for gallery item:", error);
            alert("Failed to create download package. " + error.message);
        } finally {
            this.downloadMessageBtn.textContent = "Download ZIP";
            this.downloadMessageBtn.disabled = false;
        }
    }
    
    createMagicalEffect(element) {
        if (!document.body.contains(element)) return; 
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 10; i++) { 
            const sparkle = document.createElement("div");
            sparkle.className = "light-sparkle"; 
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * (rect.width / 2); 
            sparkle.style.left = `${centerX + Math.cos(angle) * distance - 2.5}px`;
            sparkle.style.top = `${centerY + Math.sin(angle) * distance - 2.5}px`;
            const colors = ["#9969ff", "#ff69a1", "#ffeb3b", "#69b4ff"];
            sparkle.style.background = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 5 + 2;
            sparkle.style.width = `${size}px`;
            sparkle.style.height = `${size}px`;
            document.body.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 1000);
        }
        if (this.ctx) {
             for (let i = 0; i < 15; i++) { 
                this.createParticle(centerX, centerY);
            }
        }
    }

    setupCanvas() {
        if (!this.canvas) return;
        
        // Debounce resize function
        let resizeTimeout;
        const handleResize = () => {
            if (this.canvas && this.canvas.offsetParent !== null) { // Check if canvas is visible
                 this.canvas.width = this.canvas.offsetWidth;
                 this.canvas.height = this.canvas.offsetHeight;
            }
        };

        window.addEventListener("resize", () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(handleResize, 100); // Adjust debounce delay as needed
        });
        
        // Initial size set
        if (this.canvas.offsetParent !== null) { // Only size if visible
            this.canvas.width = this.canvas.offsetWidth; 
            this.canvas.height = this.canvas.offsetHeight; 
        }


        for (let i = 0; i < 30; i++) { 
            this.createParticle(Math.random() * (this.canvas.width || window.innerWidth), Math.random() * (this.canvas.height || window.innerHeight));
        }
    }

    createParticle(x, y, isBurst = false) {
        if(!this.canvas) return; 
        const color = this.particleColors[Math.floor(Math.random() * this.particleColors.length)];
        const particle = {
            x, y,
            size: Math.random() * (isBurst ? 3 : 2) + 1, 
            color,
            speedX: (Math.random() - 0.5) * (isBurst ? 6 : 0.5), 
            speedY: (Math.random() - 0.5) * (isBurst ? 6 : 0.5),
            life: isBurst ? 60 : 100, 
            maxLife: isBurst ? 60 : 100,
        };
        this.particles.push(particle);
    }

    animateParticles() {
        if (!this.ctx || !this.canvas || this.canvas.offsetParent === null) { 
            requestAnimationFrame(this.animateParticles.bind(this));
            return;
        }
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.x += p.speedX;
            p.y += p.speedY;
            p.speedX *= 0.98; 
            p.speedY *= 0.98;
            p.life--;
            const opacity = Math.max(0, p.life / p.maxLife);
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * opacity, 0, Math.PI * 2); 
            
            let alphaHex = Math.floor(opacity * 255).toString(16);
            if (alphaHex.length < 2) alphaHex = "0" + alphaHex;
            alphaHex = alphaHex.substring(0,2); 

            this.ctx.fillStyle = `${p.color}${alphaHex}`; 
            this.ctx.fill();
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                i--;
                if (this.particles.length < 30 && Math.random() < 0.1) { 
                    this.createParticle(Math.random() * this.canvas.width, Math.random() * this.canvas.height);
                }
            }
        }
        requestAnimationFrame(this.animateParticles.bind(this));
    }
}

window.IcebergCards = IcebergCards;