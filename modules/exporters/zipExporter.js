import { generateIndexHTML, generateStylesCSS } from './htmlExporter.js';
import { sanitizeFilename } from '../utils/fileUtils.js';
import JSZip from 'jszip'; // Import JSZip

/**
 * Creates a zip file containing all necessary iceberg website files.
 * @param {string} category - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array
 * @param {string} topicType - The type of iceberg
 * @param {string} researchContent - The text of the research
 * @param {Function} progressCallback - Function to update progress (0-100)
 * @returns {Promise<Blob>} - ZIP file as a blob
 */
export async function createZipPackage(category, icebergData, topicType, researchContent, progressCallback) {
  const zip = new JSZip();
  const imgFolder = zip.folder('images');
  
  let numImagesToProcess = 0;
  let imageCounter = 0; 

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
  
  // HTML, CSS, Research text files + number of actual images
  const totalOperations = 3 + numImagesToProcess; 
  let completedOperations = 0;

  const updateProgress = () => {
    completedOperations++;
    let currentProgress = 0;
    if (totalOperations > 0) {
      currentProgress = (completedOperations / totalOperations) * 100;
    } else if (completedOperations >= 3) { // Case where there are no images, but 3 text files
      currentProgress = 100;
    }
    if (progressCallback) {
      progressCallback(Math.min(100, currentProgress)); // Cap at 100%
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
              await addImageToZip(imgFolder, fact, imageCounter++);
              updateProgress();
            } catch (err) {
              console.error(`Skipping image for "${fact.name || 'Unnamed fact'}" due to error: ${err.message}. Image URL: ${fact.imageURL}`);
              fact.zippedImageFilename = null; 
              updateProgress(); // Still count as a processed operation (attempted image)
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
  
  // Ensure progress hits 100% if all operations are done (or if no operations were needed beyond base files)
  if (progressCallback && completedOperations >= totalOperations) {
      progressCallback(100);
  } else if (progressCallback && totalOperations === 0 && completedOperations === 3) { // No images, 3 text files
      progressCallback(100);
  } else if (progressCallback && totalOperations === 3 && numImagesToProcess === 0 && completedOperations === 3){ //Explicitly check if all 3 text files are done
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
    console.warn(`Fact "${fact.name || 'Unnamed fact'}" has no imageURL. Skipping zip.`);
    return; 
  }

  try {
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_cachebust=${Date.now()}`
        : `${fact.imageURL}?_cachebust=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();
    console.log(`Fetched image for "${fact.name || 'Unnamed fact'}": size ${blob.size} bytes, type ${blob.type}. URL: ${fact.imageURL}`);


    const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit per image
    if (blob.size === 0) {
      console.warn(`Image for "${fact.name || 'Unnamed fact'}" is empty (0 bytes). Skipping. URL: ${fact.imageURL}`);
      fact.zippedImageFilename = null;
      return;
    }
    if (blob.size > MAX_IMAGE_SIZE_BYTES) {
      console.warn(`Image for "${fact.name || 'Unnamed fact'}" is too large (${(blob.size / 1024 / 1024).toFixed(2)}MB), skipping. URL: ${fact.imageURL}`);
      fact.zippedImageFilename = null;
      return; 
    }
    
    let extension = 'jpg'; 
    const type = blob.type.toLowerCase();
    if (type.startsWith('image/')) { // More robust check for image types
        extension = type.split('/')[1];
        if (extension === 'jpeg') extension = 'jpg';
        if (!['png', 'gif', 'webp', 'jpg'].includes(extension)) {
            console.warn(`Unsupported image type "${type}" for fact "${fact.name}", defaulting to .jpg extension.`);
            extension = 'jpg';
        }
    } else {
        console.warn(`Blob type "${type}" for fact "${fact.name}" is not an image type, defaulting to .jpg extension.`);
        extension = 'jpg';
    }


    const baseFilename = sanitizeFilename(fact.name) || 'image';
    const filename = `${baseFilename}_${imageIndex}.${extension}`;
    
    imgFolder.file(filename, blob, { binary: true }); 
    fact.zippedImageFilename = filename; 
    console.log(`Added "${filename}" to zip for fact "${fact.name || 'Unnamed fact'}".`);

  } catch (error) {
    console.error(`Error processing image for "${fact.name || 'Unnamed fact'}" (URL: ${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; 
    throw error; 
  }
}