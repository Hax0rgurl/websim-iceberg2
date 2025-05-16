import { createZipPackage } from './modules/exporters/zipExporter.js';
import { triggerDownload, sanitizeFilename } from './modules/utils/fileUtils.js';
import { getLevelTitle as getIcebergLevelTitle } from './modules/utils/icebergUtils.js'; // Renamed to avoid conflict

class IcebergCards {
    constructor(room, currentUser) {
        this.room = room;
        this.currentUser = currentUser;

        this.cardsContainer = document.getElementById("cards-container");
        this.messageContainer = document.getElementById("message-container");
        this.messageTitle = document.getElementById("message-title");
        this.messageTextContent = document.getElementById("message-text-content"); // Corrected ID
        this.closeMessageBtn = document.getElementById("closeMessageBtn");
        this.downloadMessageBtn = document.getElementById("downloadMessageBtn");
        
        this.canvas = document.getElementById("particle-canvas");
        this.ctx = this.canvas ? this.canvas.getContext("2d") : null;

        this.icebergEntries = [];
        this.particles = [];
        this.particleColors = ["#9969ff", "#ff69a1", "#69b4ff", "#ff9f69"];
        this.selectedCardData = null;
        this.isRevealed = false;

        this.init();
    }

    init() {
        if (this.closeMessageBtn) {
            this.closeMessageBtn.addEventListener("click", () => this.hideMessage());
        }
        if (this.downloadMessageBtn) {
            this.downloadMessageBtn.addEventListener("click", () => this.downloadSelectedIceberg());
        }

        if (this.canvas && this.ctx) {
            this.setupCanvas();
            this.animateParticles();
        } else {
            console.warn("Canvas for particle effects not found or context could not be created.");
        }
    }

