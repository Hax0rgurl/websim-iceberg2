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
  scroll-behavior: smooth; /* Enable smooth scrolling */
}

body {
  margin: 0;
  padding: 0;
  background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
  background-attachment: fixed;
  font-family: 'Inter', sans-serif; /* Use Inter as primary for readability */
  color: #e0e0f8;
  text-align: center;
  min-height: 100vh;
  line-height: 1.6;
}

/* Container */
.container {
  position: relative;
  z-index: 2; /* Ensure content is above overlay if used */
  padding: 30px 15px; /* Adjusted padding */
  max-width: 1100px; /* Slightly wider max-width */
  margin: 20px auto; /* Added top/bottom margin */
  background: rgba(20, 15, 35, 0.6); /* Subtle background for container */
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
  font-family: 'Cinzel', serif; /* Cinzel for main title */
  font-size: clamp(2rem, 6vw, 3rem); /* Responsive font size */
  margin-bottom: 20px;
  text-shadow: 0 0 12px rgba(200,200,255,0.7);
  color: #e5e5ff; /* Brighter title color */
}

.navigation {
  display: flex;
  justify-content: center;
  flex-wrap: wrap; /* Allow wrapping on smaller screens */
  gap: 15px; /* Spacing between nav items */
  margin: 20px 0;
}

.navigation a {
  color: #c0c0ff; /* Adjusted link color */
  text-decoration: none;
  padding: 10px 18px; /* Slightly larger padding */
  border-radius: 25px; /* Pill shape */
  background: rgba(40,30,60,0.7); /* Darker background */
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
  font-size: 0.9rem;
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
  margin: 40px 0; /* Adjusted vertical margin */
  padding: 25px; /* Increased padding */
  background: rgba(30,20,45,0.6); /* Slightly different background */
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.1);
  box-shadow: 0 5px 15px rgba(0,0,0,0.2);
}

.section-title {
  font-family: 'Cinzel', serif;
  font-size: clamp(1.8rem, 5vw, 2.5rem); /* Responsive size */
  margin-bottom: 30px;
  text-shadow: 0 0 8px rgba(180,180,255,0.5);
  color: #d8d8ff; /* Brighter section titles */
  position: relative;
}

.section-title::after {
  content: '';
  display: block;
  width: 80px; /* Shorter underline */
  height: 3px;
  background: linear-gradient(90deg, rgba(120,80,220,0.8), rgba(200,150,255,0.3));
  margin: 12px auto 0; /* Adjusted margin */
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
  overflow: visible; /* Allow box-shadow */
  padding: 20px;
  border-radius: 8px;
  background: rgba(25,15,40,0.7); /* Darker level background */
  border: 1px solid rgba(255,255,255,0.15);
  box-shadow: 0 6px 20px rgba(0,0,0,0.3);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

/* Add subtle depth effect based on level */
.level[data-depth="1"] { background: rgba(35,25,50,0.7); }
.level[data-depth="2"] { background: rgba(30,20,45,0.75); }
.level[data-depth="3"] { background: rgba(25,15,40,0.8); }
.level[data-depth="4"] { background: rgba(20,10,35,0.85); }
.level[data-depth="5"] { background: rgba(15,5,30,0.9); }
/* Add more depth styles if levels > 5 */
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


.level:hover {
  transform: translateY(-5px) scale(1.01); /* Slight lift and scale */
  box-shadow: 0 10px 30px rgba(0,0,0,0.4);
}

.level-title {
  font-family: 'Cinzel', serif;
  font-size: clamp(1.5rem, 4vw, 1.8rem); /* Responsive title */
  margin-bottom: 20px; /* Increased space */
  text-decoration: none;
  text-shadow: 1px 1px 5px rgba(0,0,0,0.7);
  color: #e8e8ff; /* Bright level title */
  border-bottom: 1px solid rgba(255,255,255,0.2);
  padding-bottom: 10px;
}

.entries {
  list-style: none;
  padding: 0;
}

.entries li {
  background: rgba(50,40,70,0.4); /* Adjusted background */
  padding: 15px 20px; /* Adjusted padding */
  margin-bottom: 12px; /* Increased spacing */
  border-radius: 6px; /* Slightly rounder corners */
  transition: all 0.3s ease;
  cursor: pointer;
  display: block;
  font-size: 1.05rem; /* Slightly larger font */
  font-weight: 500; /* Medium weight */
  border-left: 5px solid rgba(120,80,220,0.6); /* Accent border */
  position: relative; /* For potential future pseudo-elements */
  overflow: hidden; /* Contain children */
}

.entries li:hover {
  background: rgba(70,60,90,0.6);
  transform: translateX(5px); /* Shift right on hover */
  border-left-color: rgba(180,140,255,1); /* Brighter border */
}

/* Panel Content (Hidden by default) */
.panel-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.6s ease-in-out, padding 0.6s ease-in-out, margin-top 0.6s ease-in-out; /* Smooth transition */
  background: rgba(10,5,20,0.7); /* Darker panel background */
  margin-top: 0; /* Start with no margin */
  border-radius: 0 0 5px 5px; /* Round bottom corners */
  padding: 0 20px; /* Start with no vertical padding */
  color: #e8e8ff; /* Ensure text color */
  border-top: 1px solid rgba(255, 255, 255, 0.1); /* Separator line */
}

