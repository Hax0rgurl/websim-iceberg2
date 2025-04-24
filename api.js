import { setProgress } from './ui.js';
import { getLevelTitle } from './utils/icebergUtils.js';

/**
 * Fetches iceberg data from the AI API.
 * @param {string} topic - The topic for the iceberg.
 * @param {string} type - The type of iceberg (custom, mystery, danger).
 * @param {number} levels - The number of levels for the iceberg.
 * @returns {Promise<Array>} - A promise that resolves to the iceberg data.
 */
export async function fetchIcebergData(topic, type, levels) {
  const systemPrompt = `You are an expert iceberg chart creator specializing in generating factual, informative, and progressively more obscure information. You output valid JSON.`;
  const userPrompt = generateIcebergPrompt(topic, type, levels);

  if (typeof websim === 'undefined' || !websim.chat || !websim.chat.completions) {
    throw new Error("Websim AI API is not available. Cannot generate iceberg data.");
  }

  try {
    const completion = await websim.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      json: true
    });

    if (!completion || !completion.content) {
      throw new Error("AI response was empty or invalid.");
    }

    let data;
    try {
      data = (typeof completion.content === 'string') ? JSON.parse(completion.content) : completion.content;
    } catch (error) {
      console.error("Error parsing JSON response:", error);
      console.log("Raw AI response:", completion.content);
      throw new Error("Failed to parse the AI's JSON response. The structure might be incorrect.");
    }

    if (!data || !Array.isArray(data.levels)) {
      console.log("Parsed AI response:", data);
      throw new Error("AI response is missing the 'levels' array or has an invalid structure.");
    }

    // Validate the data structure
    data.levels.forEach(level => {
      if (typeof level.depth !== 'number' || !Array.isArray(level.facts)) {
        console.warn("Invalid level structure found:", level);
      }
      level.facts.forEach(fact => {
        if (!fact.name || !fact.description || !fact.significance || !fact.imagePrompt) {
          console.warn("Fact missing required fields:", fact);
        }
      });
    });

    return data.levels;

  } catch (error) {
    console.error("Error calling LLM API:", error);
    throw new Error(`AI API Error: ${error.message}`);
  }
}

/**
 * Fetches images for all facts in the iceberg data.
 * @param {Array} levels - The array of iceberg levels.
 * @returns {Promise<void>} - A promise that resolves when all images are fetched.
 */
export async function fetchAllImages(levels) {
  const imagePromises = [];
  let totalImages = 0;
  let processedImages = 0;

  levels.forEach(level => {
    if (level.facts && Array.isArray(level.facts)) {
      level.facts.forEach(fact => {
        totalImages++;
        const promise = generateImageForFact(fact)
          .catch(err => console.error(`Failed to process image for ${fact.name}: ${err}`))
          .finally(() => {
            processedImages++;
            const imageProgress = totalImages > 0 ? (processedImages / totalImages) * 50 : 0;
            setProgress(50 + imageProgress);
          });
        imagePromises.push(promise);
      });
    }
  });

  if (imagePromises.length === 0) {
    console.warn("No facts found to generate images for.");
    setProgress(100);
    return;
  }

  await Promise.all(imagePromises);
  setProgress(100);
}

/**
 * Generates an appropriate image for a given fact.
 * @param {object} fact - The fact object containing details.
 * @returns {Promise<void>} - Modifies the fact object in place with the imageURL.
 */
