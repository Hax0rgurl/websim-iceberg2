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

  // Check if JSZip is loaded
  if (typeof JSZip === 'undefined') {
    alert('Error: JSZip library is not loaded. Cannot create download package.');
    console.error("JSZip is required for downloading.");
    return;
  }

  const downloadBtn = document.getElementById('downloadBtn');
  const researchTextEl = document.getElementById('researchText');
  
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress();

  try {
    // Get research content
    let researchContent = researchTextEl.textContent || 'Error generating research text.';
    if (!researchTextEl || !researchTextEl.textContent) {
      // Dynamically import generateResearchText using a root-relative path
      import('/modules/icebergGeneration.js').then(module => {
        researchContent = module.generateResearchText(icebergData, topicType, category);
        // Note: This updated researchContent might not be used if the original researchTextEl.textContent was already set.
        // This dynamic import ensures the function is available if needed here.
      }).catch(err => console.error("Failed to dynamically import icebergGeneration for research text", err));
      // If dynamic import fails or original was empty, use placeholder.
      if (!researchContent || researchContent === 'Error generating research text.') {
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
    if (!downloadBtn.classList.contains('generating')) {
      setProgress(100);
      setTimeout(resetProgress, 2000);
    }
  }
}