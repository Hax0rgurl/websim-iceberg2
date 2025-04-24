const IMAGE_API_URL = 'https://image.pollinations.ai/prompt/';
const FALLBACK_API_URL = 'https://image.pollinations.ai/prompt/'; // Same service as backup
const categoryInput = document.getElementById('categoryInput');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const progressBar = document.querySelector('.progress-bar-child.progress');
const shrinker = document.querySelector('.progress-bar-child.shrinker');
const icebergChart = document.getElementById('icebergChart');
const topicType = document.getElementById('topicType');
const levelCount = document.getElementById('levelCount');
const researchTextEl = document.getElementById('researchText');

let icebergData = [];

// Ultra-Muse-style input history & hotkeys
if (window.localStorage.getItem('icebergRecentTopics')) {
  try {
    let rec = JSON.parse(window.localStorage.getItem('icebergRecentTopics'));
    if (rec.length) categoryInput.placeholder = rec[0];
  } catch {}
}
categoryInput.addEventListener('keydown', e => {
  // Up/down for previous topics (like Ultra Iceberg)
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    let rec = [];
    try { rec = JSON.parse(localStorage.getItem('icebergRecentTopics')) || []; } catch {}
    if (rec.length) {
      let idx = rec.indexOf(categoryInput.value);
      if (e.key === 'ArrowUp') idx = (idx <= 0 ? rec.length - 1 : idx - 1);
      else idx = (idx + 1) % rec.length;
      categoryInput.value = rec[idx];
      e.preventDefault();
    }
  }
  // Ctrl-Enter to generate
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault();
    generateBtn.click();
  }
});

topicType.addEventListener('change', updatePlaceholder);
generateBtn.addEventListener('click', () => generateIceberg(categoryInput.value.trim()));
downloadBtn.addEventListener('click', downloadAllResearch);

function updatePlaceholder() {
  const type = topicType.value;
  if (type === 'custom') {
    categoryInput.placeholder = getLastCustomPlaceholder();
  } else if (type === 'mystery') {
    categoryInput.placeholder = 'e.g., Ancient Civilizations, UFO Sightings...';
  } else {
    categoryInput.placeholder = 'e.g., Natural Disasters, Deep Sea Exploration...';
  }
}

function getLastCustomPlaceholder() {
  let rec = [];
  try { rec = JSON.parse(localStorage.getItem('icebergRecentTopics')) || []; } catch {}
  return rec[0] || 'Enter your topic...';
}

function getLevelTitle(depth, type) {
  if (type === 'danger') {
    const titles = ['Safe', 'Caution', 'Warning', 'Danger', 'Extreme Danger', 'Critical', 'Deadly'];
    return titles[depth - 1] || `Level ${depth}`;
  } else if (type === 'mystery') {
    const titles = [
      'Common Knowledge', 'Lesser Known', 'Hidden Truth', 'Obscure', 'Enigmatic', 'Forbidden', 'Ancient Secret'
    ];
    return titles[depth - 1] || `Level ${depth}`;
  } else {
    const category = categoryInput.value.toLowerCase();
    let titles;
    if (category.includes('food') || category.includes('cooking') || category.includes('cuisine')) {
      titles = [
        'Mostly Found', 'Sometimes Found', 'Rarely Found', 'Strangely Found',
        'Unexpectedly Found', 'Surprisingly Found', 'Shockingly Found'
      ];
    } else if (category.includes('science') || category.includes('research') || category.includes('discovery')) {
      titles = [
        'Established Theory', 'Recent Findings', 'Ongoing Research', 'Experimental',
        'Theoretical', 'Groundbreaking', 'Revolutionary'
      ];
    } else if (category.includes('history') || category.includes('ancient') || category.includes('civilization')) {
      titles = [
        'Documented', 'Lesser Known', 'Partially Lost', 'Forgotten',
        'Mysterious', 'Legendary', 'Mythical'
      ];
    } else if (category.includes('tech') || category.includes('technology') || category.includes('digital')) {
      titles = [
        'Consumer Grade', 'Professional', 'Cutting Edge', 'Experimental',
        'Prototype', 'Classified', 'Future Tech'
      ];
    } else if (category.includes('art') || category.includes('culture') || category.includes('creative')) {
      titles = [
        'Mainstream', 'Underground', 'Avant-garde', 'Experimental',
        'Revolutionary', 'Visionary', 'Transcendent'
      ];
    } else if (category.includes('nature') || category.includes('animal') || category.includes('wildlife')) {
      titles = [
        'Common Species', 'Rare Finds', 'Endangered', 'Near Mythical',
        'Recently Discovered', 'Unconfirmed', 'Legendary'
      ];
    } else {
      titles = [
        'Surface Level', 'Intermediate', 'Advanced', 'Expert',
        'Specialist', 'Master', 'Ultimate'
      ];
    }
    return titles[depth - 1] || `Level ${depth}`;
  }
}

