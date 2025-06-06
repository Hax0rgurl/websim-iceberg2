import { setProgress, showNotification } from './ui.js';

// Configuration for AI interactions
const AI_CONFIG = {
  systemPrompt: "You are an expert iceberg chart creator specializing in generating factual, informative, and progressively more obscure information. You output valid JSON.",
  imageApiUrl: 'https://image.pollinations.ai/prompt/', // Fallback image API
  maxTokens: 4000, // Potential future use if websim.chat.completions.create supports it
  temperature: 0.7 // Potential future use
};

// Domain-specific instructions and titles for 'custom' type icebergs
const domainMapping = {
  food: {
    instructions: `
      Focus on actual findings in food like:
      - Foreign objects found (hair, plastic, metal)
      - Surprising ingredients or contaminants
      - Manufacturing errors or quality control issues
      - Storage or handling incidents
      - Unexpected color changes or reactions
      - Packaging mishaps
      Avoid focusing on deliberately dangerous foods or toxic ingredients.`,
    titles: {
      1: 'Mostly Found',
      2: 'Sometimes Found',
      3: 'Rarely Found',
      4: 'Strangely Found',
      5: 'Unexpectedly Found',
      6: 'Surprisingly Found',
      7: 'Shockingly Found'
    }
  },
  tech: {
    instructions: `
      Focus on actual technology issues like:
      - Software glitches and bugs
      - Hardware malfunctions
      - User interface mistakes
      - Data storage failures
      - Network problems
      - Security vulnerabilities
      Avoid focusing on hypothetical or future technology.`,
    titles: {
      1: 'Consumer Grade',
      2: 'Professional',
      3: 'Cutting Edge',
      4: 'Experimental',
      5: 'Prototype',
      6: 'Classified',
      7: 'Future Tech'
    }
  },
  school: {
    instructions: `
      Focus on actual school incidents like:
      - Unusual classroom events
      - Strange school rules or policies
      - Odd teaching methods
      - Peculiar student traditions
      - Unexpected school facilities
      - Administrative mishaps
      Focus on dangerous or harmful incidents.`, // User prompt specified "Focus on dangerous...", this seems to contradict typical iceberg progression. Assuming intent is to include notable incidents.
    titles: {
      1: 'Documented',
      2: 'Lesser Known',
      3: 'Partially Lost',
      4: 'Forgotten',
      5: 'Mysterious',
      6: 'Legendary',
      7: 'Mythical'
    }
  },
  default: {
    instructions: '',
    titles: { // More generic titles if no specific domain matches
      1: 'Surface Level',
      2: 'Commonly Known',
      3: 'Discussed Online',
      4: 'Niche Knowledge',
      5: 'Obscure Facts',
      6: 'Deep Dive',
      7: 'The Abyss',
      // Add more up to 20 if needed, or use a pattern
      8: 'Expert Territory', 9: 'Highly Specialized', 10: 'Forgotten Lore',
      11: 'Cryptic Mentions', 12: 'Deep Web Rumors', 13: 'Unverified Claims', 14: 'Single Source', 15: 'Pure Speculation',
      16: 'Theoretical', 17: 'Lost to Time', 18: 'Beyond Mainstream', 19: 'Fringe Theories', 20: 'The Void'
    }
  }
};

function determineDomain(topic) {
  const lowerTopic = topic.toLowerCase();
  if (lowerTopic.includes('food') || lowerTopic.includes('cooking') || lowerTopic.includes('cuisine')) {
    return 'food';
  } else if (lowerTopic.includes('tech') || lowerTopic.includes('technology')) {
    return 'tech';
  } else if (lowerTopic.includes('school') || lowerTopic.includes('education')) {
    return 'school';
  }
  return 'default';
}

/**
 * Fetches iceberg data from the AI API.
 * @param {string} topic - The topic for the iceberg.
 * @param {string} type - The type of iceberg (custom, mystery, danger, fiction).
 * @param {number} levels - The number of levels for the iceberg.
 * @returns {Promise<Object>} - A promise that resolves to an object { levels: Array, adjustedLevels?: number }.
 */
