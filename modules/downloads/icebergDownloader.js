import { toggleButtonState, setProgress, resetProgress } from '../ui.js';
import { createZipPackage } from '../exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from '../utils/fileUtils.js';

/**
 * Creates a zip file containing the iceberg website and research text.
 */
export async function downloadAllResearch(category, icebergData, topicType) {
  if (!category || !icebergData || icebergData.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }

  // JSZip is imported and handled by createZipPackage from zipExporter.js
  // No need to check for global JSZip here.

  const downloadBtn = document.getElementById('downloadBtn');
  const researchTextEl = document.getElementById('researchText');
  
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress();

  try {
    // Get research content
    let researchContent = researchTextEl.textContent || 'Error generating research text.';
    if (!researchTextEl || !researchTextEl.textContent) {
      // Dynamically import and call generateResearchText if needed.
      // This might be complex if generateResearchText has its own dependencies not readily available.
      // For now, assume it was generated or rely on fallback.
      const icebergGenerationModule = await import('../icebergGeneration.js');
      researchContent = icebergGenerationModule.generateResearchText(icebergData, topicType, category);
      if (researchTextEl) researchTextEl.textContent = researchContent; // Update if element exists
      else console.warn("researchTextEl not found, but research text generated for download.");
    }


    // Create the zip package
    const zipBlob = await createZipPackage(category, icebergData, topicType, researchContent, setProgress);

    // Trigger the download
    triggerDownload(zipBlob, `${sanitizeFilename(category)}_iceberg_website.zip`);

  } catch (error) {
    console.error('Error downloading research package:', error);
    alert('Error creating download package: ' + error.message);
    setProgress(0);
  } finally {
    toggleButtonState(downloadBtn, false, 'Download All');
    if (!downloadBtn.classList.contains('generating')) {
      // Ensure progress bar completes or resets appropriately
      // Setting to 100% then resetting might be too fast if an error occurred early.
      // If successful, it should already be at 100%.
      // If error, it's set to 0. A brief show of 100% then reset might be okay.
      setProgress(100); 
      setTimeout(resetProgress, 1500); // Slightly shorter delay
    }
  }
}