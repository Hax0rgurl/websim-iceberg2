import { generateIndexHTML, generateStylesCSS } from './htmlExporter.js';
import { sanitizeFilename } from '../utils/fileUtils.js';

/**
 * Creates a zip file containing all necessary iceberg website files.
 * @param {string} category - The topic of the iceberg
 * @param {Array} icebergData - The iceberg data array. IMPORTANT: This array and its fact objects will be mutated with `zippedImageFilename`.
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
  
  const totalOperations = 3 + numImagesToProcess; // research.txt, index.html, styles.css, and actual images
  let completedOperations = 0;

  const updateAndReportProgress = () => {
    completedOperations++;
    if (progressCallback && totalOperations > 0) {
      progressCallback((completedOperations / totalOperations) * 100);
    } else if (progressCallback) { 
      progressCallback(100); // If totalOperations is 0, progress is 100%
    }
  };

  // 1. Add research text file
  zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
  updateAndReportProgress();

  // 2. Add images to the zip sequentially.
  // icebergData facts will be mutated with zippedImageFilename property.
  if (icebergData && Array.isArray(icebergData)) {
    for (const level of icebergData) {
      if (level.facts && Array.isArray(level.facts)) {
        for (const fact of level.facts) {
          if (fact.imageURL && !fact.imageURL.startsWith('https://via.placeholder.com')) {
            try {
              await addImageToZip(imgFolder, fact); 
              // fact.zippedImageFilename is set by addImageToZip on success
            } catch (err) {
              // Error logged in addImageToZip. fact.zippedImageFilename is set to null there.
              console.error(`Failed to process image for "${fact.name || 'Unknown Fact'}" for ZIP. It will be excluded. Error: ${err.message}`);
            }
            // Always update progress for an attempted operation, regardless of success or failure.
            updateAndReportProgress();
          }
        }
      }
    }
  }

  // 3. Generate and add index.html (uses mutated icebergData with zippedImageFilename)
  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  updateAndReportProgress();

  // 4. Generate and add styles.css
  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  updateAndReportProgress();
  
  // Ensure 100% is reported if all expected operations were accounted for.
  if (progressCallback && completedOperations >= totalOperations && totalOperations > 0) {
      progressCallback(100);
  } else if (progressCallback && totalOperations === 0) {
      progressCallback(100);
  }

  // 5. Generate the zip file blob
  // This is the most memory-intensive step.
  try {
    return await zip.generateAsync({ type: 'blob', streamFiles: true });
  } catch (zipError) {
    console.error("Error generating ZIP file:", zipError);
    // If this is an ArrayBuffer allocation error, it means the browser ran out of memory.
    if (zipError.message && (zipError.message.includes("ArrayBuffer") || zipError.message.includes("allocate"))) {
      throw new Error("Failed to generate ZIP: Browser ran out of memory. Try reducing the number of levels or images in your iceberg.");
    }
    throw zipError; // Re-throw other zip errors
  }
}

/**
 * Fetches an image and adds it to the JSZip folder.
 * Modifies the fact object by adding `zippedImageFilename`.
 * @param {JSZip} imgFolder - The JSZip folder to add images to
 * @param {Object} fact - The fact object containing image information
 * @returns {Promise<void>}
 */
async function addImageToZip(imgFolder, fact) {
  // Initialize zippedImageFilename to null. It will be updated on success.
  fact.zippedImageFilename = null;

  if (!fact.imageURL || fact.imageURL.startsWith('https://via.placeholder.com')) {
    // This should ideally be filtered out by the caller, but handle defensively.
    console.warn(`addImageToZip called with placeholder or missing image URL for "${fact.name}". Skipping.`);
    return;
  }

  try {
    // Add cache-busting parameter to try and avoid CORS issues with cached redirect issues from some providers
    const imageUrlWithCacheBust = fact.imageURL.includes('?') 
        ? `${fact.imageURL}&_cachebust=${Date.now()}`
        : `${fact.imageURL}?_cachebust=${Date.now()}`;

    const response = await fetch(imageUrlWithCacheBust, { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();

    // Determine file extension
    let extension = 'jpg'; // Default
    const type = blob.type.toLowerCase();
    if (type === 'image/png') extension = 'png';
    else if (type === 'image/gif') extension = 'gif';
    else if (type === 'image/webp') extension = 'webp';
    else if (type === 'image/jpeg') extension = 'jpg';
    // Consider adding more types if needed, or a more robust mapping.

    const filename = `${sanitizeFilename(fact.name || 'untitled_image')}.${extension}`;
    imgFolder.file(filename, blob);
    fact.zippedImageFilename = filename; // Successfully added, store the name

  } catch (error) {
    // Log the error and ensure zippedImageFilename remains null
    console.error(`Error processing image for ZIP for "${fact.name || 'Unknown Fact'}" (URL: ${fact.imageURL}):`, error.message);
    fact.zippedImageFilename = null; // Explicitly ensure it's null on failure
    throw error; // Re-throw to be handled by the caller in createZipPackage
  }
}