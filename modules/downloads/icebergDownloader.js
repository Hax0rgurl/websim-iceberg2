import { toggleButtonState, setProgress, resetProgress } from '/modules/ui.js';
import { createZipPackage } from '/modules/exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from '/modules/utils/fileUtils.js';

/**
 * Creates a zip file containing the iceberg website and research text.
 */
export async function downloadAllResearch(category, icebergData, topicType) {
  if (!category || !icebergData || icebergData.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }

  // Removed the problematic global JSZip check.
  // createZipPackage handles its own JSZip import.

  const downloadBtn = document.getElementById('downloadBtn');
  const researchTextEl = document.getElementById('researchText');
  
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress();

  try {
    // Get research content
    let researchContent = researchTextEl.textContent || 'Error generating research text.';
    if (!researchTextEl || !researchTextEl.textContent) {
      // Dynamically import generateResearchText using a root-relative path
      // Ensure the path is correct based on project structure. Assuming '/modules/icebergGeneration.js' is accessible from the root.
      try {
        const icebergGenModule = await import('/modules/icebergGeneration.js');
        researchContent = icebergGenModule.generateResearchText(icebergData, topicType, category);
      } catch (err) {
        console.error("Failed to dynamically import icebergGeneration for research text", err);
        // If dynamic import fails or original was empty, use placeholder.
         researchContent = 'Research content was not available at download time. Please ensure an iceberg is fully generated.';
      }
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
    // Ensure progress completes visually if not already at 100 due to an error path
    if (!downloadBtn.classList.contains('generating')) { // Check if button is not in loading state
        setProgress(100); // Explicitly set to 100%
        setTimeout(resetProgress, 2000); // Reset after a delay
    }
  }
}