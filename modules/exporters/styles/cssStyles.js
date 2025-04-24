/**
 * Returns the CSS styles for the downloadable iceberg website.
 * @returns {string} - Full CSS content
 */
export function getExportStyles() {
  return `/* Ultra Iceberg Maker Styles */
@import url('https://fonts.googleapis.com/css?family=Cinzel&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');

/* Base Styles */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  padding: 0;
  background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
  background-attachment: fixed;
  font-family: 'Inter', sans-serif;
  color: #e0e0f8;
  text-align: center;
  min-height: 100vh;
  line-height: 1.6;
}

.overlay {
  background: rgba(0, 0, 50, 0.6);
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

/* Container */
.container {
  position: relative;
  z-index: 2;
  padding: 30px 20px;
  max-width: 1200px;
  margin: 0 auto;
  background: rgba(20, 15, 35, 0.6);
  border-radius: 10px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.5);
}

/* Header Styles */
header {
  margin-bottom: 40px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

h1 {
  font-family: 'Cinzel', serif;
  font-size: 48px;
  margin-bottom: 20px;
  text-shadow: 0 0 12px rgba(200,200,255,0.7);
  color: #e5e5ff;
}

.navigation {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 15px;
  margin: 20px 0;
}

.navigation a {
  color: #c0c0ff;
  text-decoration: none;
  padding: 10px 18px;
  border-radius: 25px;
  background: rgba(40,30,60,0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
  font-size: 16px;
  font-weight: 500;
}

.navigation a:hover {
  background: rgba(80,60,120,0.8);
  transform: translateY(-3px);
  box-shadow: 0 6px 15px rgba(0,0,0,0.4);
  color: #fff;
}

/* Main Content Area */
main {
  margin-top: 20px;
}

/* Section Styles */
section {
  margin: 40px 0;
  padding: 25px;
  background: rgba(30,20,45,0.6);
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.1);
  box-shadow: 0 5px 15px rgba(0,0,0,0.2);
}

.section-title {
  font-family: 'Cinzel', serif;
  font-size: 32px;
  margin-bottom: 30px;
  text-shadow: 0 0 8px rgba(180,180,255,0.5);
  color: #d8d8ff;
  position: relative;
}

.section-title::after {
  content: '';
  display: block;
  width: 80px;
  height: 3px;
  background: linear-gradient(90deg, rgba(120,80,220,0.8), rgba(200,150,255,0.3));
  margin: 12px auto 0;
  border-radius: 3px;
}

/* Iceberg Chart Styles */
.iceberg-chart {
  margin: 30px auto;
  width: 100%;
  text-align: left;
}

.level {
  margin-bottom: 30px;
  overflow: visible;
  padding: 20px;
  border-radius: 8px;
  background: rgba(25,15,40,0.7);
  border: 1px solid rgba(255,255,255,0.15);
  box-shadow: 0 6px 20px rgba(0,0,0,0.3);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.level:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0,0,0,0.4);
}

/* Add subtle depth effect based on level */
.level[data-depth="1"] { background: rgba(35,25,50,0.7); }
.level[data-depth="2"] { background: rgba(30,20,45,0.75); }
.level[data-depth="3"] { background: rgba(25,15,40,0.8); }
.level[data-depth="4"] { background: rgba(20,10,35,0.85); }
.level[data-depth="5"] { background: rgba(15,5,30,0.9); }
.level[data-depth="6"] { background: rgba(10, 0, 25, 0.92); }
.level[data-depth="7"] { background: rgba(5, 0, 20, 0.95); }
.level[data-depth="8"],
.level[data-depth="9"],
.level[data-depth="10"],
.level[data-depth="11"],
.level[data-depth="12"],
.level[data-depth="13"],
.level[data-depth="14"],
.level[data-depth="15"],
.level[data-depth="16"],
.level[data-depth="17"],
.level[data-depth="18"],
.level[data-depth="19"],
.level[data-depth="20"] { background: rgba(0, 0, 10, 0.98); }

.level-title {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  margin-bottom: 20px;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
  color: #e8e8ff;
  border-bottom: 1px solid rgba(255,255,255,0.2);
  padding-bottom: 10px;
  cursor: pointer;
}

.level-title:hover {
  text-decoration: underline;
  color: #ffffff;
}

.entries {
  list-style: none;
  padding: 0;
}

.entries li {
  background: rgba(40, 20, 50, 0.3);
  padding: 10px 15px;
  margin-bottom: 8px;
  border-radius: 5px;
  transition: all 0.3s;
  cursor: pointer;
  display: block;
  font-size: 16px;
  font-weight: 500;
  border-left: 5px solid rgba(120,80,220,0.6);
}

.entries li:hover {
  background: rgba(50, 30, 60, 0.6);
  transform: translateX(5px);
  border-left-color: rgba(180,140,255,1);
}

/* Panel Content (Hidden by default) */
.panel-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.5s ease-out, padding 0.5s ease-out;
  background: rgba(10,5,20,0.7);
  margin-top: 0;
  border-radius: 5px;
  padding: 0 15px;
  color: #e8e8ff;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-content.active {
  max-height: 2000px;
  padding: 15px;
  margin-top: 10px;
}

.panel-content h3 {
  margin-top: 0;
  color: #d8d8ff;
  font-size: 20px;
  margin-bottom: 15px;
  font-family: 'Cinzel', serif;
}

.panel-content p {
  margin-bottom: 15px;
  line-height: 1.7;
  font-size: 16px;
  overflow: auto;
  color: #e0e0f8;
}

.panel-content strong {
  color: #c0c0ff;
  font-weight: 700;
}

img.float-left {
  float: left;
  margin-right: 20px;
  margin-bottom: 15px;
  border-radius: 6px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.4);
  max-width: 300px;
  width: 300px;
  height: 300px;
  object-fit: cover;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Research Section */
.research-section {
  background: rgba(25,15,40,0.7);
}

.research-content {
  background: rgba(10,5,20,0.5);
  padding: 25px;
  border-radius: 8px;
  text-align: left;
  max-height: 70vh;
  overflow-y: auto;
  border: 1px solid rgba(255,255,255,0.15);
}

.research-content pre {
  font-family: 'Inter', monospace;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #e0e0f8;
  line-height: 1.8;
  font-size: 14px;
}

/* Footer */
footer {
  margin-top: 50px;
  padding-top: 25px;
  border-top: 1px solid rgba(255,255,255,0.1);
  font-size: 14px;
  color: #a0a0d0;
}

.timestamp {
  margin-top: 8px;
  font-style: italic;
}

/* Clearfix for floated elements */
.panel-content div[style*="clear: both"] {
  clear: both;
  height: 0;
  line-height: 0;
  font-size: 0;
}

/* Responsive Styles */
@media (max-width: 768px) {
  .container {
    padding: 20px 10px;
  }

  h1 {
    font-size: 36px;
  }

  .section-title {
    font-size: 28px;
  }

  .level-title {
    font-size: 22px;
  }

  .navigation a {
    padding: 8px 14px;
    font-size: 14px;
  }

  .entries li {
    font-size: 15px;
    padding: 8px 10px;
  }

  img.float-left {
    float: none;
    display: block;
    margin: 0 auto 15px;
    max-width: 100%;
    width: 100%;
    height: auto;
  }

  .panel-content h3 {
    margin-top: 10px;
  }

  .research-content {
    max-height: 50vh;
  }
}

@media (max-width: 480px) {
  .container {
    margin: 10px;
    padding: 15px 8px;
  }
  
  h1 {
    font-size: 30px;
  }
  
  .section-title {
    font-size: 24px;
  }
  
  .level-title {
    font-size: 20px;
  }
  
  .navigation a {
    padding: 6px 10px;
    font-size: 13px;
  }
  
  section {
    padding: 15px 10px;
    margin: 25px 0;
  }
  
  .entries li {
    font-size: 14px;
    padding: 8px 10px;
    border-left-width: 4px;
  }
  
  .panel-content.active {
    padding: 10px;
  }
  
  .panel-content p {
    font-size: 14px;
  }
  
  .research-content {
    padding: 15px 10px;
    max-height: 60vh;
  }
  
  .research-content pre {
    font-size: 13px;
  }
`;
}