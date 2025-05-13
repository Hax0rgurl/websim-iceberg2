// This file is now a facade that re-exports functionality from more specific modules
import { downloadAllResearch } from './downloads/icebergDownloader.js';
import { sanitizeFilename, triggerDownload } from './utils/fileUtils.js';

// Re-export the functions that other modules depend on
export {
  downloadAllResearch,
  sanitizeFilename,
  triggerDownload
};

// removed function downloadAllResearch() {}
// removed function sanitizeFilename() {}
// removed function triggerDownload() {}

