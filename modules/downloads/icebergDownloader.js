import { toggleButtonState, setProgress, resetProgress, showNotification } from '../ui.js';
import { createZipPackage } from '../exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from '../utils/fileUtils.js';
import { generateResearchText } from '../icebergGeneration.js';

/**
 * Creates a zip file containing the iceberg website (HTML, CSS, images) and research text.
 * Manages UI state for the download button and progress bar.
 */
export async function downloadAllResearch(category, icebergDataOriginal, topicType) {
  if (!category || !icebergDataOriginal || icebergDataOriginal.length === 0) {
    alert('Please generate an iceberg chart first before downloading!');
    return;
  }

  // JSZip is now imported directly within `createZipPackage` via ES6 import,
  // so a global check `if (!JSZip)` is no longer necessary here.
  // If JSZip fails to load/import there, an error will be thrown by `new JSZip()`
  // and caught by the try...catch block below.

  const downloadBtn = document.getElementById('downloadBtn');
  
  // --- UI Updates: Start Download Process ---
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress(); // Reset progress bar for the zipping process.
  showNotification("Starting download package creation...");

  try {
    // CRITICAL: Perform a deep copy of icebergDataOriginal.
    // This prevents modifications to the original data (e.g., adding `zippedImageFilename` by `createZipPackage`)
    // from affecting the global state or subsequent operations if the user doesn't regenerate.
    const icebergDataForZip = JSON.parse(JSON.stringify(icebergDataOriginal));

    // Generate fresh research content based on the (copied) current data.
    // This ensures the text file in the zip matches the displayed iceberg.
    const researchContent = generateResearchText(icebergDataForZip, topicType, category);
    
    if (!researchContent) {
        // This case should ideally not happen if `generateResearchText` is robust.
        console.warn("Research content generation returned empty. This might indicate an issue.");
        // Proceeding, but the text file might be sparse.
    }
    showNotification("Research text compiled for package.");

    // `createZipPackage` handles fetching images (if not already URLs), zipping, and progress updates.
    // It now also accepts `showNotification` for more verbose feedback.
    const zipBlob = await createZipPackage(
        category, 
        icebergDataForZip, 
        topicType, 
        researchContent, 
        setProgress, // Pass the progress bar update function.
        (message) => { // Pass a simple notification wrapper for verbose progress.
            console.log("Zip Progress (downloader):", message); // Log detailed steps.
            // showNotification(message); // Optionally show these as on-screen notifications.
        }
    );
    showNotification("ZIP package created successfully!");

    // Trigger the browser download for the generated zip blob.
    triggerDownload(zipBlob, `${sanitizeFilename(category || 'iceberg')}_iceberg_website.zip`);

  } catch (error) {
    console.error('Error downloading research package:', error);
    alert('Error creating download package: ' + error.message); // Inform user of the error.
    showNotification(`Error creating package: ${error.message}`);
    setProgress(0); // Reset progress on error.
  } finally {
    // --- UI Updates: End Download Process ---
    toggleButtonState(downloadBtn, false, 'Download All'); // Re-enable download button.
    // Ensure progress bar visually completes, then resets.
    if (!downloadBtn.classList.contains('generating')) { 
      setProgress(100); 
      setTimeout(resetProgress, 1500); // Delay reset for user to see completion.
    }
  }
}