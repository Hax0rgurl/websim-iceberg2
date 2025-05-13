import { sanitizeFilename } from '../utils/fileUtils.js';
import { generateHtmlStructure } from './templates/htmlTemplates.js';
import { getExportStyles } from './styles/cssStyles.js';
import { getLevelTitle } from '../utils/icebergUtils.js';

/**
 * Generates the full HTML structure for the downloadable website.
 * @param {string} topic - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array
 * @param {string} topicType - The type of iceberg
 * @param {string} researchTextContent - The text research content
 * @returns {string} - HTML content for the website
 */
export function generateIndexHTML(topic, icebergData, topicType, researchTextContent) {
  // Generate the dynamic iceberg content first
  const icebergContentHTML = generateIcebergContent(icebergData, topicType);
  
  // Use the template to create the full HTML page
  return generateHtmlStructure(topic, icebergContentHTML, researchTextContent);
}

/**
 * Generates the CSS styles for the downloadable website.
 * @returns {string} - CSS content for the website
 */
export function generateStylesCSS() {
  return getExportStyles();
}

/**
 * Generates the HTML content for all iceberg levels.
 * @param {Array} icebergData - The iceberg data array
 * @param {string} topicType - The type of iceberg
 * @returns {string} - HTML content for the iceberg levels
 */
function generateIcebergContent(icebergData, topicType) {
  return icebergData.map(level => {
    const factHTML = level.facts.map(fact => {
      const imageFilename = fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')
          ? `images/${sanitizeFilename(fact.name)}.jpg` // Assuming jpg, addImageToZip handles actual extension
          : `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image')}`;
      const imageAlt = fact.imagePrompt || fact.name || 'Fact image';

      return `
        <li>
          ${fact.name || 'Unnamed Fact'}
          <div class="panel-content">
            <img src="${imageFilename}" alt="${imageAlt}" width="300" height="300" class="float-left" loading="lazy"/>
            <h3>${fact.name || 'Unnamed Fact'}</h3>
            <p><strong>Description:</strong> ${fact.description || 'No description available.'}</p>
            <p><strong>Significance:</strong> ${fact.significance || 'No significance noted.'}</p>
            ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
            <div style="clear: both;"></div>
          </div>
        </li>
      `;
    }).join('');

    return `
      <div class="level" data-depth="${level.depth}">
        <h2 class="level-title">Level ${level.depth} - ${getLevelTitle(level.depth, topicType)}</h2>
        <ul class="entries">
          ${factHTML}
        </ul>
      </div>
    `;
  }).join('');
}