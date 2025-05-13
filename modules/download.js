// This file is now a facade that re-exports functionality from more specific modules
import { downloadAllResearch } from '/modules/downloads/icebergDownloader.js';
import { sanitizeFilename, triggerDownload } from '/modules/utils/fileUtils.js';

// Re-export the functions that other modules depend on
export {
  downloadAllResearch,
  sanitizeFilename,
  triggerDownload
};