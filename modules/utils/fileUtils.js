/**
 * Utility functions for file operations
 */

/**
 * Sanitizes a string to be used as a filename.
 */
export function sanitizeFilename(name) {
  if (!name) return 'untitled';
  return name
    .replace(/[^a-z0-9._-]/gi, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'file';
}

/**
 * Triggers a file download in the browser.
 */
export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  // Clean up after a short delay to ensure download initiation
  setTimeout(() => {
    if (link.parentNode) { // Check if still in DOM before removing
      document.body.removeChild(link);
    }
    URL.revokeObjectURL(url);
  }, 100);
}