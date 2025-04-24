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
  let totalFiles = 0;
  let processedFiles = 0;

  // 1. Add research text file
  zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
  totalFiles++;
  processedFiles++;
  if (progressCallback) {
    progressCallback((processedFiles / (icebergData.flatMap(l => l.facts).length + 3)) * 100);
  }

  // 2. Add images to the zip
  const imageAddPromises = [];
  for (const level of icebergData) {
    if (level.facts && Array.isArray(level.facts)) {
      for (const fact of level.facts) {
        totalFiles++;
        const promise = addImageToZip(imgFolder, fact)
          .then(() => {
            processedFiles++;
            if (progressCallback) {
              progressCallback((processedFiles / totalFiles) * 100);
            }
          })
          .catch(err => {
            console.error(`Skipping image for "${fact.name}" due to error: ${err}`);
            processedFiles++;
            if (progressCallback) {
              progressCallback((processedFiles / totalFiles) * 100);
            }
          });
        imageAddPromises.push(promise);
      }
    }
  }
  await Promise.all(imageAddPromises);

  // 3. Generate and add index.html
  totalFiles++;
  const indexHTML = generateIndexHTML(category, icebergData, topicType, researchContent);
  zip.file("index.html", indexHTML);
  processedFiles++;
  if (progressCallback) {
    progressCallback((processedFiles / totalFiles) * 100);
  }

  // 4. Generate and add styles.css
  totalFiles++;
  const stylesCSS = generateStylesCSS();
  zip.file("styles.css", stylesCSS);
  processedFiles++;
  if (progressCallback) {
    progressCallback((processedFiles / totalFiles) * 100);
  }

  // 5. Generate the zip file blob
  return await zip.generateAsync({ type: 'blob' });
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
    return;
  }

  try {
    const response = await fetch(fact.imageURL + '?_=' + Date.now(), { mode: 'cors' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} for ${fact.imageURL}`);
    }

    const blob = await response.blob();

    let extension = 'jpg';
    if (blob.type === 'image/png') extension = 'png';
    else if (blob.type === 'image/gif') extension = 'gif';
    else if (blob.type === 'image/webp') extension = 'webp';

    const filename = `${sanitizeFilename(fact.name)}.${extension}`;
    imgFolder.file(filename, blob);

  } catch (error) {
    console.error(`Error fetching or adding image for "${fact.name}" (${fact.imageURL}):`, error);
    throw error;
  }
}