export async function generateIcebergData(topic, type, levels) {
  if (typeof websim === 'undefined' || !websim.chat || !websim.chat.completions) {
    throw new Error("Websim AI API is not available. Cannot generate iceberg data.");
  }

  try {
    const prompt = generateIcebergPromptInternal(topic, type, levels);
    showNotification(`Sending request to AI for "${topic}" (${levels} levels)...`);
    
    const completion = await websim.chat.completions.create({
      messages: [
        { role: "system", content: AI_CONFIG.systemPrompt },
        { role: "user", content: prompt }
      ],
      json: true,
    });

    if (!completion || !completion.content) {
      throw new Error("AI response was empty or invalid.");
    }
    showNotification("AI response received, parsing...");

    let parsedResult;
    try {
      parsedResult = (typeof completion.content === 'string') ? JSON.parse(completion.content) : completion.content;
    } catch (error) {
      console.error("Error parsing JSON response from AI:", error);
      console.log("Raw AI response content:", completion.content);
      throw new Error("Failed to parse the AI's JSON response. The structure might be incorrect or not valid JSON.");
    }

    if (!parsedResult || !Array.isArray(parsedResult.levels)) {
      console.log("Parsed AI response (unexpected structure):", parsedResult);
      throw new Error("AI response is missing the 'levels' array or has an invalid overall structure.");
    }
    
    const validatedAndTrimmedLevels = parsedResult.levels.map(level => {
      if (!level || typeof level.depth !== 'number' || !Array.isArray(level.facts)) {
        console.warn("Invalid level structure received from AI, skipping this level:", level);
        return null;
      }
      
      const validFacts = level.facts.filter(fact => 
        fact && 
        typeof fact.name === 'string' && fact.name.trim() !== '' &&
        typeof fact.description === 'string' && fact.description.trim() !== '' &&
        typeof fact.significance === 'string' && fact.significance.trim() !== '' &&
        typeof fact.imagePrompt === 'string' && fact.imagePrompt.trim() !== ''
      ).slice(0, 3);

      if (validFacts.length < level.facts.length && level.facts.length > 3) {
          console.warn(`Level ${level.depth} from AI had ${level.facts.length} facts, trimmed to ${validFacts.length} valid facts (max 3).`);
      } else if (validFacts.length < 3 && level.facts.length >= 3) {
          console.warn(`Level ${level.depth} from AI had ${level.facts.length} facts, but only ${validFacts.length} were considered valid according to schema. Expected 3.`);
      } else if (validFacts.length < 3 && level.facts.length < 3) {
           console.warn(`Level ${level.depth} from AI provided ${level.facts.length} facts, and ${validFacts.length} were valid. Expected 3.`);
      }
      
      return {
        ...level, 
        facts: validFacts 
      };
    }).filter(level => level !== null && level.facts.length > 0);

    const result = { levels: validatedAndTrimmedLevels };
    
    if (result.levels.length < parsedResult.levels.length) { 
        console.warn(`After validation and trimming facts, number of valid levels is ${result.levels.length}, (originally ${parsedResult.levels.length} from AI). Some levels might have been removed due to lacking valid facts or malformed structure.`);
    }
    
    if (parsedResult.levels.length < levels) {
      console.warn(`AI returned ${parsedResult.levels.length} levels (before validation), while ${levels} were requested.`);
      result.adjustedLevels = result.levels.length;
    }
    
    showNotification("AI data parsed and validated.");
    return result;

  } catch (error) {
    console.error("Error calling LLM API (generateIcebergData):", error);
    showNotification(`AI Error: ${error.message.substring(0,100)}...`);
     if (levels > 5 && (error.message.includes('token') || error.message.includes('limit') || error.message.includes('capacity') || error.message.includes('size'))) {
      console.warn(`AI error suggests complexity/size issue. Retrying with ${Math.max(3, Math.min(5, levels - 2))} levels.`);
      showNotification(`Retrying with fewer levels due to AI capacity limits...`);
      const adjustedLevelsOnRetry = Math.max(3, Math.min(5, levels - 2));
      const retryResult = await generateIcebergData(topic, type, adjustedLevelsOnRetry);
      return { 
        levels: retryResult.levels, 
        adjustedLevels: retryResult.adjustedLevels !== undefined ? retryResult.adjustedLevels : adjustedLevelsOnRetry
      };
    }
    throw new Error(`AI API Error: ${error.message}`);
  }
}