.panel-content.active {
  max-height: 1000px; /* Allow ample height */
  padding: 20px; /* Add padding when active */
  margin-top: 15px; /* Add margin when active */
}

.panel-content h3 {
  margin-top: 0;
  color: #d8d8ff; /* Panel heading color */
  font-size: 1.3rem;
  margin-bottom: 15px;
  font-family: 'Cinzel', serif;
}

.panel-content p {
  margin-bottom: 15px;
  line-height: 1.7; /* Improved line spacing */
  font-size: 0.95rem;
}

.panel-content strong {
  color: #c0c0ff; /* Highlighted text color */
  font-weight: 700;
}

img.float-left {
  float: left;
  margin-right: 20px;
  margin-bottom: 15px; /* Increased bottom margin */
  border-radius: 6px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.4);
  max-width: 250px; /* Slightly smaller max-width */
  height: auto;
  border: 1px solid rgba(255, 255, 255, 0.1); /* Subtle border */
}

/* Research Section */
.research-section {
  background: rgba(25,15,40,0.7); /* Match level background */
}

.research-content {
  background: rgba(10,5,20,0.5); /* Darker research background */
  padding: 25px;
  border-radius: 8px;
  text-align: left;
  max-height: 70vh; /* Limit height */
  overflow-y: auto; /* Enable scrolling */
  border: 1px solid rgba(255,255,255,0.15);
}

/* Style scrollbar for research content */
.research-content::-webkit-scrollbar {
    width: 10px;
}
.research-content::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 5px;
}
.research-content::-webkit-scrollbar-thumb {
    background-color: rgba(120, 80, 220, 0.6);
    border-radius: 5px;
    border: 2px solid transparent;
    background-clip: content-box;
}
.research-content::-webkit-scrollbar-thumb:hover {
    background-color: rgba(150, 110, 255, 0.8);
}


.research-content pre {
  font-family: 'Inter', monospace; /* Monospace for code-like text */
  white-space: pre-wrap; /* Wrap long lines */
  word-wrap: break-word; /* Break long words */
  color: #e0e0f8;
  line-height: 1.8;
  font-size: 0.9rem; /* Slightly smaller font for pre */
}

/* Footer */
footer {
  margin-top: 50px; /* Adjusted margin */
  padding-top: 25px;
  border-top: 1px solid rgba(255,255,255,0.1);
  font-size: 0.85rem; /* Smaller footer text */
  color: #a0a0d0; /* Muted footer color */
}

.timestamp {
  margin-top: 8px; /* Reduced margin */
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
    font-size: clamp(1.8rem, 8vw, 2.5rem);
  }

  .section-title {
    font-size: clamp(1.5rem, 6vw, 2rem);
  }

  .level-title {
     font-size: clamp(1.3rem, 5vw, 1.6rem);
  }

  .navigation a {
      padding: 8px 14px;
      font-size: 0.85rem;
  }

  .entries li {
      font-size: 1rem;
      padding: 12px 15px;
  }

  img.float-left {
    float: none; /* Stack image on smaller screens */
    display: block;
    margin: 0 auto 15px; /* Center image */
    max-width: 80%; /* Limit width */
  }

  .panel-content {
      padding: 15px;
  }
   .panel-content.active {
      padding: 15px;
  }
}

@media (max-width: 480px) {
    .container {
        margin: 10px auto;
        padding: 15px 5px;
    }
     h1 {
        font-size: clamp(1.5rem, 10vw, 2rem);
    }
    .navigation {
        gap: 10px;
    }
    .navigation a {
        padding: 6px 10px;
        font-size: 0.8rem;
    }
    section {
        padding: 15px;
        margin: 25px 0;
    }
    .entries li {
      font-size: 0.95rem;
      padding: 10px 12px;
      border-left-width: 4px;
   }
   .research-content {
       padding: 15px;
       max-height: 60vh;
   }
   .research-content pre {
       font-size: 0.85rem;
   }
}`;
}