    /**
     * Loads iceberg entries from Websim's persistent record storage.
     * This function acts as part of the "backend" logic for the gallery,
     * retrieving data that was previously saved.
     */
    async loadData() {
        if (!this.room) {
            console.error("Websim room not available for loading gallery data.");
            this.cardsContainer.innerHTML = "<p>Error: Connection not available for gallery.</p>";
            return;
        }
        try {
            // Fetching data from the 'iceberg_charts' collection, which serves as the backend data store.
            this.icebergEntries = await this.room.collection('iceberg_charts').getList();
            this.icebergEntries.sort((a, b) => new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0));
            this.createCardsUI();
        } catch (error) {
            console.error("Error loading iceberg entries:", error);
            this.cardsContainer.innerHTML = "<p>Error loading gallery items.</p>";
        }
    }

    createCardsUI() {
        if (!this.cardsContainer) {
            console.error("Cards container not found.");
            return;
        }
        this.cardsContainer.innerHTML = "";
        if (this.icebergEntries.length === 0) {
            this.cardsContainer.innerHTML = "<p class='no-items-message' style='color: white; text-align: center; width: 100%;'>The gallery is empty. Create and save an iceberg to be the first!</p>";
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
            
            const shortDesc = entry.description || `${entry.levels || '?'} levels about ${entry.topic || 'an interesting topic'}.`;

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
                    e.stopPropagation(); // Prevent card flip if button is clicked
                    this.selectedCardData = entry; // Set for download
                    this.revealMessage(entry);
                } else {
                    this.selectCard(cardElement, entry);
                }
            });
            
            const randomRotation = Math.random() * 4 - 2; // Reduced rotation
			cardElement.style.transform = `rotateZ(${randomRotation}deg)`;
			cardElement.style.animationDelay = `${index * 0.05}s`; // Faster stagger

            this.cardsContainer.appendChild(cardElement);
        });
    }
    
    getSymbolForType(type) {
        switch (type) {
            case 'mystery': return '❓';
            case 'danger': return '⚠️';
            case 'custom': return '❄️';
            default: return '🧊';
        }
    }

    selectCard(cardElement, cardData) {
        if (this.isRevealed && this.selectedCardData?.element === cardElement) { // If clicking the same card again
            cardElement.classList.toggle("flipped");
            return;
        }
        if (this.selectedCardData?.element && this.selectedCardData.element !== cardElement) {
            this.selectedCardData.element.classList.remove("flipped"); // Unflip previous
        }
        
        cardElement.classList.toggle("flipped");
        this.selectedCardData = { element: cardElement, data: cardData };

        // No dimming other cards for now, focusing on flip.
        // If card is flipped to front (detailed side), one might show details in message card.
        // For now, details are on the card's front face. Clicking button on front shows full details.
    }

    revealMessage(cardData) {
        this.isRevealed = true;
        this.selectedCardData = cardData; // Ensure this is set for download

        this.messageTitle.textContent = `${cardData.topic || 'Untitled Iceberg'} by ${cardData.username || 'Anonymous'}`;
        
        let fullDetailsHtml = `<p><strong>Type:</strong> ${cardData.type || 'custom'}</p>`;
        fullDetailsHtml += `<p><strong>Levels:</strong> ${cardData.levels || (cardData.data ? cardData.data.length : '?')}</p>`;
        fullDetailsHtml += `<h4>Summary:</h4><p>${cardData.description || 'No summary available.'}</p>`;
        
        if (cardData.data && Array.isArray(cardData.data)) {
            fullDetailsHtml += '<h4>Detailed Content:</h4>';
            cardData.data.forEach(level => {
                fullDetailsHtml += `<h5>${getIcebergLevelTitle(level.depth, cardData.type)}</h5>`;
                if (level.facts && level.facts.length > 0) {
                    fullDetailsHtml += '<ul>';
                    level.facts.forEach(fact => {
                        fullDetailsHtml += `<li><strong>${fact.name || 'Unnamed Fact'}</strong>: ${fact.description || 'No description.'}</li>`;
                    });
                    fullDetailsHtml += '</ul>';
                } else {
                    fullDetailsHtml += '<p>No facts for this level.</p>';
                }
            });
        }

        this.messageTextContent.innerHTML = fullDetailsHtml;
        this.messageContainer.classList.add("visible");

        if (this.ctx) {
            for (let i = 0; i < 30; i++) { // Reduced burst
                this.createParticle(window.innerWidth / 2, window.innerHeight / 2, true);
            }
        }
    }

    hideMessage() {
        this.messageContainer.classList.remove("visible");
        this.isRevealed = false;
        // this.selectedCardData = null; // Keep selected for potential immediate re-click
    }

    async downloadSelectedIceberg() {
        if (!this.selectedCardData) {
            alert("No iceberg selected for download.");
            return;
        }
        const { topic, data, type } = this.selectedCardData;
        if (!data || data.length === 0) {
            alert("This iceberg has no data to download.");
            return;
        }
        
        // Generate research text for the zip package (simplified)
        let researchContent = `Iceberg: ${topic}\nType: ${type}\n\n`;
        data.forEach(level => {
            researchContent += `\n=== Level ${level.depth} - ${getIcebergLevelTitle(level.depth, type)} ===\n`;
            level.facts.forEach(fact => {
                researchContent += `\n-- ${fact.name} --\nDescription: ${fact.description}\nSignificance: ${fact.significance}\n`;
                if (fact.controversy) researchContent += `Controversy: ${fact.controversy}\n`;
            });
        });

        try {
            this.downloadMessageBtn.textContent = "Packaging...";
            this.downloadMessageBtn.disabled = true;
            const zipBlob = await createZipPackage(topic, data, type, researchContent, (progress) => console.log(`Zip progress: ${progress}%`));
            triggerDownload(zipBlob, `${sanitizeFilename(topic)}_iceberg_website.zip`);
        } catch (error) {
            console.error("Error creating ZIP for gallery item:", error);
            alert("Failed to create download package.");
        } finally {
            this.downloadMessageBtn.textContent = "Download ZIP";
            this.downloadMessageBtn.disabled = false;
        }
    }
    

    createMagicalEffect(element) {
        if (!document.body.contains(element)) return; // Element might be removed
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 10; i++) { // Reduced sparkles
            const sparkle = document.createElement("div");
            sparkle.className = "light-sparkle";
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * (rect.width / 2); // Confine sparkles closer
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
             for (let i = 0; i < 15; i++) { // Reduced particles
                this.createParticle(centerX, centerY);
            }
        }
    }

    setupCanvas() {
        this.canvas.width = this.canvas.offsetWidth; // Use offsetWidth for visible dimension
        this.canvas.height = this.canvas.offsetHeight; // Use offsetHeight

        window.addEventListener("resize", () => {
            if (this.canvas.offsetParent !== null) { // Check if canvas is visible
                 this.canvas.width = this.canvas.offsetWidth;
                 this.canvas.height = this.canvas.offsetHeight;
            }
        });
        for (let i = 0; i < 30; i++) { // Reduced initial particles
            this.createParticle(Math.random() * this.canvas.width, Math.random() * this.canvas.height);
        }
    }

    createParticle(x, y, isBurst = false) {
        const color = this.particleColors[Math.floor(Math.random() * this.particleColors.length)];
        const particle = {
            x, y,
            size: Math.random() * (isBurst ? 3 : 2) + 1, // Smaller particles
            color,
            speedX: (Math.random() - 0.5) * (isBurst ? 6 : 0.5), // Slower general speed
            speedY: (Math.random() - 0.5) * (isBurst ? 6 : 0.5),
            life: isBurst ? 60 : 100, // Shorter burst life
            maxLife: isBurst ? 60 : 100,
        };
        this.particles.push(particle);
    }

    animateParticles() {
        if (!this.ctx || !this.canvas || this.canvas.offsetParent === null) { // Don't animate if canvas not visible
            requestAnimationFrame(this.animateParticles.bind(this));
            return;
        }
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.x += p.speedX;
            p.y += p.speedY;
            p.speedX *= 0.98; // Slightly faster decay
            p.speedY *= 0.98;
            p.life--;
            const opacity = Math.max(0, p.life / p.maxLife);
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * opacity, 0, Math.PI * 2); // Size shrinks with life
            this.ctx.fillStyle = `${p.color}${Math.floor(opacity * 200).toString(16).padStart(2, "0")}`; // Cap alpha
            this.ctx.fill();
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                i--;
                if (this.particles.length < 30 && Math.random() < 0.1) { // Slower respawn
                    this.createParticle(Math.random() * this.canvas.width, Math.random() * this.canvas.height);
                }
            }
        }
        requestAnimationFrame(this.animateParticles.bind(this));
    }
}

// Make class available for instantiation in gallery.js or scripts.js
window.IcebergCards = IcebergCards;