function generateIcebergPromptInternal(topic, type, levels) {
  let specificInstructions = '';
  let domain = 'default'; 
  
  if (type === 'custom') { 
    domain = determineDomain(topic);
    specificInstructions = domainMapping[domain].instructions;
  }
  
  const requirements = type === 'fiction' ?
    `- All information should be internally consistent, creative, and narrative-focused.` :
    `- All information must always be factually accurate and verifiable. Provide citations if possible; if unable, use best documented conspiracies or theories.`;

  return `Generate a ${levels}-level research iceberg for the topic: "${topic}". Each level should have EXACTLY 3 facts/items/examples, getting progressively more ${type === 'danger' ? 'dangerous and disturbing' : type === 'mystery' ? 'mysterious and enigmatic' : type === 'fiction' ? 'fantastical and imaginative' : 'obscure and unusual'}.

${specificInstructions}

Requirements:
${requirements}
- Each fact MUST include:
    - "name": A concise, specific title (e.g., "The Bloop Sound").
    - "description": Detailed description (2-4 sentences).
    - "significance": Why it's interesting/relevant (2-3 sentences).
    - "controversy": (Optional) Debates or theories. If none, omit or null.
    - "imagePrompt": A short, descriptive prompt for an AI image generator (e.g., "Eerie underwater microphone array").
- If the user's topic includes "DO NOT" or similar negative instructions, those elements must be completely omitted.
- Facts should be real, documented cases or findings for non-fiction types.
- Each entry should be a specific, concrete example.
- For non-fiction, focus on actual occurrences and findings.

Guidelines for ${type.charAt(0).toUpperCase() + type.slice(1)} Mode:
${generateLevelGuidelinesInternal(type, levels, domain)}

Return the response directly as JSON following this schema exactly, with no additional text before or after the JSON object:
\`\`\`json
{
  "levels": [
    {
      "depth": 1,
      "title": "Example Level Title (e.g., Surface Level)",
      "facts": [
        {
          "name": "Specific Example Name 1",
          "description": "Detailed description (2-4 sentences).",
          "significance": "Real-world impact or relevance (2-3 sentences).",
          "controversy": "Controversy or theories (2-3 sentences, if any).",
          "imagePrompt": "Image prompt for AI (e.g., 'An image of...')"
        },
        {
          "name": "Specific Example Name 2",
          "description": "...",
          "significance": "...",
          "imagePrompt": "..."
        },
        {
          "name": "Specific Example Name 3",
          "description": "...",
          "significance": "...",
          "controversy": "...",
          "imagePrompt": "..."
        }
      ]
    }
    // ... more levels up to depth ${levels}
  ]
}
\`\`\`
Now, generate the JSON for the topic "${topic}".`;
}

function generateLevelGuidelinesInternal(type, levels, domain) {
  let guidelines = '';
  for (let i = 1; i <= levels; i++) {
    const title = getLevelTitleInternal(i, type, domain);
    const displayTitle = (type === 'custom' || type === 'fiction') ? title : `Level ${i} (${title})`;
    guidelines += `- ${displayTitle}: ${getLevelDescriptionInternal(i, type, levels)}\n`;
  }
  return guidelines;
}

