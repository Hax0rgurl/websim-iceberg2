import { generateIndexHTML, generateStylesCSS } from './htmlExporter.js';
import { sanitizeFilename } from '../utils/fileUtils.js';
import JSZip from 'jszip'; // Import JSZip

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
          // Only count images that are not placeholders and have a URL
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            numImagesToProcess++;
          }
        }
      }
    }
  }
  
  // Files: research.txt, index.html, styles.css, and actual images
  const totalFilesToProcess = 3 + numImagesToProcess; 
  let processedFiles = 0;

  const updateProgress = () => {
    processedFiles++;
    if (progressCallback && totalFilesToProcess > 0) {
      progressCallback((processedFiles / totalFilesToProcess) * 100);
    } else if (progressCallback) { 
      // If totalFilesToProcess is 0 (e.g., no images, quick mode), still call progress to 100%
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
              await addImageToZip(imgFolder, fact); 
              // zippedImageFilename is set inside addImageToZip for use in HTML
              updateProgress();
            } catch (err) {
              console.error(`Skipping image for "${fact.name}" due to error: ${err.message}`);
              fact.zippedImageFilename = null; // Ensure it's null on error
              updateProgress(); // Still update progress for the attempted file
            }
          } else {
            fact.zippedImageFilename = null; // No image to zip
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
  
  // Ensure progress hits 100% if all files processed
  if (progressCallback && processedFiles >= totalFilesToProcess && totalFilesToProcess > 0) {
      progressCallback(100);
  } else if (progressCallback && totalFilesToProcess === 0) { // Case: No images to process
      progressCallback(100);
  }


  // 5. Generate the zip file blob
  return await zip.generateAsync({ type: 'blob', streamFiles: true }); // streamFiles is important
}

/**
 * Fetches an image and adds it to the JSZip folder.
 * Stores the actual filename used in the zip back into the fact object.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact) {
  // This function assumes fact.imageURL is valid and not a placeholder
  if (!fact.imageURL) {
    fact.zippedImageFilename = null;
    return;
  }

  try {
    // Add cache-busting query parameter
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_=${Date.now()}`
        : `${fact.imageURL}?_=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer(); // Convert blob to ArrayBuffer

    let extension = 'jpg'; // Default extension
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';
    // Add more types if necessary, e.g., avif

    const filename = `${sanitizeFilename(fact.name)}.${extension}`;
    imgFolder.file(filename, arrayBuffer); // Pass ArrayBuffer to JSZip
    fact.zippedImageFilename = filename; // Store the actual filename for use in HTML generation

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; // Indicate failure
    throw error; // Re-throw to be caught by the caller in createZipPackage
  }
}