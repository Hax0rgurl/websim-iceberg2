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
      progressCallback(100); // Should not happen if there's always at least 3 files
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
              await addImageToZip(imgFolder, fact);
              updateProgress();
            } catch (err) {
              console.error(`Skipping image for "${fact.name}" due to error: ${err.message}`);
              // This slot was counted in numImagesToProcess. To ensure progress reaches 100%,
              // we still call updateProgress as an "attempted" file.
              updateProgress();
            }
          }
        }
      }
    }
  }

  // 3. Generate and add index.html
  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  updateProgress();

  // 4. Generate and add styles.css
  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  updateProgress();
  
  // Ensure progress hits 100% if there were rounding issues or if all files were processed.
  if (progressCallback && processedFiles >= totalFilesToProcess && totalFilesToProcess > 0) {
      progressCallback(100);
  } else if (progressCallback && totalFilesToProcess === 0) { // Case of no files (empty iceberg)
      progressCallback(100);
  }


  // 5. Generate the zip file blob
  // streamFiles: true can help with memory for very large zips.
  return await zip.generateAsync({ type: 'blob', streamFiles: true });
}

/**
 * Fetches an image and adds it to the JSZip folder.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact) {
  if (!fact.imageURL || fact.imageURL.startsWith('https://via.placeholder.com')) {
    console.log(`Skipping placeholder/missing image for "${fact.name}"`);
    return; // This case is pre-filtered now, but good to keep as safety.
  }

  try {
    // Append a cache-busting query parameter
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

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    throw error; // Re-throw to be caught by the caller
  }
}