function generateLevelGuidelines(type, levels) {
  let text = '';
  for (let i = 1; i <= levels; i++) {
    text += `- ${getLevelTitle(i, type)}: ${getLevelDescription(i, type, levels)}\n`;
  }
  return text;
}

function getLevelDescription(depth, type, maxLevels) {
  // Varied depth descriptions like Ultra Iceberg
  const frac = depth / maxLevels;
  if (type === 'danger') {
    if (frac <= 0.2) return 'Minimal risk findings';
    if (frac <= 0.4) return 'Incidents with notable concern';
    if (frac <= 0.6) return 'Severe mishaps with casualties';
    if (frac <= 0.8) return 'Extreme, rare, or catastrophic hazards';
    return 'Existential threats or bizarre, infamous cases';
  }
  if (type === 'mystery') {
    if (frac <= 0.2) return 'Openly discussed, little mystery';
    if (frac <= 0.4) return 'Speculative, but somewhat known';
    if (frac <= 0.6) return 'Little-known findings, hard to verify';
    if (frac <= 0.8) return 'Obscure, cryptic, or supernatural';
    return 'Legendary, possibly fabricated, or cosmic mystery';
  }
  if (frac <= 0.2) return 'Well-documented, commonly reported';
  if (frac <= 0.4) return 'Specialist knowledge or unusual cases';
  if (frac <= 0.6) return 'Obscure incidents from credible archives';
  if (frac <= 0.8) return 'Rare events, limited documentation';
  return 'Ultra-rare, legendary or almost mythical';
}

function generateIcebergPrompt(topic, type, levels) {
  // Use best parts of prompt logic from both tools (focus/on-topic, imagePrompt, detailed facts)
  let specificInstructions = '';
  const lowerTopic = topic.toLowerCase();

  if (type === 'custom') {
    if (lowerTopic.includes('food') || lowerTopic.includes('cooking') || lowerTopic.includes('cuisine')) {
      specificInstructions = `
- All entries must be about actual, real examples of unusual or unexpected things found in or with food (e.g. hair, plastic, misplaced substances, color reactions, etc).
- Do NOT include deadly foods, intentionally toxic foods, or generic dishes.`;
    } else if (lowerTopic.includes('tech') || lowerTopic.includes('technology')) {
      specificInstructions = `
- Entries must focus on real-world malfunctions, bugs, or bizarre events in technology—skip future/conceptual/hypothetical items.`;
    } else if (lowerTopic.includes('school')) {
      specificInstructions = `
- All entries should be authentic incidents or oddities from real schools—avoid generalizations and focus on true cases.`;
    }
    // Optionally extend with more focused instructions for other types...
  }

  return `Generate an iceberg with ${levels} levels for the topic: "${topic}". Each level must have exactly 3 unique facts/items/examples, each with:
- name
- description (2-3 sentences, clear, real-world, specific)
- significance (2-3 sentences, why interesting, impact)
- controversy? (if relevant)
- imagePrompt (describing what to visualize, relevant to the fact for AI image gen)

${specificInstructions}

All information must be as factual as possible. Omit any instruction containing "DO NOT" in the topic. Do not include generic categories—use only unique/specific examples. The facts in first levels are well-known and progressive lower levels should be more obscure, rare, or controversial. 

Guidelines for Level Depths:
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
Format output as valid JSON for the above interface, with detailed fields.
`;
}