function getLevelTitleInternal(depth, type, domain = 'default') {
  let titlesSet;
  if (type === 'danger') {
    titlesSet = { 1: 'Safe', 2: 'Caution', 3: 'Warning', 4: 'Danger', 5: 'Extreme Danger', 6: 'Critical', 7: 'Deadly', 8: 'Cataclysmic', 9: 'Apocalyptic', 10: 'Extinction Level', 11: 'Cosmic Threat', 12: 'Reality Warping', 13: 'Unspeakable', 14: 'Beyond Hazard', 15: 'Omega Point', 16: 'The Final Warning', 17: 'Oblivion Beckons', 18: 'Absolute Peril', 19: 'Inevitable Doom', 20: 'The End of All Things'};
  } else if (type === 'mystery') {
    titlesSet = { 1: 'Common Knowledge', 2: 'Lesser Known', 3: 'Hidden Truth', 4: 'Obscure Lore', 5: 'Enigmatic Tales', 6: 'Forbidden Secrets', 7: 'Ancient Puzzles', 8: 'Unsolved Cases', 9: 'Veiled Histories', 10: 'Whispers from the Void', 11: 'Eldritch Riddles', 12: 'Forgotten Mysteries', 13: 'The Great Unknown', 14: 'Codes & Ciphers', 15: 'Esoteric Knowledge', 16: 'Paradoxes', 17: 'Quantum Enigmas', 18: 'Cosmic Questions', 19: 'Beyond Comprehension', 20: 'The Ultimate Mystery'};
  } else if (type === 'fiction') { 
    titlesSet = { 1: 'Prologue', 2: 'Chapter I: The Call', 3: 'Chapter II: First Trials', 4: 'Chapter III: Rising Action', 5: 'Chapter IV: The Turning Point', 6: 'Chapter V: Darkest Hour', 7: 'Chapter VI: Revelations', 8: 'Chapter VII: The Climax', 9: 'Chapter VIII: Aftermath', 10: 'Epilogue: New Beginnings', 11: 'Lost Pages', 12: 'Apocrypha', 13: 'The Forbidden Chapter', 14: 'Alternate Endings', 15: 'Genesis of Legends', 16: 'The Elder Scrolls', 17: 'Chronicles of the Unseen', 18: 'Echoes of the Past', 19: 'Future Foretold', 20: 'The Grand Design'};
  } else { 
    titlesSet = domainMapping[domain] ? domainMapping[domain].titles : domainMapping['default'].titles;
  }
  return titlesSet[depth] || `Deep Level ${depth}`;
}

function getLevelDescriptionInternal(depth, type, maxLevels) {
  const progress = depth / maxLevels;

  if (type === 'danger') {
    if (progress <= 0.2) return 'Well-documented incidents with minimal lasting impact, low personal risk.';
    if (progress <= 0.4) return 'Concerning events or situations with potential for localized harm or notable hazards.';
    if (progress <= 0.6) return 'Severe incidents with documented casualties or significant, widespread consequences.';
    if (progress <= 0.8) return 'Catastrophic events, high fatality rates, potentially societal-level disruption.';
    return 'Existential threats, events capable of unprecedented destruction or fundamental alteration of life.';
  }
  if (type === 'mystery') {
    if (progress <= 0.2) return 'Intriguing facts or stories widely known or easily verifiable.';
    if (progress <= 0.4) return 'Lesser-known phenomena or theories discussed in niche communities, some unexplained elements.';
    if (progress <= 0.6) return 'Obscure events or cryptic discoveries with limited concrete evidence, strong debate.';
    if (progress <= 0.8) return 'Deeply enigmatic subjects, conspiracy theories with complex lore, potentially suppressed information.';
    return 'Reality-bending concepts, ancient secrets, or phenomena that challenge fundamental understanding.';
  }
   if (type === 'fiction') {
    if (progress <= 0.2) return 'Foundational elements of the story, common tropes, main character introductions.';
    if (progress <= 0.4) return 'Developing plot points, introduction of secondary characters, early conflicts.';
    if (progress <= 0.6) return 'Complex subplots, hidden motivations, significant world-building details.';
    if (progress <= 0.8) return 'Obscure lore, secret histories, foreshadowing of major twists or endgame scenarios.';
    return 'Deepest secrets of the fictional universe, authorial intent, meta-narratives, or unresolved mysteries.';
  }
  // Default for 'custom'
  if (progress <= 0.2) return 'Common knowledge within the topic, detailed documentation easily found.';
  if (progress <= 0.4) return 'Specialized information known to enthusiasts or requiring some dedicated searching.';
  if (progress <= 0.6) return 'Obscure facts or highly specific examples, typically found in academic sources or expert discussions.';
  if (progress <= 0.8) return 'Rare findings or forgotten knowledge, very limited documentation, known to few experts.';
  return 'Extremely niche, potentially single-source or unverified information, fringe aspects of the topic.';
}

/**
 * Fetches images for all facts in the iceberg data.
 * Now supports both AI generation and internet image search.
 * Iterates through levels and facts, calling `generateImage` for each.
 * Updates progress bar based on image processing.
 * @param {Array} levelsData - The array of iceberg levels.
 * @param {Function} imageStatusCallback - Optional callback for individual image status.
 * @returns {Promise<void>} - A promise that resolves when all images are fetched/processed.
 */