export async function generateImageForFact(fact) {
  // Define Pollinations.ai as our fallback image generation API
  const POLLINATIONS_API_URL = 'https://image.pollinations.ai/prompt/';
  
  if (!fact.imagePrompt) {
    console.warn(`Fact "${fact.name}" is missing an imagePrompt.`);
    fact.imageURL = 'https://via.placeholder.com/300?text=No+Prompt';
    return;
  }

  try {
    // Try Websim image generation first if available
    if (typeof websim !== 'undefined' && websim.imageGen) {
      try {
        const result = await websim.imageGen({
          prompt: fact.imagePrompt,
          width: 300,
          height: 300,
        });
        if (result && result.url) {
          fact.imageURL = result.url;
          return;
        } else {
          console.warn("Websim image generation did not return a valid URL, falling back to Pollinations.ai");
        }
      } catch (websimError) {
        console.warn(`Websim image generation failed for "${fact.name}": ${websimError.message}. Falling back to Pollinations.ai`);
      }
    } else {
      console.log("Websim image generation not available, using Pollinations.ai");
    }

    // Fallback to Pollinations.ai API when Websim is unavailable or fails
    console.log(`Using Pollinations.ai fallback for image: "${fact.name}"`);
    const seed = Math.floor(Math.random() * 1000000);
    const encodedPrompt = encodeURIComponent(fact.imagePrompt);
    fact.imageURL = `${POLLINATIONS_API_URL}${encodedPrompt}?nologo=true&seed=${seed}&width=300&height=300`;

  } catch (error) {
    console.error(`Error generating image for "${fact.name}":`, error);
    fact.imageURL = `https://via.placeholder.com/300?text=Image+Error`;
  }
}

/**
 * Generates the main prompt for the AI to create the iceberg data.
 */
function generateIcebergPrompt(topic, type, levels) {
  let prompt = `Generate a ${levels}-level research iceberg chart about the topic: "${topic}".
The iceberg should explore facts, events, or items related to the topic, progressing from well-known at the top (Level 1) to extremely obscure, unsettling (${type === 'danger' ? 'dangerous' : type === 'mystery' ? 'mysterious' : 'unusual'}) at the bottom (Level ${levels}).

**Output Format Requirements:**
- Respond with ONLY valid JSON that strictly adheres to the TypeScript interface provided below. Do not include any text before or after the JSON object.
- Each level must contain EXACTLY 3 distinct facts/entries.
- Each fact MUST include:
    - \`name\`: A concise, specific title for the fact/entry (e.g., "The Bloop Sound", "Polybius Arcade Game").
    - \`description\`: A detailed description of the fact/entry (2-4 sentences). Must be factual and specific.
    - \`significance\`: Explain why this fact is interesting or relevant to the iceberg's progression (2-3 sentences).
    - \`controversy\`: (Optional) Briefly mention any debates, theories, or disputes surrounding the fact, if applicable. If none, omit this field or set to null.
    - \`imagePrompt\`: A short, descriptive prompt suitable for an AI image generator to create a relevant visual (e.g., "Eerie underwater microphone array", "Glitched retro arcade cabinet screen").

**Content Guidelines:**
- Accuracy is paramount. Use verifiable information. If dealing with theories or legends (especially at deeper levels), clearly state them as such. Avoid misinformation.
- Ensure a smooth progression in obscurity/danger/mystery. Level 1 should be common knowledge, Level ${levels} should be truly obscure or profound.
- Focus on specific, concrete examples, not broad categories (e.g., "The Tamam Shud Case" is better than "Unsolved Mysteries").
- If the user topic includes negative constraints (e.g., "DO NOT include X"), strictly adhere to them.

**Level Content Hints (${type} mode):**
${generateLevelGuidelines(type, levels)}

**TypeScript Interface for JSON output:**
\`\`\`typescript
interface IcebergFact {
  name: string;
  description: string;
  significance: string;
  controversy?: string | null; // Optional field
  imagePrompt: string;
}

interface IcebergLevel {
  depth: number; // Level number (1 to ${levels})
  title: string; // Descriptive title for the level (Use the hints provided above)
  facts: [IcebergFact, IcebergFact, IcebergFact]; // Exactly 3 facts per level
}

interface IcebergResponse {
  levels: IcebergLevel[]; // Array containing all level objects
}
\`\`\`

**JSON output example structure:**
\`\`\`json
{
  "levels": [
    {
      "depth": 1,
      "title": "Level 1 Title Hint",
      "facts": [
        { "name": "Fact 1.1", "description": "...", "significance": "...", "imagePrompt": "..." },
        { "name": "Fact 1.2", "description": "...", "significance": "...", "controversy": "...", "imagePrompt": "..." },
        { "name": "Fact 1.3", "description": "...", "significance": "...", "imagePrompt": "..." }
      ]
    },
    // ... more levels up to depth ${levels}
    {
      "depth": ${levels},
      "title": "Level ${levels} Title Hint",
      "facts": [
        { "name": "Fact ${levels}.1", "description": "...", "significance": "...", "controversy": "...", "imagePrompt": "..." },
        { "name": "Fact ${levels}.2", "description": "...", "significance": "...", "imagePrompt": "..." },
        { "name": "Fact ${levels}.3", "description": "...", "significance": "...", "imagePrompt": "..." }
      ]
    }
  ]
}
\`\`\`

Now, generate the JSON for the topic "${topic}".`;

  // Add specific instructions based on category if needed
  const lowerTopic = topic.toLowerCase();
  if (type === 'custom') {
    if (lowerTopic.includes('food') || lowerTopic.includes('cooking')) {
      prompt += "\n\n**Additional Hint:** For this 'food' topic, focus on unusual ingredients, strange food origins, peculiar cooking techniques, or surprising food facts. Avoid common recipes unless they have a very weird history.";
    } else if (lowerTopic.includes('tech')) {
      prompt += "\n\n**Additional Hint:** For this 'tech' topic, focus on obscure hardware/software, strange bugs, defunct technologies with interesting stories, or weird tech folklore/legends.";
    }
  }

  return prompt + "\n\nNow, generate the JSON for the topic \"" + topic + "\".";
}

