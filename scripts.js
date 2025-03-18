document.addEventListener('DOMContentLoaded', () => {
  const IMAGE_API_URL = 'https://image.pollinations.ai/prompt/';

  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const progressBar = document.getElementById('progressBar');
  const icebergChart = document.getElementById('icebergChart');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const researchTextEl = document.getElementById('researchText'); // Ensure this element exists in your HTML

  let icebergData = [];

  // Show intro modal on page load
  showIntroModal();

  function showIntroModal() {
    const modal = document.getElementById('introModal');
    modal.style.display = 'block';
    
    document.getElementById('closeModalBtn').addEventListener('click', function() {
      modal.style.display = 'none';
    });
  }

  function getLevelTitle(depth, type) {
    if (type === 'danger') {
      const titles = {
        1: 'Safe',
        2: 'Caution',
        3: 'Warning',
        4: 'Danger',
        5: 'Extreme Danger',
        6: 'Critical',
        7: 'Deadly'
      };
      return titles[depth] || `Level ${depth}`;
    } else if (type === 'mystery') {
      const titles = {
        1: 'Common Knowledge',
        2: 'Lesser Known',
        3: 'Hidden Truth',
        4: 'Obscure',
        5: 'Enigmatic',
        6: 'Forbidden',
        7: 'Ancient Secret'
      };
      return titles[depth] || `Level ${depth}`;
    } else {
      const category = categoryInput.value.toLowerCase();
      let titles;
      if (category.includes('food') || category.includes('cooking') || category.includes('cuisine')) {
        titles = {
          1: 'Mostly Found',
          2: 'Sometimes Found',
          3: 'Rarely Found',
          4: 'Strangely Found',
          5: 'Unexpectedly Found',
          6: 'Surprisingly Found',
          7: 'Shockingly Found'
        };
      } else if (category.includes('science') || category.includes('research') || category.includes('discovery')) {
        titles = {
          1: 'Established Theory',
          2: 'Recent Findings',
          3: 'Ongoing Research',
          4: 'Experimental',
          5: 'Theoretical',
          6: 'Groundbreaking',
          7: 'Revolutionary'
        };
      } else if (category.includes('history') || category.includes('ancient') || category.includes('civilization')) {
        titles = {
          1: 'Documented',
          2: 'Lesser Known',
          3: 'Partially Lost',
          4: 'Forgotten',
          5: 'Mysterious',
          6: 'Legendary',
          7: 'Mythical'
        };
      } else if (category.includes('tech') || category.includes('technology') || category.includes('digital')) {
        titles = {
          1: 'Consumer Grade',
          2: 'Professional',
          3: 'Cutting Edge',
          4: 'Experimental',
          5: 'Prototype',
          6: 'Classified',
          7: 'Future Tech'
        };
      } else if (category.includes('art') || category.includes('culture') || category.includes('creative')) {
        titles = {
          1: 'Mainstream',
          2: 'Underground',
          3: 'Avant-garde',
          4: 'Experimental',
          5: 'Revolutionary',
          6: 'Visionary',
          7: 'Transcendent'
        };
      } else if (category.includes('nature') || category.includes('animal') || category.includes('wildlife')) {
        titles = {
          1: 'Common Species',
          2: 'Rare Finds',
          3: 'Endangered',
          4: 'Near Mythical',
          5: 'Recently Discovered',
          6: 'Unconfirmed',
          7: 'Legendary'
        };
      } else {
        titles = {
          1: 'Surface Level',
          2: 'Intermediate',
          3: 'Advanced',
          4: 'Expert',
          5: 'Specialist',
          6: 'Master',
          7: 'Ultimate'
        };
      }
      return titles[depth] || `Level ${depth}`;
    }
  }

  function generateIcebergPrompt(topic, type, levels) {
    let specificInstructions = '';

    if (type === 'custom') {
      const lowerTopic = topic.toLowerCase();
      if (lowerTopic.includes('food') || lowerTopic.includes('cooking') || lowerTopic.includes('cuisine')) {
        specificInstructions = `
        Focus on actual findings in food like:
        - Foreign objects found (hair, plastic, metal)
        - Surprising ingredients or contaminants
        - Manufacturing errors or quality control issues
        - Storage or handling incidents
        - Unexpected color changes or reactions
        - Packaging mishaps
        Avoid focusing on deliberately dangerous foods or toxic ingredients.`;
      } else if (lowerTopic.includes('tech') || lowerTopic.includes('technology')) {
        specificInstructions = `
        Focus on actual technology issues like:
        - Software glitches and bugs
        - Hardware malfunctions
        - User interface mistakes
        - Data storage failures
        - Network problems
        - Security vulnerabilities
        Avoid focusing on hypothetical or future technology.`;
      } else if (lowerTopic.includes('school') || lowerTopic.includes('education')) {
        specificInstructions = `
        Focus on actual school incidents like:
        - Unusual classroom events
        - Strange school rules or policies
        - Odd teaching methods
        - Peculiar student traditions
        - Unexpected school facilities
        - Administrative mishaps
        - Focus on dangerous or harmful incidents.`;
      }
    }

    return `Generate a ${levels}-level research iceberg for the topic: "${topic}". Each level should have EXACTLY 3 facts/items/examples, getting progressively more ${type === 'danger' ? 'dangerous and disturbing' : type === 'mystery' ? 'mysterious and enigmatic' : 'obscure and unusual'}.

    ${specificInstructions}

    Requirements:
    - All information must always be factually accurate and verifiable. Provide citations if possible, if unable to do this use best documented conspiracies or theories or info.
    - Each fact must include an imagePrompt field to generate an image related to the fact.
    - Each fact must include 2-3 sentences for each of the following sections: description, significance, and controversy (if any). Be detailed.
    - If the user's topic includes "DO NOT" or similar negative instructions, those elements must be completely omitted.
    - Facts should be real, documented cases or findings from the most well-known (level 1) down to the most obscure and controversial (last level).
    - Each entry should be a specific, concrete example rather than a general category or abstract information.
    - Focus on actual occurrences and findings rather than theories or possibilities.

    Guidelines for ${type === 'custom' ? 'Standard' : type.charAt(0).toUpperCase() + type.slice(1)} Mode:
    ${generateLevelGuidelines(type, levels)}

    interface Response {
      levels: Array<{
        depth: number;
        title: string;
        facts: Array<{
          name: string;
          description: string;
          significance: string;
          controversy?: string;
          imagePrompt: string;
        }>;
      }>;
    }
    {
      "levels": [
        {
          "depth": 1,
          "title": "Surface Level",
          "facts": [
            {
              "name": "Specific Example Name",
              "description": "Detailed description of actual finding (2-3 sentences).",
              "significance": "Real-world impact (2-3 sentences).",
              "imagePrompt": "An image of..."
            }
          ]
        }
      ]
    }
    `;
  }

  function generateLevelGuidelines(type, levels) {
    let guidelines = '';
    for (let i = 1; i <= levels; i++) {
      const title = getLevelTitle(i, type);
      guidelines += `- ${type === 'custom' ? title : `Level ${i} (${title})`}: ${getLevelDescription(i, type, levels)}\n`;
    }
    return guidelines;
  }

  function getLevelDescription(depth, type, maxLevels) {
    const progress = depth / maxLevels;
    if (type === 'danger') {
      if (progress < 0.3) return 'Documented incidents with minimal risk';
      if (progress < 0.5) return 'Concerning cases with potential hazards';
      if (progress < 0.7) return 'Severe incidents with documented casualties';
      if (progress < 0.9) return 'Catastrophic events with widespread impact';
      return 'Existential threats and unprecedented disasters';
    }
    if (type === 'mystery') {
      if (progress < 0.3) return 'Intriguing but well-documented phenomena';
      if (progress < 0.5) return 'Unexplained incidents with multiple witnesses';
      if (progress < 0.7) return 'Cryptic discoveries with limited evidence';
      if (progress < 0.9) return 'Ancient enigmas and supernatural theories';
      return 'Reality-defying phenomena and cosmic mysteries';
    }
    if (progress < 0.3) return 'Common knowledge with detailed documentation';
    if (progress < 0.5) return 'Specialist knowledge from academic sources';
    if (progress < 0.7) return 'Obscure findings from verified archives';
    if (progress < 0.9) return 'Rare discoveries with limited documentation';
    return 'Ultra-rare cases with scholarly backing';
  }

  async function generateImageForFact(fact) {
    const seed = Math.floor(Math.random() * 1000000);
    const encodedPrompt = encodeURIComponent(fact.imagePrompt);
    let imageUrl = `${IMAGE_API_URL}${encodedPrompt}?nologo=true&seed=${seed}&width=300&height=300`;
    fact.imageURL = imageUrl;
  }

  async function addImageToZip(imgFolder, fact) {
    try {
      const response = await fetch(fact.imageURL, { mode: 'no-cors' }); // Add mode: 'no-cors' here
      const blob = await response.blob();
      imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
    } catch (error) {
      console.error(`Error downloading image for "${fact.name}":`, error);
    }
  }

  async function fetchAllImages(levels) {
    const imagePromises = levels.flatMap(level => level.facts.map(fact => generateImageForFact(fact)));
    await Promise.all(imagePromises);
  }

  function generateIcebergHTML(levels, type) {
    let html = '';
    levels.forEach(level => {
      html += `<div class="level" data-depth="${level.depth}">
        <h2 class="level-title">Level ${level.depth} - ${getLevelTitle(level.depth, type)}</h2>
        <ul class="entries">`;
      level.facts.forEach(fact => {
        html += `<li>${fact.name}
          <div class="panel-content">
            ${generateEntryContent(fact)}
          </div>
        </li>`;
      });
      html += `</ul></div>`;
    });
    return html;
  }

  function displayIceberg(levels, type) {
    icebergChart.innerHTML = '';
    levels.forEach((level) => {
      const levelDiv = document.createElement('div');
      levelDiv.className = 'level';
      levelDiv.setAttribute('data-depth', level.depth);
      const titleEl = document.createElement('h2');
      titleEl.className = 'level-title';
      titleEl.textContent = `Level ${level.depth} - ${getLevelTitle(level.depth, type)}`;
      levelDiv.appendChild(titleEl);
      const entriesList = document.createElement('ul');
      entriesList.className = 'entries';
      level.facts.forEach((fact, i) => {
        const li = document.createElement('li');
        li.textContent = fact.name;
        li.addEventListener('click', () => toggleFactDetails(fact, li));
        li.style.animationDelay = `${(i * 0.1)}s`;
        entriesList.appendChild(li);
      });
      levelDiv.appendChild(entriesList);
      icebergChart.appendChild(levelDiv);
    });
  }

  function toggleFactDetails(fact, element) {
    const existingPanel = element.nextElementSibling;
    if (existingPanel && existingPanel.classList.contains('panel-content')) {
      existingPanel.classList.toggle('active');
    } else {
      const panel = document.createElement('div');
      panel.className = 'panel-content active';
      panel.innerHTML = generateEntryContent(fact);
      element.parentNode.insertBefore(panel, element.nextSibling);
    }
  }

  function generateEntryContent(fact) {
    return `<img src="${fact.imageURL}" alt="${fact.imagePrompt}" width="300" height="300" class="float-left"/>
            <h3>${fact.name}</h3>
            <p><strong>Description</strong>: ${fact.description}</p>
            <p><strong>Significance</strong>: ${fact.significance}</p>
            ${fact.controversy ? `<p><strong>Controversy</strong>: ${fact.controversy}</p>` : ''}
            <div style="clear: both;"></div>`;
  }
});