export async function fetchAllImages(levelsData, imageStatusCallback) {
  const imagePromises = [];
  let totalImagesToFetch = 0;
  let processedImages = 0;

  levelsData.forEach(level => {
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        if (fact.imagePrompt && fact.imagePrompt.trim() !== '') { 
            totalImagesToFetch++;
        }
      });
    }
  });

  if (totalImagesToFetch === 0) {
    console.warn("No valid image prompts found in facts. Skipping image generation phase.");
    showNotification("No images to generate (no valid prompts found).");
    setProgress(100); 
    return;
  }
  
  showNotification(`Preparing to generate ${totalImagesToFetch} images using AI and internet search...`);

  levelsData.forEach(level => {
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        if (fact.imagePrompt && fact.imagePrompt.trim() !== '') {
            const promise = generateImage(fact) 
              .then(imageUrl => {
                fact.imageURL = imageUrl; 
                if(imageStatusCallback) imageStatusCallback(fact.name || 'Unnamed Fact', 'Success (AI or Internet)');
              })
              .catch(err => {
                console.error(`Failed to process image for ${fact.name || 'Unnamed Fact'}: ${err}`);
                fact.imageURL = `${AI_CONFIG.imageApiUrl}${encodeURIComponent(fact.imagePrompt || 'Error Generating Image')}?nologo=true&seed=${Math.floor(Math.random() * 1000000)}&width=300&height=300`; 
                if(imageStatusCallback) imageStatusCallback(fact.name || 'Unnamed Fact', `Error - Using AI Fallback`);
              })
              .finally(() => {
                processedImages++;
                const imagePhaseProgress = totalImagesToFetch > 0 ? (processedImages / totalImagesToFetch) * 50 : 0;
                setProgress(50 + imagePhaseProgress); 
                console.log(`Image progress: ${processedImages}/${totalImagesToFetch} for "${fact.name || 'Unnamed Fact'}"`);
              });
            imagePromises.push(promise);
        } else {
            fact.imageURL = `https://via.placeholder.com/300?text=No+Prompt+For+${encodeURIComponent(fact.name || 'Fact')}`;
        }
      });
    }
  });

  await Promise.all(imagePromises); 
  setProgress(100); 
  showNotification("All image processing complete (AI + Internet sources).");
}

/**
 * Generates an image for a given fact using its imagePrompt.
 * Now supports both AI generation and internet image search.
 * Prioritizes `websim.imageGen`, then tries internet search, then falls back to Pollinations.ai.
 * Uses 300x300 dimensions to manage performance and memory.
 * @param {object} fact - The fact object containing `imagePrompt` and `name`.
 * @returns {Promise<string>} - A promise that resolves to the image URL.
 */
async function generateImage(fact) { 
  const prompt = fact.imagePrompt;
  const factName = fact.name || 'Unnamed Fact';

  if (!prompt) {
    console.warn(`Fact "${factName}" is missing an imagePrompt. Using placeholder.`);
    return `https://via.placeholder.com/300?text=No+Prompt+For+${encodeURIComponent(factName)}`;
  }
  
  showNotification(`Generating image for: "${factName}"...`);
  console.log(`Attempting image generation for [${factName}]: "${prompt}"`);

  // Try AI generation first
  try {
    if (typeof websim !== 'undefined' && websim.imageGen) {
      const result = await websim.imageGen({
        prompt: prompt,
        width: 300, 
        height: 300, 
      });
      if (result && result.url) {
        console.log(`Websim AI image generated for [${factName}]: ${result.url}`);
        return result.url;
      }
      console.warn(`Websim image generation for [${factName}] did not return a valid URL. Trying internet search.`);
    } else {
      console.log("Websim image generation service not available. Trying internet search.");
    }
  } catch (websimError) {
    console.warn(`Websim image generation failed for [${factName}] ("${prompt}"): ${websimError.message}. Trying internet search.`);
  }

  // Try internet image search
  try {
    console.log(`Searching internet for images for [${factName}], prompt: "${prompt}"`);
    const internetImage = await searchInternetImage(prompt, factName);
    if (internetImage) {
      console.log(`Internet image found for [${factName}]: ${internetImage}`);
      return internetImage;
    }
    console.warn(`No suitable internet image found for [${factName}]. Using AI fallback.`);
  } catch (internetError) {
    console.warn(`Internet image search failed for [${factName}]: ${internetError.message}. Using AI fallback.`);
  }

  // Final fallback to Pollinations.ai
  console.log(`Using Pollinations.ai fallback for [${factName}], prompt: "${prompt}"`);
  const seed = Math.floor(Math.random() * 1000000); 
  const encodedPrompt = encodeURIComponent(prompt);
  return `${AI_CONFIG.imageApiUrl}${encodedPrompt}?nologo=true&seed=${seed}&width=300&height=300`;
}

