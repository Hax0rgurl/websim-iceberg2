/**
 * Utility functions for iceberg operations that are shared across multiple files
 */

/**
 * Gets the title for a level based on its depth and type.
 * @param {number} depth - The level depth
 * @param {string} type - The iceberg type
 * @returns {string} - The level title
 */
export function getLevelTitle(depth, type) {
  // Define title sets
  const dangerTitles = {
    low: ['Surface Skim', 'Shallow Concerns', 'Known Hazards', 'Documented Dangers', 'Serious Incidents'],
    mid: ['High Risk Zones', 'Critical Events', 'Deadly Occurrences', 'Catastrophic Failures', 'Widespread Disasters'],
    high: ['Existential Threats', 'Unprecedented Calamities', 'Nightmarish Realities', 'Civilization Enders?', 'Beyond Comprehension'],
    abyss: ['Theoretical Maximums', 'Cosmic Horrors', 'Reality Breakers', 'Ultimate Annihilation', 'The Final Event']
  };
  
  const mysteryTitles = {
    low: ['Common Knowledge', 'Widely Known', 'Discussed Online', 'Lesser Known Facts', 'Hidden Details'],
    mid: ['Obscure Information', 'Niche Communities', 'Lost Media', 'Unverified Accounts', 'Urban Legends'],
    high: ['Cryptic Clues', 'Deep Web Rumors', 'Forbidden Knowledge', 'Cover-ups & Conspiracies', 'Unexplained Phenomena'],
    abyss: ['Eldritch Secrets', 'Alternate Realities?', 'Beyond Human Understanding', 'The True Abyss', '???']
  };
  
  const customTitles = {
    low: ['Surface Level', 'Commonly Found', 'Well Documented', 'Intermediate Knowledge', 'Specialist Area'],
    mid: ['Advanced Topics', 'Expert Findings', 'Rare Occurrences', 'Obscure Examples', 'Highly Specific Cases'],
    high: ['Cutting Edge', 'Experimental Data', 'Theoretical Concepts', 'Forgotten History', 'Barely Documented'],
    abyss: ['Lost Knowledge', 'Unverified Reports', 'Single Source Claims', 'Pure Speculation', 'The Fringe']
  };

  let titleSet;
  if (type === 'danger') titleSet = dangerTitles;
  else if (type === 'mystery') titleSet = mysteryTitles;
  else titleSet = customTitles;

  const maxDepth = 20;
  const sectionSize = 5;
  let section;
  let index = (depth - 1) % sectionSize;

  if (depth <= 5) section = 'low';
  else if (depth <= 10) section = 'mid';
  else if (depth <= 15) section = 'high';
  else if (depth <= maxDepth) section = 'abyss';
  else return `Level ${depth}`;

  return titleSet[section][index] || `Level ${depth}`;
}