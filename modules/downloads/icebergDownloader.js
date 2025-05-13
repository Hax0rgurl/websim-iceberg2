import { toggleButtonState, setProgress, resetProgress } from '../ui.js';
import { createZipPackage } from '../exporters/zipExporter.js';
import { sanitizeFilename, triggerDownload } from '../utils/fileUtils.js';

/**
 * Creates a zip file containing the iceberg website and research text.
 */
export async function downloadAllResearch(category, currentIcebergData, topicType) {
  if (!category || !currentIcebergData || currentIcebergData.length === 0) {
    alert('Please generate an iceberg chart first!');
    return;
  }

  if (typeof JSZip === 'undefined') {
    alert('Error: JSZip library is not loaded. Cannot create download package.');
    console.error("JSZip is required for downloading.");
    return;
  }

  const downloadBtn = document.getElementById('downloadBtn');
  const researchTextEl = document.getElementById('researchText');
  
  toggleButtonState(downloadBtn, true, 'Packaging...');
  resetProgress(); // Reset progress bar to initial state (e.g., 0% filled, 100% to shrink)

  // Create a deep copy of the iceberg data to prevent modification of the live app state
  // and to ensure the zipping process works on a consistent snapshot.
  // `createZipPackage` will mutate this copy by adding `zippedImageFilename` to facts.
  const icebergDataForZip = JSON.parse(JSON.stringify(currentIcebergData));

  try {
    let researchContent = researchTextEl.textContent || 'Error generating research text.';
    if (!researchTextEl.textContent) {
      // Dynamically import and call generateResearchText if it wasn't populated
      const { generateResearchText } = await import('../icebergGeneration.js');
      // Note: generateResearchText in the module updates a DOM element.
      // We need the string content. For simplicity, let's assume it's available or re-generate.
      // This re-generation logic might be slightly different from the main flow.
      // A cleaner approach would be for generateResearchText to return the string.
      // For now, let's use a placeholder if it's truly empty.
      let tempResearchContent = `COMPLETE RESEARCH: ${category.toUpperCase()}\nGenerated: ${new Date().toLocaleString()}\nType: ${topicType}\nLevels: ${icebergDataForZip.length}\n`;
      icebergDataForZip.forEach(level => {
        tempResearchContent += `\n=== Level ${level.depth} - ${level.title || `Level ${level.depth}`} ===\n\n`;
        if(level.facts && Array.isArray(level.facts)){
            level.facts.forEach(fact => {
                tempResearchContent += `--- ${fact.name} ---\n`;
                tempResearchContent += `Description: ${fact.description || 'N/A'}\n`;
                tempResearchContent += `Significance: ${fact.significance || 'N/A'}\n`;
                if (fact.controversy) {
                    tempResearchContent += `Controversy: ${fact.controversy}\n`;
                }
                tempResearchContent += `\n`;
            });
        }
      });
      researchContent = tempResearchContent;
      // If researchTextEl exists, update it too, though it's mainly for the zip.
      if(researchTextEl) researchTextEl.textContent = researchContent;
    }
    
    // Pass the deep copy to createZipPackage
    const zipBlob = await createZipPackage(category, icebergDataForZip, topicType, researchContent, setProgress);

    triggerDownload(zipBlob, `${sanitizeFilename(category)}_iceberg_website.zip`);
    // setProgress(100) is typically called by the final step in createZipPackage or here.
    // If createZipPackage handles it, this might be redundant.
    // Let's ensure progress is full upon successful download trigger.
    setProgress(100); 


  } catch (error) {
    console.error('Error downloading research package:', error);
    alert('Error creating download package: ' + error.message);
    setProgress(0); // Reset progress on error
  } finally {
    toggleButtonState(downloadBtn, false, 'Download All');
    // If the button is no longer in 'generating' state (i.e., process finished successfully or with caught error)
    // and progress is not 0 (meaning it wasn't reset by an error),
    // ensure it shows 100 and then resets.
    if (!downloadBtn.classList.contains('generating')) {
        if (document.getElementById('progressBar').style.width !== '100%') { // 100% width means 0% progress
             // Ensure it shows 100% briefly if not already reset by error
            setTimeout(() => setProgress(100), 100); // Show 100% briefly
            setTimeout(resetProgress, 2000); // Then reset
        } else {
            // If it was reset to 0% by an error, just ensure the timelapse animation is gone.
            resetProgress();
        }
    }
  }
}