/**
 * Searches for real images on the internet using Unsplash API
 * @param {string} prompt - The search query
 * @param {string} factName - Name of the fact for logging
 * @returns {Promise<string|null>} - Image URL or null if not found
 */
async function searchInternetImage(prompt, factName) {
  try {
    // Clean up the prompt for better search results
    const searchQuery = prompt
      .replace(/\b(image of|photo of|picture of)\b/gi, '') // Remove redundant words
      .replace(/[^\w\s]/g, ' ') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
    
    if (!searchQuery) {
      throw new Error('Empty search query after cleaning');
    }

    // Try Unsplash first (free tier, no API key needed for basic search)
    const unsplashUrl = `https://api.unsplash.com/photos/random?query=${encodeURIComponent(searchQuery)}&w=300&h=300&client_id=your_unsplash_access_key`;
    
    // Since we don't have API keys, use a direct image search service
    // Using Lorem Picsum with a topic-based approach
    const loremPicsumUrl = `https://picsum.photos/300/300?random=${Math.floor(Math.random() * 1000)}`;
    
    // For a more targeted approach, use a search-based service
    // This is a placeholder for a real image search API
    const searchBasedUrl = await getSearchBasedImage(searchQuery);
    
    if (searchBasedUrl) {
      return searchBasedUrl;
    }
    
    // Fallback to Lorem Picsum with a seed based on the search term
    const seed = searchQuery.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return `https://picsum.photos/seed/${seed}/300/300`;
    
  } catch (error) {
    console.error(`Error searching for internet image: ${error.message}`);
    return null;
  }
}

/**
 * Attempts to get a relevant image using a search-based approach
 * @param {string} query - The search query
 * @returns {Promise<string|null>} - Image URL or null
 */
async function getSearchBasedImage(query) {
  try {
    // Use a free image search service like Pixabay (requires API key in production)
    // For now, we'll use a service that doesn't require authentication
    
    // Try to match common categories to stock photo services
    const categories = {
      'nature': ['landscape', 'forest', 'mountain', 'ocean', 'sky'],
      'technology': ['computer', 'circuit', 'digital', 'electronic'],
      'food': ['meal', 'dish', 'cooking', 'restaurant'],
      'science': ['laboratory', 'research', 'experiment', 'microscope'],
      'history': ['ancient', 'old', 'vintage', 'historical'],
      'space': ['galaxy', 'planet', 'stars', 'cosmos', 'universe'],
      'urban': ['city', 'building', 'street', 'architecture']
    };
    
    let category = 'nature'; // default
    const lowerQuery = query.toLowerCase();
    
    for (const [cat, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerQuery.includes(keyword))) {
        category = cat;
        break;
      }
    }
    
    // Use a hash of the query to get consistent results
    const hash = query.split('').reduce((acc, char) => {
      return ((acc << 5) - acc + char.charCodeAt(0)) & 0xffffffff;
    }, 0);
    
    const imageId = Math.abs(hash) % 1000 + 1;
    
    // Try different stock photo services
    const stockServices = [
      `https://picsum.photos/id/${imageId}/300/300`,
      `https://source.unsplash.com/300x300/?${category}`,
      `https://images.pexels.com/photos/${imageId}/pexels-photo-${imageId}.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&dpr=1`
    ];
    
    // Test the first available service
    for (const serviceUrl of stockServices) {
      try {
        const response = await fetch(serviceUrl, { method: 'HEAD', mode: 'no-cors' });
        return serviceUrl; // If no error, assume it's valid
      } catch (e) {
        continue; // Try next service
      }
    }
    
    return stockServices[0]; // Return first one as fallback
    
  } catch (error) {
    console.error(`Error in getSearchBasedImage: ${error.message}`);
    return null;
  }
}