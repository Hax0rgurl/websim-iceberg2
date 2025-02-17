document.addEventListener('DOMContentLoaded', () => {
  const IMAGE_API_URL = 'https://image.pollinations.ai/prompt/';

  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const progressBar = document.getElementById('progressBar');
  const icebergChart = document.getElementById('icebergChart');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const researchTextEl = document.getElementById('researchText'); // Make sure this exists in your HTML

  let icebergData = [];

  generateBtn.addEventListener('click', () => generateIceberg(categoryInput.value.trim()));
  downloadBtn.addEventListener('click', downloadAllResearch);
  topicType.addEventListener('change', updatePlaceholder);

  function updatePlaceholder() {
    const type = topicType.value;
    categoryInput.placeholder = type === 'custom'
      ? 'Enter your topic...'
      : type === 'mystery'
        ? 'e.g., Ancient Civilizations, UFO Sightings...'
        : 'e.g., Natural Disasters, Deep Sea Exploration...';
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

  async function generateIceberg(topic) {
    if (!topic) return;
    const type = topicType.value;
    const levels = parseInt(levelCount.value);
    if (levels < 3 || levels > 7) {
      alert('Please select between 3 and 7 levels');
      return;
    }
    toggleButtonState(generateBtn, true, 'Generating...');
    resetProgress();
    icebergChart.innerHTML = '';
    try {
      localStorage.setItem('lastTopic', topic);
      icebergData = await fetchIcebergData(topic, type, levels);
      await fetchAllImages(icebergData);
      displayIceberg(icebergData, type);
    } catch (error) {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg');
    } finally {
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }
  }

  async function generateImageForFact(fact) {
    const seed = Math.floor(Math.random() * 1000000);
    const encodedPrompt = encodeURIComponent(fact.imagePrompt);
    let imageUrl = `${IMAGE_API_URL}${encodedPrompt}?nologo=true&seed=${seed}&width=300&height=300`;
    fact.imageURL = imageUrl;
  }

  async function fetchIcebergData(topic, type, levels) {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        prompt: generateIcebergPrompt(topic, type, levels),
        data: topic
      })
    });
    const data = await response.json();
    return data.levels;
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

  async function downloadAllResearch() {
    const category = categoryInput.value.trim();
    if (!category || !icebergData.length) {
      alert('Please generate an iceberg chart first!');
      return;
    }
    toggleButtonState(downloadBtn, true, 'Downloading...');
    resetProgress();
    try {
      const zip = new JSZip();
      const imgFolder = zip.folder('images');
      let totalFacts = 0;
      let processedFacts = 0;
      const researchContent = icebergData.reduce((acc, level) => {
        acc += `\n=== Level ${level.depth} - ${getLevelTitle(level.depth, topicType.value)} ===\n\n`;
        level.facts.forEach(fact => {
          totalFacts++;
          const content = stripHTML(generateEntryContent(fact));
          acc += `--- ${fact.name} ---\n${content}\n\n`;
        });
        return acc;
      }, `COMPLETE RESEARCH: ${category.toUpperCase()}\n\n`);
      // Add research text file
      zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
      // Add all images into the images folder
      for (const level of icebergData) {
        for (const fact of level.facts) {
          await addImageToZip(imgFolder, fact);
          processedFacts++;
          setProgress((processedFacts / totalFacts) * 100);
        }
      }
      // Generate the full website index.html and styles.css
      const indexHTML = generateIndexHTML();
      zip.file("index.html", indexHTML);
      const stylesCSS = generateStylesCSS();
      zip.file("styles.css", stylesCSS);
      // Generate ZIP and trigger download
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(zipBlob, `${sanitizeFilename(category)}_website.zip`);
    } catch (error) {
      console.error('Error downloading research:', error);
      alert('Error downloading research');
    } finally {
      toggleButtonState(downloadBtn, false, 'Download All');
      setProgress(100);
    }
  }

  async function addImageToZip(imgFolder, fact) {
    try {
      const response = await fetch(fact.imageURL);
      const blob = await response.blob();
      imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
    } catch (error) {
      console.error(`Error downloading image for "${fact.name}":`, error);
    }
  }

  function generateIndexHTML() {
    // Build the iceberg HTML content from the generated data.
    const icebergContent = generateIcebergHTML(icebergData, topicType.value);
    // Also include the research text (plain text without HTML tags)
    const researchText = researchTextEl.textContent || '';
    // This HTML template uses your provided markup and links the external stylesheet.
    // An inline script is added to attach click event listeners to enable panel toggling.
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <base href=".">
  <meta charset="UTF-8">
  <title>Generated Iceberg for ${categoryInput.value}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="overlay"></div>
  <div class="container">
    <h1>Generated Iceberg for ${categoryInput.value}</h1>
    <div id="icebergChart" class="iceberg-chart">
      ${icebergContent}
    </div>
    <h2>Research Text</h2>
    <pre>${researchText}</pre>
  </div>
  <script>
    document.addEventListener('DOMContentLoaded', function() {
      var entries = document.querySelectorAll('.entries li');
      entries.forEach(function(entry) {
        entry.addEventListener('click', function() {
          var panel = entry.querySelector('.panel-content');
          if(panel) {
            panel.classList.toggle('active');
          }
        });
      });
    });
  </script>
</body>
</html>`;
  }
  
  function generateStylesCSS() {
    // Paste your provided CSS code here:
    return `body {
  margin: 0;
  padding: 0;
  background-image: url('/iceberg.jpg');
  background-size: cover;
  background-position: center;
  font-family: Arial, sans-serif;
  color: #fff;
  text-align: center;
  min-height: 100vh;
}
.overlay {
  background: rgba(0,0,50,0.6);
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}
.container {
  position: relative;
  z-index: 2;
  padding: 50px 20px;
}
h1 {
  font-size: 48px;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
}
p {
  font-size: 18px;
}
.button-group {
  display: flex;
  gap: 10px;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
}
.button-group input[type="text"], .action-button {
  height: 40px;
}
.action-button {
  padding: 0 20px;
  font-size: 18px;
  border: none;
  border-radius: 5px;
  background: rgba(255,255,255,0.5);
  color: black;
  cursor: pointer;
  transition: background 0.3s;
  font-weight: normal;
  height: 40px;
  line-height: 40px;
}
.action-button:hover {
  background: rgba(255,255,255,0.7);
}
.action-button.generating {
  background: linear-gradient(90deg,#ff0000,#ff9900,#33cc33,#00ccff,#9933ff);
  background-size: 300% 300%;
  animation: rainbowShimmer 2s linear infinite;
  color: blue;
  font-weight: bold;
}
.progress-bar {
  width: 100%;
  background: rgba(255,255,255,0.2);
  border-radius: 5px;
  overflow: hidden;
  height: 10px;
  margin: 10px 0;
  position: relative;
}
.progress {
  width: 0%;
  height: 100%;
  background: linear-gradient(90deg,#ff0000,#ff9900,#33cc33,#00ccff,#9933ff);
  background-size: 300% 300%;
  animation: rainbowShimmer 2s linear infinite;
  transition: width 0.3s;
}
.iceberg-chart {
  margin: 50px auto;
  width: 90%;
  max-width: 800px;
  text-align: left;
}
.level {
  margin-bottom: 20px;
  overflow: hidden;
  animation: slideOpen 0.8s ease-out forwards;
  padding: 15px;
  border-radius: 8px;
}
.level[data-depth="1"],
.level[data-depth="2"],
.level[data-depth="3"],
.level[data-depth="4"] {
  background: rgba(0, 0, 50, 0.6);
}
.level[data-depth="5"] {
  background: rgba(0, 0, 40, 0.75);
}
.level[data-depth="6"] {
  background: rgba(0, 0, 20, 0.85);
}
.level[data-depth="7"] {
  background: rgba(0, 0, 0, 0.95);
}
.level-title {
  font-size: 24px;
  margin-bottom: 10px;
  text-decoration: underline;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
}
.entries {
  list-style: none;
  padding: 0;
}
.entries li {
  background: rgba(255,255,255,0.1);
  padding: 10px;
  margin-bottom: 5px;
  border-radius: 5px;
  transition: all 0.3s;
  cursor: pointer;
  display: block;
  opacity: 0;
  transform: translateY(20px);
  animation: fadeIn 0.5s forwards;
}
.entries li:hover {
  background: rgba(255,255,255,0.2);
  transform: scale(1.02);
}
.entries li:nth-child(1) {
  animation-delay: 0.1s;
}
.entries li:nth-child(2) {
  animation-delay: 0.2s;
}
.entries li:nth-child(3) {
  animation-delay: 0.3s;
}
.panel-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.5s ease-out, padding 0.5s ease-out;
  background: rgba(0,0,0,0.5);
  margin-top: 10px;
  border-radius: 5px;
  padding: 0 15px;
  color: #fff;
}
.panel-content.active {
  max-height: 5000px;
  padding: 15px;
}
img.float-left {
  float: left;
  margin-right: 20px;
}
h3 {
  margin-top: 0;
}
p {
  color: #fff;
}
.topic-selector {
  margin-bottom: 15px;
}
.topic-selector select,
.level-selector input {
  padding: 5px 10px;
  font-size: 16px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  margin-left: 10px;
}
.topic-selector select:focus,
.level-selector input:focus {
  outline: none;
  border-color: rgba(255, 255, 255, 0.5);
}
.controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}
.level-selector {
  margin-bottom: 15px;
}
#downloadBtn {
  padding: 0 10px;
}
.button-group input[type="text"] {
  height: 40px;
}
.action-button {
  height: 40px;
}
.progress-bar {
  margin-top: 10px;
}
@keyframes rainbowShimmer {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 100% 50%;
  }
}
@keyframes slideOpen {
  from {
    max-height: 0;
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    max-height: 5000px;
    opacity: 1;
    transform: translateX(0);
  }
}
@keyframes fadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}`;
  }

  function toggleButtonState(button, isLoading, text) {
    button.classList.toggle('generating', isLoading);
    button.textContent = text;
  }

  function resetProgress() {
    setProgress(0);
  }

  function setProgress(percentage) {
    progressBar.style.width = `${percentage}%`;
  }

  function sanitizeFilename(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  }

  function stripHTML(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
});          7: 'Shockingly Found'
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

  async function generateIceberg(topic) {
    if (!topic) return;
    const type = topicType.value;
    const levels = parseInt(levelCount.value);
    if (levels < 3 || levels > 7) {
      alert('Please select between 3 and 7 levels');
      return;
    }
    toggleButtonState(generateBtn, true, 'Generating...');
    resetProgress();
    icebergChart.innerHTML = '';
    try {
      localStorage.setItem('lastTopic', topic);
      icebergData = await fetchIcebergData(topic, type, levels);
      await fetchAllImages(icebergData);
      displayIceberg(icebergData, type);
    } catch (error) {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg');
    } finally {
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }
  }

  async function generateImageForFact(fact) {
    const seed = Math.floor(Math.random() * 1000000);
    const encodedPrompt = encodeURIComponent(fact.imagePrompt);
    let imageUrl = `${IMAGE_API_URL}${encodedPrompt}?nologo=true&seed=${seed}&width=300&height=300`;
    fact.imageURL = imageUrl;
  }

  async function fetchIcebergData(topic, type, levels) {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        prompt: generateIcebergPrompt(topic, type, levels),
        data: topic
      })
    });
    const data = await response.json();
    return data.levels;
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

  async function downloadAllResearch() {
    const category = categoryInput.value.trim();
    if (!category || !icebergData.length) {
      alert('Please generate an iceberg chart first!');
      return;
    }
    toggleButtonState(downloadBtn, true, 'Downloading...');
    resetProgress();
    try {
      const zip = new JSZip();
      const imgFolder = zip.folder('images');
      let totalFacts = 0;
      let processedFacts = 0;
      const researchContent = icebergData.reduce((acc, level) => {
        acc += `\n=== Level ${level.depth} - ${getLevelTitle(level.depth, topicType.value)} ===\n\n`;
        level.facts.forEach(fact => {
          totalFacts++;
          const content = stripHTML(generateEntryContent(fact));
          acc += `--- ${fact.name} ---\n${content}\n\n`;
        });
        return acc;
      }, `COMPLETE RESEARCH: ${category.toUpperCase()}\n\n`);
      zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
      for (const level of icebergData) {
        for (const fact of level.facts) {
          await addImageToZip(imgFolder, fact);
          processedFacts++;
          setProgress((processedFacts / totalFacts) * 100);
        }
      }
      const indexHTML = generateIndexHTML();
      zip.file("index.html", indexHTML);
      const stylesCSS = generateStylesCSS();
      zip.file("styles.css", stylesCSS);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(zipBlob, `${sanitizeFilename(category)}_website.zip`);
    } catch (error) {
      console.error('Error downloading research:', error);
      alert('Error downloading research');
    } finally {
      toggleButtonState(downloadBtn, false, 'Download All');
      setProgress(100);
    }
  }

  async function addImageToZip(imgFolder, fact) {
    try {
      const response = await fetch(fact.imageURL);
      const blob = await response.blob();
      imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
    } catch (error) {
      console.error(`Error downloading image for "${fact.name}":`, error);
    }
  }

  function generateIndexHTML() {
    const icebergContent = generateIcebergHTML(icebergData, topicType.value);
    const researchText = researchTextEl.textContent || '';
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <base href=".">
  <meta charset="UTF-8">
  <title>Generated Iceberg for ${categoryInput.value}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="overlay"></div>
  <div class="container">
    <h1>Generated Iceberg for ${categoryInput.value}</h1>
    <div id="icebergChart" class="iceberg-chart">
      ${icebergContent}
    </div>
    <h2>Research Text</h2>
    <pre>${researchText}</pre>
  </div>
</body>
</html>`;
  }

  function generateStylesCSS() {
    return `body {
  margin: 0;
  padding: 0;
  background-image: url('/iceberg.jpg');
  background-size: cover;
  background-position: center;
  font-family: Arial, sans-serif;
  color: #fff;
  text-align: center;
  min-height: 100vh;
}
.overlay {
  background: rgba(0,0,50,0.6);
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}
.container {
  position: relative;
  z-index: 2;
  padding: 50px 20px;
}
h1 {
  font-size: 48px;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
}
p {
  font-size: 18px;
}
.button-group {
  display: flex;
  gap: 10px;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
}
.button-group input[type="text"], .action-button {
  height: 40px;
}
.action-button {
  padding: 0 20px;
  font-size: 18px;
  border: none;
  border-radius: 5px;
  background: rgba(255,255,255,0.5);
  color: black;
  cursor: pointer;
  transition: background 0.3s;
  font-weight: normal;
  height: 40px;
  line-height: 40px;
}
.action-button:hover {
  background: rgba(255,255,255,0.7);
}
.action-button.generating {
  background: linear-gradient(90deg,#ff0000,#ff9900,#33cc33,#00ccff,#9933ff);
  background-size: 300% 300%;
  animation: rainbowShimmer 2s linear infinite;
  color: blue;
  font-weight: bold;
}
.progress-bar {
  width: 100%;
  background: rgba(255,255,255,0.2);
  border-radius: 5px;
  overflow: hidden;
  height: 10px;
  margin: 10px 0;
  position: relative;
}
.progress {
  width: 0%;
  height: 100%;
  background: linear-gradient(90deg,#ff0000,#ff9900,#33cc33,#00ccff,#9933ff);
  background-size: 300% 300%;
  animation: rainbowShimmer 2s linear infinite;
  transition: width 0.3s;
}
.iceberg-chart {
  margin: 50px auto;
  width: 90%;
  max-width: 800px;
  text-align: left;
}
.level {
  margin-bottom: 20px;
  overflow: hidden;
  animation: slideOpen 0.8s ease-out forwards;
  padding: 15px;
  border-radius: 8px;
}
.level[data-depth="1"],
.level[data-depth="2"],
.level[data-depth="3"],
.level[data-depth="4"] {
  background: rgba(0, 0, 50, 0.6);
}
.level[data-depth="5"] {
  background: rgba(0, 0, 40, 0.75);
}
.level[data-depth="6"] {
  background: rgba(0, 0, 20, 0.85);
}
.level[data-depth="7"] {
  background: rgba(0, 0, 0, 0.95);
}
.level-title {
  font-size: 24px;
  margin-bottom: 10px;
  text-decoration: underline;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
}
.entries {
  list-style: none;
  padding: 0;
}
.entries li {
  background: rgba(255,255,255,0.1);
  padding: 10px;
  margin-bottom: 5px;
  border-radius: 5px;
  transition: all 0.3s;
  cursor: pointer;
  display: block;
  opacity: 0;
  transform: translateY(20px);
  animation: fadeIn 0.5s forwards;
}
.entries li:hover {
  background: rgba(255,255,255,0.2);
  transform: scale(1.02);
}
.entries li:nth-child(1) {
  animation-delay: 0.1s;
}
.entries li:nth-child(2) {
  animation-delay: 0.2s;
}
.entries li:nth-child(3) {
  animation-delay: 0.3s;
}
.panel-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.5s ease-out, padding 0.5s ease-out;
  background: rgba(0,0,0,0.5);
  margin-top: 10px;
  border-radius: 5px;
  padding: 0 15px;
  color: #fff;
}
.panel-content.active {
  max-height: 5000px;
  padding: 15px;
}
img.float-left {
  float: left;
  margin-right: 20px;
}
h3 {
  margin-top: 0;
}
p {
  color: #fff;
}
.topic-selector {
  margin-bottom: 15px;
}
.topic-selector select,
.level-selector input {
  padding: 5px 10px;
  font-size: 16px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  margin-left: 10px;
}
.topic-selector select:focus,
.level-selector input:focus {
  outline: none;
  border-color: rgba(255, 255, 255, 0.5);
}
.controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}
.level-selector {
  margin-bottom: 15px;
}
#downloadBtn {
  padding: 0 10px;
}
.button-group input[type="text"] {
  height: 40px;
}
.action-button {
  height: 40px;
}
.progress-bar {
  margin-top: 10px;
}
@keyframes rainbowShimmer {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 100% 50%;
  }
}
@keyframes slideOpen {
  from {
    max-height: 0;
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    max-height: 5000px;
    opacity: 1;
    transform: translateX(0);
  }
}
@keyframes fadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}`;
  }

  function toggleButtonState(button, isLoading, text) {
    button.classList.toggle('generating', isLoading);
    button.textContent = text;
  }

  function resetProgress() {
    setProgress(0);
  }

  function setProgress(percentage) {
    progressBar.style.width = `${percentage}%`;
  }

  function sanitizeFilename(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  }

  function stripHTML(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
});