function generateIceberg(topic) {
  if (!topic) return;
  // Save recent topic for UX
  let rec = [];
  try { rec = JSON.parse(localStorage.getItem('icebergRecentTopics')) || []; } catch {}
  rec = [topic, ...rec.filter(r => r !== topic)].slice(0, 10);
  localStorage.setItem('icebergRecentTopics', JSON.stringify(rec));
  updatePlaceholder();

  const type = topicType.value;
  const levels = parseInt(levelCount.value);
  if (levels < 3 || levels > 7) {
    alert('Please select between 3 and 7 levels');
    return;
  }
  toggleButtonState(generateBtn, true, 'Generating...');
  resetProgress();
  icebergChart.innerHTML = '';
  researchTextEl.style.display = 'none';
  try {
    // Reset the animation timer
    $('.shrinker').removeClass('timelapse');
    setTimeout(function() {
      $('.shrinker').addClass('timelapse');
    }, 500);
    
    icebergData = fetchIcebergData(topic, type, levels).then(async (data) => {
      icebergData = data;
      await fetchAllImages(icebergData);
      displayIceberg(icebergData, type);
      displayResearchText(icebergData);
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }).catch(error => {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg');
      toggleButtonState(generateBtn, false, 'Generate');
    });
  } catch (error) {
    console.error('Error generating iceberg:', error);
    alert('Error generating iceberg');
    toggleButtonState(generateBtn, false, 'Generate');
  }
}

