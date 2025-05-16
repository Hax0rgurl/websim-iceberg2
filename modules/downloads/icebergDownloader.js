import { toggleButtonState, setProgress, resetProgress } from '../ui.js';
import { createZipPackage } from '../exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from '../utils/fileUtils.js';
import { generateResearchText } from '../icebergGeneration.js';

/**
 * Creates a zip file containing the iceberg website and research text.
 */
export async function downloadAllResearch(category, icebergDataOriginal, topicType) {
  if (!category || !icebergDataOriginal || icebergDataOriginal.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }

  // Removed the incorrect check for global JSZip.
  // The createZipPackage function in zipExporter.js handles the JSZip import.
  // If JSZip fails to load/import there, an error will be thrown by `new JSZip()`
  // and caught by the try...catch block below.

  const downloadBtn = document.getElementById('downloadBtn');
  
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress();

  try {
    // Perform a deep copy to ensure clean data for zipping
    const icebergDataForZip = JSON.parse(JSON.stringify(icebergDataOriginal));

    // Reliably generate research content using the current (copied) data
    // The generateResearchText function in icebergGeneration.js now correctly uses type and topic
    const researchContent = generateResearchText(icebergDataForZip, topicType, category);
    
    if (!researchContent) {
        console.warn("Research content generation returned empty. Proceeding with placeholder.");
        // researchContent = `Research for ${category} could not be generated at this time.`;
        // Decided against placeholder, as generateResearchText should be robust. If it's empty, it's an issue there.
    }

    // Create the zip package using the deep-copied data and fresh research content
    const zipBlob = await createZipPackage(category, icebergDataForZip, topicType, researchContent, setProgress);

    // Trigger the download
    triggerDownload(zipBlob, `${sanitizeFilename(category)}_iceberg_website.zip`);

  } catch (error) {
    console.error('Error downloading research package:', error);
    alert('Error creating download package: ' + error.message);
    setProgress(0);
  } finally {
    toggleButtonState(downloadBtn, false, 'Download All');
    // Ensure progress bar completes visually even if reset quickly
    if (!downloadBtn.classList.contains('generating')) { // Check if it's not immediately starting another generation
      setProgress(100); 
      setTimeout(resetProgress, 1500); // Give a bit more time for user to see completion
    }
  }
}