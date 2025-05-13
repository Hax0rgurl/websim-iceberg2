import { sanitizeFilename } from '/modules/utils/fileUtils.js';
import { generateHtmlStructure } from '/modules/exporters/templates/htmlTemplates.js';
import { getExportStyles } from '/modules/exporters/styles/cssStyles.js';
import { getLevelTitle } from '/modules/utils/icebergUtils.js';

/**
 * Generates the full HTML structure for the downloadable website.
 * @param {string} topic - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array (facts may contain 'zippedImageFilename')
 * @param {string} topicType - The type of iceberg
 * @param {string} researchTextContent - The text research content
 * @returns {string} - HTML content for the website
 */
export function generateIndexHTML(topic, icebergData, topicType, researchTextContent) {
  const icebergContentHTML = generateIcebergContent(icebergData, topicType);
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
      let imageSrc;
      if (fact.imageURL && fact.imageURL.startsWith('https://via.placeholder.com')) {
        // If the original URL is a placeholder, use it directly
        imageSrc = fact.imageURL;
      } else if (fact.zippedImageFilename) {
        // If image was successfully zipped, use its path from the zip
        imageSrc = `images/${fact.zippedImageFilename}`;
      } else {
        // Fallback for images that might have failed zipping or other edge cases
        imageSrc = `https://via.placeholder.com/300x300?text=${encodeURIComponent(fact.name || 'Image Error')}`;
      }
      
      const imageAlt = fact.imagePrompt || fact.name || 'Fact image';

      return `
        <li>
          ${fact.name || 'Unnamed Fact'}
          <div class="panel-content">
            <img src="${imageSrc}" alt="${imageAlt}" width="300" height="300" class="float-left" loading="lazy"/>
            <h3>${fact.name || 'Unnamed Fact'}</h3>
            <p><strong>Description:</strong> ${fact.description || 'N/A'}</p>
            <p><strong>Significance:</strong> ${fact.significance || 'N/A'}</p>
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