/**
 * Generates descriptive guidelines for each level based on type and total levels.
 */
function generateLevelGuidelines(type, levels) {
  let guidelines = '';
  for (let i = 1; i <= levels; i++) {
    const title = getLevelTitleForAPI(i, type);
    const description = getLevelDescription(i, type, levels);
    guidelines += `- Level ${i} (${title}): ${description}\n`;
  }
  return guidelines;
}

/**
 * Helper function to get level titles - separate from the UI version to avoid circular imports
 */
function getLevelTitleForAPI(depth, type) {
  return getLevelTitle(depth, type);
}

/**
 * Provides a qualitative description for a given level's expected obscurity/danger/mystery.
 */
function getLevelDescription(depth, type, maxLevels) {
  const progress = depth / maxLevels;

  if (type === 'danger') {
    if (progress <= 0.2) return 'Commonly known risks, minor incidents, low impact.';
    if (progress <= 0.4) return 'Documented hazardous situations, moderate potential for harm.';
    if (progress <= 0.6) return 'Serious events with significant consequences, potential fatalities.';
    if (progress <= 0.8) return 'Severe disasters, widespread damage, high fatality rates.';
    return 'Catastrophic or existential threats, potentially world-altering.';
  }
  if (type === 'mystery') {
    if (progress <= 0.2) return 'Well-known trivia, easily searchable facts, common misconceptions.';
    if (progress <= 0.4) return 'Lesser-known facts, interesting tidbits, niche online discussions.';
    if (progress <= 0.6) return 'Obscure knowledge, requires specific searching, found in dedicated communities.';
    if (progress <= 0.8) return 'Deeply hidden information, conspiracy theories, potentially lost media/data.';
    return 'Highly speculative, borderline paranormal, reality-questioning concepts.';
  }
  // Default for 'custom' or other types
  if (progress <= 0.2) return 'Surface-level information, widely available, common knowledge.';
  if (progress <= 0.4) return 'Requires some specific interest, found in articles or introductory texts.';
  if (progress <= 0.6) return 'Needs dedicated research, found in specialized sources or communities.';
  if (progress <= 0.8) return 'Obscure findings, requires deep digging, limited documentation.';
  return 'Extremely niche, potentially unverified or single-source information, fringe topics.';
}