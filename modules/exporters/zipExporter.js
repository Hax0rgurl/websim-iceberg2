import { generateIndexHTML, generateStylesCSS } from './htmlExporter.js';
import { sanitizeFilename } from '../utils/fileUtils.js';

/**
 * Creates a zip file containing all necessary iceberg website files.
 * @param {string} category - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array
 * @param {string} topicType - The type of iceberg
 * @param {string} researchContent - The text of the research
 * @param {Function} progressCallback - Function to update progress
 * @returns {Promise<Blob>} - ZIP file as a blob
 */
export async function createZipPackage(category, icebergData, topicType, researchContent, progressCallback) {
  const zip = new JSZip();
  const imgFolder = zip.folder('images');
  
  let numImagesToProcess = 0;
  if (icebergData && Array.isArray(icebergData)) {
    for (const level of icebergData) {
      if (level.facts && Array.isArray(level.facts)) {
        for (const fact of level.facts) {
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            numImagesToProcess++;
          }
        }
      }
    }
  }
  
  const totalFilesToProcess = 3 + numImagesToProcess; // research.txt, index.html, styles.css, and actual images
  let processedFiles = 0;

  const updateProgress = () => {
    processedFiles++;
    if (progressCallback && totalFilesToProcess > 0) {
      progressCallback((processedFiles / totalFilesToProcess) * 100);
    } else if (progressCallback) { 
      progressCallback(100);
    }
  };

  // 1. Add research text file
  zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
  updateProgress();

  // 2. Add images to the zip sequentially
  if (icebergData && Array.isArray(icebergData)) {
    for (const level of icebergData) {
      if (level.facts && Array.isArray(level.facts)) {
        for (const fact of level.facts) {
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            try {
              // addImageToZip will now store the actual zipped filename in fact.zippedImageFilename
              await addImageToZip(imgFolder, fact); 
              updateProgress();
            } catch (err) {
              console.error(`Skipping image for "${fact.name}" due to error: ${err.message}`);
              updateProgress(); // Still update progress for the attempted file
            }
          }
        }
      }
    }
  }

  // 3. Generate and add index.html
  // Pass icebergData which now contains fact.zippedImageFilename for processed images
  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  updateProgress();

  // 4. Generate and add styles.css
  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  updateProgress();
  
  if (progressCallback && processedFiles >= totalFilesToProcess && totalFilesToProcess > 0) {
      progressCallback(100);
  } else if (progressCallback && totalFilesToProcess === 0) {
      progressCallback(100);
  }

  // 5. Generate the zip file blob
  return await zip.generateAsync({ type: 'blob', streamFiles: true });
}

/**
 * Fetches an image and adds it to the JSZip folder.
 * Stores the actual filename used in the zip back into the fact object.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact) {
  if (!fact.imageURL || fact.imageURL.startsWith('https://via.placeholder.com')) {
    return;
  }

  try {
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_=${Date.now()}`
        : `${fact.imageURL}?_=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();

    let extension = 'jpg'; // Default extension
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';


    const filename = `${sanitizeFilename(fact.name)}.${extension}`;
    imgFolder.file(filename, blob);
    fact.zippedImageFilename = filename; // Store the actual filename for use in HTML generation

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; // Indicate failure or use a default placeholder name if needed
    throw error;
  }
}