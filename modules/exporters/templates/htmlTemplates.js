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
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ultra Iceberg: ${topic}</title>
  <link rel="stylesheet" href="styles.css">
  <link href="https://fonts.googleapis.com/css?family=Cinzel&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap" rel="stylesheet">
</head>
<body>
  <div class="overlay"></div>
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
    document.addEventListener('DOMContentLoaded', function() {
      // Handle level title clicks - toggle all panels in the level
      const levelTitles = document.querySelectorAll('.level-title');
      levelTitles.forEach(title => {
        title.addEventListener('click', function() {
          const levelDiv = this.closest('.level');
          toggleAllPanelsInLevel(levelDiv);
        });
      });

      // Handle individual list item clicks - toggle all panels in its level 
      const listItems = document.querySelectorAll('.entries li');
      listItems.forEach(item => {
        item.addEventListener('click', function() {
          const levelDiv = this.closest('.level');
          toggleAllPanelsInLevel(levelDiv);
        });
      });

      // Toggle function to handle opening/closing all panels in a level
      function toggleAllPanelsInLevel(levelDiv) {
        if (!levelDiv) return;
        
        const panels = levelDiv.querySelectorAll('.panel-content');
        const hasOpenPanels = levelDiv.querySelector('.panel-content.active');
        
        if (hasOpenPanels) {
          // Close all panels
          panels.forEach(panel => {
            panel.classList.remove('active');
            panel.style.maxHeight = '0px';
          });
        } else {
          // Open all panels
          panels.forEach(panel => {
            panel.classList.add('active');
            panel.style.maxHeight = panel.scrollHeight + 'px';
          });
        }
      }

      // Pre-collapse all panels on load
      document.querySelectorAll('.panel-content').forEach(panel => {
        panel.classList.remove('active');
        panel.style.maxHeight = '0px';
      });

      // Smooth scrolling for navigation links
      document.querySelectorAll('.navigation a').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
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