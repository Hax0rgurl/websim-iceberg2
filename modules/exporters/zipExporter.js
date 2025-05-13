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
  let imageCounter = 0; // Initialize a counter for unique image filenames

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
  
  const totalFilesToProcess = 3 + numImagesToProcess; 
  let processedFiles = 0;

  const updateProgress = () => {
    processedFiles++;
    if (progressCallback && totalFilesToProcess > 0) {
      progressCallback((processedFiles / totalFilesToProcess) * 100);
    } else if (progressCallback && totalFilesToProcess === 0) { 
      progressCallback(100); // Ensure 100% if no images to process (only 3 static files)
    }
  };

  zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
  updateProgress();

  if (icebergData && Array.isArray(icebergData)) {
    for (const level of icebergData) {
      if (level.facts && Array.isArray(level.facts)) {
        for (const fact of level.facts) {
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            try {
              // Pass the current value of imageCounter for unique naming, then increment
              await addImageToZip(imgFolder, fact, imageCounter++);
              updateProgress();
            } catch (err) {
              console.error(`Skipping image for "${fact.name}" due to error: ${err.message}`);
              fact.zippedImageFilename = null; 
              updateProgress(); 
            }
          } else {
            fact.zippedImageFilename = null; 
          }
        }
      }
    }
  }

  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  updateProgress();

  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  updateProgress();
  
  if (progressCallback && processedFiles >= totalFilesToProcess && totalFilesToProcess > 0) {
      progressCallback(100);
  } else if (progressCallback && totalFilesToProcess === 0 && processedFiles === 3) { // 3 static files processed
      progressCallback(100);
  }

  return await zip.generateAsync({ type: 'blob', streamFiles: true });
}

/**
 * Fetches an image and adds it to the JSZip folder using a unique filename.
 * Stores the actual filename used in the zip back into the fact object.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information
 * @param {number} imageIndex - A unique index for this image
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact, imageIndex) {
  if (!fact.imageURL) {
    fact.zippedImageFilename = null;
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
    const arrayBuffer = await blob.arrayBuffer(); 

    let extension = 'jpg'; 
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';

    // Generate a unique filename using the fact name and the unique index
    const baseFilename = sanitizeFilename(fact.name) || 'image';
    const filename = `${baseFilename}_${imageIndex}.${extension}`;
    
    imgFolder.file(filename, arrayBuffer); 
    fact.zippedImageFilename = filename; // Store for use in HTML

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; 
    throw error; 
  }
}