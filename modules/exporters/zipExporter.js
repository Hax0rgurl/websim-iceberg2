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
  
  // HTML, CSS, Research text + number of images
  const totalOperations = 3 + numImagesToProcess; 
  let completedOperations = 0;

  const updateProgress = () => {
    completedOperations++;
    if (progressCallback && totalOperations > 0) {
      progressCallback((completedOperations / totalOperations) * 100);
    } else if (progressCallback && totalOperations === 0) { 
      progressCallback(100); 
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
              console.error(`Skipping image for "${fact.name}" due to error: ${err.message}`);
              fact.zippedImageFilename = null; // Ensure this is null so HTML exporter uses placeholder
              updateProgress(); // Still count as a processed operation (attempted image)
            }
          } else {
            fact.zippedImageFilename = null; 
            // If it was a placeholder or no URL, it's not an image to process for progress in the same way,
            // but we've "handled" it. If numImagesToProcess only counts actual URLs, this is fine.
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
  
  // Ensure progress hits 100% if all operations are done
  if (progressCallback && completedOperations >= totalOperations && totalOperations > 0) {
      progressCallback(100);
  } else if (progressCallback && totalOperations === 0 && completedOperations === 3) {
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
    return; // No URL, nothing to process
  }

  try {
    // Add a cache-busting parameter. Some CDNs or servers might ignore it.
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_cachebust=${Date.now()}`
        : `${fact.imageURL}?_cachebust=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();

    // Check blob size before attempting to read into ArrayBuffer
    const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit per image
    if (blob.size > MAX_IMAGE_SIZE_BYTES) {
      console.warn(`Image for "${fact.name}" is too large (${(blob.size / 1024 / 1024).toFixed(2)}MB), skipping.`);
      fact.zippedImageFilename = null;
      // Optionally, create a text file with the URL as a fallback
      // imgFolder.file(`${sanitizeFilename(fact.name || 'image')}_${imageIndex}_url.txt`, fact.imageURL);
      return; // Skip adding this large image
    }
    
    const arrayBuffer = await blob.arrayBuffer(); 

    let extension = 'jpg'; // Default extension
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';
    // Add more types if necessary, or rely on default

    const baseFilename = sanitizeFilename(fact.name) || 'image';
    const filename = `${baseFilename}_${imageIndex}.${extension}`;
    
    imgFolder.file(filename, arrayBuffer); 
    fact.zippedImageFilename = filename; // Store the actual filename used in zip for HTML linking

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; // Ensure it's null on error
    // Optionally, create a text file with the URL as a fallback if fetching/processing fails
    // imgFolder.file(`${sanitizeFilename(fact.name || 'image')}_${imageIndex}_url.txt`, fact.imageURL);
    throw error; // Re-throw to be caught by createZipPackage if necessary for global error handling
  }
}