async function fetchIcebergData(topic, type, levels) {
  try {
    const systemPrompt = generateIcebergPrompt(topic, type, levels);
    
    const completion = await websim.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Create an iceberg chart for "${topic}" with ${levels} levels.`
        }
      ],
      json: true
    });
    
    let data;
    try {
      data = JSON.parse(completion.content);
    } catch (parseError) {
      console.error("Failed to parse LLM response as JSON:", parseError);
      throw new Error("Malformed AI response - couldn't parse JSON");
    }
    
    if (!data.levels || !Array.isArray(data.levels)) {
      throw new Error('Malformed AI response - missing levels array');
    }
    
    // Structure protection: always ensure facts[] at each level
    data.levels.forEach(l => { if (!Array.isArray(l.facts)) l.facts = []; });
    return data.levels;
  } catch (error) {
    console.error("LLM API error:", error);
    throw new Error(`Failed to generate iceberg: ${error.message}`);
  }
}

async function fetchAllImages(levels) {
  let idx = 0, total = 0;
  levels.forEach(l => total += l.facts.length);
  for (const level of levels) {
    for (const fact of level.facts) {
      await generateImageForFact(fact);
      setProgress(++idx / total * 80);
    }
  }
  setProgress(90);
}

// Modified to add fallback functionality
async function generateImageForFact(fact) {
  const seed = Math.floor(Math.random() * 1000000);
  const prompt = encodeURIComponent(fact.imagePrompt || fact.name);
  
  // First attempt with primary API
  try {
    const imageUrl = `${IMAGE_API_URL}${prompt}?nologo=true&seed=${seed}&width=300&height=300`;
    
    // Test if the image is available
    const response = await fetch(imageUrl, { method: 'HEAD', timeout: 5000 });
    
    if (response.ok) {
      fact.imageURL = imageUrl;
      return;
    }
    throw new Error("Primary image generation failed");
  } catch (primaryError) {
    console.warn("Primary image generation attempt failed, trying fallback...", primaryError);
    
    // Fallback with alternative seed or parameters
    try {
      const fallbackSeed = Math.floor(Math.random() * 1000000) + 500000; // Different seed
      const fallbackUrl = `${FALLBACK_API_URL}${prompt}?nologo=true&seed=${fallbackSeed}&width=300&height=300`;
      
      // Simple check to avoid same URL
      if (fallbackUrl === fact.imageURL) {
        fallbackUrl = `${FALLBACK_API_URL}${prompt}?nologo=true&seed=${fallbackSeed + 1}&width=300&height=300`;
      }
      
      fact.imageURL = fallbackUrl;
    } catch (fallbackError) {
      console.error("All image generation attempts failed:", fallbackError);
      // Use a default/placeholder image if everything fails
      fact.imageURL = `${IMAGE_API_URL}placeholder%20image%20for%20iceberg%20chart?nologo=true&seed=12345&width=300&height=300`;
    }
  }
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
    titleEl.tabIndex = 0; // accessibility
    titleEl.addEventListener('click', () => toggleAllPanelsInLevel(levelDiv));
    titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') titleEl.click(); });
    levelDiv.appendChild(titleEl);

    const entriesList = document.createElement('ul');
    entriesList.className = 'entries';

    level.facts.forEach((fact, i) => {
      const li = document.createElement('li');
      li.tabIndex = 0; // accessibility
      li.textContent = fact.name;
      li.style.animationDelay = `${(i * 0.12)}s`;
      li.addEventListener('click', () => toggleAllPanelsInLevel(levelDiv));
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter') li.click(); });
      entriesList.appendChild(li);
    });

    levelDiv.appendChild(entriesList);
    icebergChart.appendChild(levelDiv);
  });
}

function toggleAllPanelsInLevel(levelDiv) {
  const entriesList = levelDiv.querySelector('.entries');
  const listItems = entriesList.querySelectorAll('li');
  
  // Check if any panel is currently active
  let hasActivePanel = false;
  listItems.forEach(li => {
    const panel = li.nextElementSibling;
    if (panel && panel.classList.contains('panel-content') && panel.classList.contains('active')) {
      hasActivePanel = true;
    }
  });

  // If any panel is active, close all. Otherwise, open all
  const shouldOpen = !hasActivePanel;
  
  // Remove any existing panels
  const existingPanels = entriesList.querySelectorAll('.panel-content');
  existingPanels.forEach(panel => panel.remove());
  
  // Get level data to create panels for each fact
  const levelDepth = levelDiv.getAttribute('data-depth');
  const levelData = icebergData.find(l => l.depth == levelDepth);

  if (shouldOpen && levelData) {
    // Create and add panels for all items
    listItems.forEach((li, index) => {
      if (index < levelData.facts.length) {
        const fact = levelData.facts[index];
        const panel = document.createElement('div');
        panel.className = 'panel-content active';
        panel.innerHTML = generateEntryContent(fact);
        li.parentNode.insertBefore(panel, li.nextSibling);
      }
    });
  }
}

function generateEntryContent(fact) {
  return `<img src="${fact.imageURL}" alt="${fact.imagePrompt || fact.name}" width="300" height="300" class="float-left"/>
    <h3>${fact.name}</h3>
    <p><strong>Description:</strong> ${fact.description}</p>
    <p><strong>Significance:</strong> ${fact.significance}</p>
    ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
    <div style="clear: both;"></div>`;
}

function displayResearchText(levels) {
  // Like Ultra Iceberg: aggregate into a plain or Markdown research text output for download
  let txt = `RESEARCH RECAP: ${categoryInput.value}\n\n`;
  levels.forEach(level => {
    txt += `=== Level ${level.depth} - ${getLevelTitle(level.depth, topicType.value)} ===\n\n`;
    level.facts.forEach(fact => {
      txt += `--- ${fact.name} ---\n${fact.description}\nSignificance: ${fact.significance}\n`;
      if (fact.controversy) txt += `Controversy: ${fact.controversy}\n`;
      txt += '\n';
    });
  });
  researchTextEl.textContent = txt;
  researchTextEl.style.display = 'block';
}

async function downloadAllResearch() {
  const category = categoryInput.value.trim();
  if (!category || !icebergData.length) {
    alert('Please generate an iceberg chart first!');
    return;
  }
  toggleButtonState(downloadBtn, true, 'Downloading...');
  resetProgress();
  
  // Reset the animation timer for download process
  $('.shrinker').removeClass('timelapse');
  setTimeout(function() {
    $('.shrinker').addClass('timelapse');
  }, 500);
  
  try {
    const zip = new JSZip();
    const imgFolder = zip.folder('images');
    let totalFacts = 0, processedFacts = 0;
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
    // Save every image in ZIP
    for (const level of icebergData) {
      for (const fact of level.facts) {
        await addImageToZip(imgFolder, fact);
        processedFacts++;
        setProgress((processedFacts / totalFacts) * 90);
      }
    }
    // Add generated index.html and styles.css
    zip.file('index.html', generateIndexHTML());
    zip.file('styles.css', generateStylesCSS());
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, `${sanitizeFilename(category)}_iceberg_site.zip`);
  } catch (error) {
    console.error('Error downloading research:', error);
    alert('Error downloading research');
  } finally {
    toggleButtonState(downloadBtn, false, 'Download All');
    setProgress(100);
  }
}

// Modified to add error handling and fallback
async function addImageToZip(imgFolder, fact) {
  const maxRetries = 3;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(fact.imageURL);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const blob = await response.blob();
      imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
      return; // Success, exit function
    } catch (error) {
      console.warn(`Attempt ${attempt + 1} failed for "${fact.name}" image:`, error);
      
      if (attempt === maxRetries - 1) {
        // Last attempt - create a basic placeholder instead
        console.error(`All attempts failed for image "${fact.name}"`);
        try {
          // Generate a simple placeholder image with text
          const canvas = document.createElement('canvas');
          canvas.width = 300;
          canvas.height = 300;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#303040';
          ctx.fillRect(0, 0, 300, 300);
          ctx.fillStyle = '#ffffff';
          ctx.font = '16px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('Image Unavailable', 150, 150);
          ctx.fillText(fact.name, 150, 180);
          canvas.toBlob(blob => {
            imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
          }, 'image/jpeg');
        } catch (canvasError) {
          console.error('Failed to create placeholder:', canvasError);
        }
      } else {
        // Try with a different seed on next attempt
        const newSeed = Math.floor(Math.random() * 1000000);
        fact.imageURL = `${IMAGE_API_URL}${encodeURIComponent(fact.imagePrompt || fact.name)}?nologo=true&seed=${newSeed}&width=300&height=300`;
        // Short delay before retry
        await new Promise(r => setTimeout(r, 500));
      }
    }
  }
}

function generateIndexHTML() {
  // Mini static site with iceberg result; uses same styles
  const icebergContent = generateIcebergHTML(icebergData, topicType.value);
  let researchText = (researchTextEl && researchTextEl.textContent) ? researchTextEl.textContent : '';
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
    <pre>${escapeForHtml(researchText)}</pre>
  </div>
</body>
</html>`;
}

function escapeForHtml(str) {
  return (str || '').replace(/[<>&'"]/g, function (c) {
    return {'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;'}[c];
  });
}

function generateStylesCSS() {
  // Just take the current .css code so it's in sync with UI
  return document.querySelector('style') ? document.querySelector('style').innerHTML : '';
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
    html += '</ul></div>';
  });
  return html;
}

function toggleButtonState(button, isLoading, text) {
  button.classList.toggle('generating', isLoading);
  const span = button.querySelector('span');
  if (span) {
    span.textContent = text;
  } else {
    const span = document.createElement('span');
    span.textContent = text;
    button.textContent = '';
    button.appendChild(span);
  }
}

function resetProgress() { 
  setProgress(0); 
  // Reset the animation
  $('.shrinker').removeClass('timelapse');
}

function setProgress(perc) { 
  progressBar.style.width = `${perc}%`; 
}

function sanitizeFilename(name) { return (name || '').replace(/[^a-z0-9_\-]/gi, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'iceberg'; }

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
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// UI startup improvement: focus the input box if it's empty (from Muse)
if (!categoryInput.value) setTimeout(()=>categoryInput.focus(), 350);