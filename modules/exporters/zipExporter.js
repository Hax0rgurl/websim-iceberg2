import { generateIndexHTML, generateStylesCSS } from './htmlExporter.js';
import { sanitizeFilename } from '../utils/fileUtils.js';
import JSZip from 'jszip'; // Import JSZip

/**
 * Creates a zip file containing all necessary iceberg website files.
 * @param {string} category - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array, facts may contain 'imageURL' and will be updated with 'zippedImageFilename'.
 * @param {string} topicType - The type of iceberg
 * @param {string} researchContent - The text of the research
 * @param {Function} progressCallback - Function to update progress (e.g., setProgress from ui.js)
 * @param {Function} notificationCallback - Function to show notifications (e.g., showNotification from ui.js)
 * @returns {Promise<Blob>} - ZIP file as a blob
 */
export async function createZipPackage(category, icebergData, topicType, researchContent, progressCallback, notificationCallback) {
  const zip = new JSZip();
  const imgFolder = zip.folder('images');
  
  // Count images that are not placeholders and have a URL to be processed.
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
  
  // Total files: research.txt, index.html, styles.css, plus actual images.
  const totalFilesToProcess = 3 + numImagesToProcess; 
  let processedFiles = 0;

  // Helper function to update progress and potentially show notifications.
  const updateProgress = (message) => {
    processedFiles++;
    if (progressCallback && totalFilesToProcess > 0) {
      progressCallback((processedFiles / totalFilesToProcess) * 100);
    } else if (progressCallback) { 
      progressCallback(100); // If no files (e.g., quick mode), jump to 100%.
    }
    if (notificationCallback && message) {
        // notificationCallback(message); // This might be too noisy, using console.log for now
        console.log(`Zip Progress: ${message} (${processedFiles}/${totalFilesToProcess})`);
    } else if (message) {
        console.log(`Zip Progress: ${message} (${processedFiles}/${totalFilesToProcess})`);
    }
  };

  // 1. Add research text file
  const researchFilename = `${sanitizeFilename(category)}_research.txt`;
  zip.file(researchFilename, researchContent);
  updateProgress(`Added ${researchFilename}`);

  // 2. Add images to the zip sequentially.
  // This is crucial for memory management: process one image at a time.
  if (icebergData && Array.isArray(icebergData)) {
    for (const level of icebergData) {
      if (level.facts && Array.isArray(level.facts)) {
        for (const fact of level.facts) {
          // Only process images with valid URLs that are not placeholders.
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            try {
              // `addImageToZip` fetches the image, adds it to the zip, and updates `fact.zippedImageFilename`.
              await addImageToZip(imgFolder, fact); 
              updateProgress(`Added image for "${fact.name || 'Unnamed Fact'}"`);
            } catch (err) {
              console.error(`Skipping image for "${fact.name || 'Unnamed Fact'}" due to error: ${err.message}`);
              fact.zippedImageFilename = null; // Mark as failed/skipped for HTML generation.
              updateProgress(`Failed image for "${fact.name || 'Unnamed Fact'}"`); // Still count as processed for progress.
            }
          } else {
            fact.zippedImageFilename = null; // No image to zip, ensure property is set.
          }
        }
      }
    }
  }

  // 3. Generate and add index.html.
  // It's important this step runs *after* images are processed, so `fact.zippedImageFilename` is populated.
  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  updateProgress("Added index.html");

  // 4. Generate and add styles.css
  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  updateProgress("Added styles.css");
  
  // Ensure progress hits 100% if all files processed, especially if no images were there.
  if (progressCallback && processedFiles >= totalFilesToProcess && totalFilesToProcess > 0) {
      progressCallback(100);
  } else if (progressCallback && totalFilesToProcess === 0) {
      progressCallback(100);
      if (notificationCallback) notificationCallback("Zip package created (no images).");
      else console.log("Zip package created (no images).");
  }
  
  if (notificationCallback) notificationCallback("Finalizing ZIP package...");
  else console.log("Finalizing ZIP package...");

  // 5. Generate the zip file blob.
  // `streamFiles: true` is important for memory efficiency, especially with many/large files.
  // It processes files in a streaming fashion rather than loading everything into memory at once.
  return await zip.generateAsync({ type: 'blob', streamFiles: true });
}

/**
 * Fetches an image and adds it to the JSZip folder.
 * Stores the actual filename used in the zip back into the fact object (`fact.zippedImageFilename`).
 * This allows `generateIndexHTML` to correctly reference images within the zip.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information (imageURL, name)
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact) {
  // This function assumes fact.imageURL is valid and not a placeholder.
  if (!fact.imageURL) {
    fact.zippedImageFilename = null; // Ensure property exists even if no image.
    return;
  }

  try {
    // Add a cache-busting query parameter to ensure fresh fetch.
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_=${Date.now()}`
        : `${fact.imageURL}?_=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' }); // CORS mode is essential for cross-origin fetches.

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob(); // Get the image data as a Blob.

    // Determine file extension from blob type, default to 'jpg'.
    let extension = 'jpg'; 
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';
    // Add more types if necessary (e.g., avif).

    const filename = `${sanitizeFilename(fact.name || 'image')}.${extension}`; // Create a safe filename.
    imgFolder.file(filename, blob); // Add the image blob to the zip folder.
    
    // CRITICAL: Store the filename used in the zip back into the fact object.
    // This allows the HTML generator to use the correct relative path for the image.
    fact.zippedImageFilename = filename; 

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name || 'Unnamed Fact'}" (${fact.imageURL}):`, error);
    fact.zippedImageFilename = null; // Indicate failure by setting to null.
    throw error; // Re-throw to be caught by the caller in `createZipPackage`.
  }
}