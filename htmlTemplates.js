/**
 * Generates the complete HTML structure for the downloadable iceberg website.
 * @param {string} topic - The topic of the iceberg
 * @param {string} icebergContentHTML - The HTML content for the iceberg
 * @param {string} researchTextContent - The text research content
 * @returns {string} - Full HTML content for the website
 */
export function generateHtmlStructure(topic, icebergContentHTML, researchTextContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <base href=".">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ultra Iceberg: ${topic}</title>
  <link rel="stylesheet" href="styles.css">
  <!-- Include fonts directly or ensure they are available -->
  <link href="https://fonts.googleapis.com/css?family=Cinzel&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap" rel="stylesheet">
</head>
<body>
  <!-- Overlay can be optional depending on the desired effect -->
  <!-- <div class="overlay"></div> -->
  <div class="container">
    <header>
      <h1>Ultra Iceberg: ${topic}</h1>
      <nav class="navigation">
        <a href="#iceberg-section">View Iceberg</a>
        <a href="#research-section">View Research</a>
      </nav>
    </header>

    <main>
      <section id="iceberg-section" class="iceberg-section">
        <h2 class="section-title">Iceberg Chart</h2>
        <div id="icebergChart" class="iceberg-chart">
          ${icebergContentHTML}
        </div>
      </section>

      <section id="research-section" class="research-section">
        <h2 class="section-title">Complete Research Text</h2>
        <div class="research-content">
          <pre>${researchTextContent}</pre>
        </div>
      </section>
    </main>

    <footer>
      <p>Generated with Ultra Iceberg Maker</p>
      <p class="timestamp">Created: ${new Date().toLocaleString()}</p>
    </footer>
  </div>

  <script>
    // Simple inline script for toggling panels in the downloaded HTML
    document.addEventListener('DOMContentLoaded', function() {
      const entries = document.querySelectorAll('.entries li');
      entries.forEach(entry => {
        entry.addEventListener('click', function(e) {
          // Only toggle if the click is directly on the LI, not the panel content
          if (e.target !== this) return;

          const panel = this.querySelector('.panel-content'); // Find panel inside LI
          if (!panel) return; // Should not happen with current structure

          // Check if the panel is currently active
          const isActive = panel.classList.contains('active');

          // Close all other panels in the same level first
           this.closest('.level').querySelectorAll('.panel-content.active').forEach(openPanel => {
               if (openPanel !== panel) { // Don't close the one we might be opening
                   openPanel.classList.remove('active');
                   openPanel.style.maxHeight = '0px';
               }
           });

          // Toggle the clicked panel
          if (isActive) {
              panel.classList.remove('active');
              panel.style.maxHeight = '0px'; // Animate closing
          } else {
              panel.classList.add('active');
              panel.style.maxHeight = panel.scrollHeight + 'px'; // Animate opening
          }
        });

        // Pre-close all panels on load
        const panel = entry.querySelector('.panel-content');
         if (panel) {
             panel.classList.remove('active');
             panel.style.maxHeight = '0px';
         }
      });

      // Smooth scrolling for navigation links
      document.querySelectorAll('.navigation a').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
          e.preventDefault();
          const targetId = this.getAttribute('href');
          const targetElement = document.querySelector(targetId);
          if (targetElement) {
              targetElement.scrollIntoView({ behavior: 'smooth' });
          }
        });
      });
    });
  </script>
</body>
</html>`;
}