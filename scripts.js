function generateEntryContent(fact) {
  return `<img src="${fact.imageURL}" alt="${fact.imagePrompt || fact.name}" width="300" height="300" class="float-left">
    <h3>${fact.name}</h3>
    <p><strong>Description:</strong> ${fact.description}</p>
    <p><strong>Significance:</strong> ${fact.significance}</p>
    ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
    <div style="clear: both;"></div>`;
}

$(document).ready(function() {
  // Initialize variables
  let icebergData = null;
  let progressInterval = null;
  
  // Progress bar functionality
  function resetProgressBar() {
    // Reset the progress indicator
    $('.progress').css('width', '0%');
    
    // Reset the timer
    $('.shrinker').removeClass('timelapse');
    setTimeout(function() {
      $('.shrinker').addClass('timelapse');
    }, 10);
  }
  
  function updateProgress(percent) {
    $('.progress').css('width', percent + '%');
  }
  
  function simulateProgress(duration, callback) {
    let progress = 0;
    resetProgressBar();
    
    // Clear any existing interval
    if (progressInterval) clearInterval(progressInterval);
    
    // Create new progress interval
    progressInterval = setInterval(function() {
      progress += 1;
      if (progress >= 100) {
        clearInterval(progressInterval);
        updateProgress(100);
        if (callback) callback();
      } else {
        updateProgress(progress);
      }
    }, duration / 100);
  }

  // Generate button click handler
  $('#generateBtn').on('click', function() {
    const topic = $('#categoryInput').val().trim();
    const levelCount = parseInt($('#levelCount').val());
    const topicType = $('#topicType').val();
    
    if (!topic) {
      alert('Please enter a topic');
      return;
    }
    
    // Disable button and show generating state
    const $btn = $(this);
    $btn.addClass('generating');
    $btn.find('span').text('Generating...');
    $btn.prop('disabled', true);
    $('#downloadBtn').prop('disabled', true);
    
    // Reset and start progress bar
    resetProgressBar();
    
    // Simulate generation process - in a real app this would be replaced with actual generation logic
    simulateProgress(30000, function() {
      // Generation complete
      $btn.removeClass('generating');
      $btn.find('span').text('Generate');
      $btn.prop('disabled', false);
      $('#downloadBtn').prop('disabled', false);
      
      // Display mock iceberg chart (replace with actual chart generation)
      displayMockIceberg(topic, levelCount, topicType);
    });
  });
  
  // Download button click handler
  $('#downloadBtn').on('click', function() {
    if (!icebergData) {
      alert('Please generate an iceberg chart first');
      return;
    }
    
    // Disable button during download
    const $btn = $(this);
    $btn.addClass('generating');
    $btn.find('span').text('Preparing Download...');
    $btn.prop('disabled', true);
    
    // Reset and start progress bar for download process
    resetProgressBar();
    
    // Simulate download preparation process
    simulateProgress(5000, function() {
      // Download preparation complete
      $btn.removeClass('generating');
      $btn.find('span').text('Download All');
      $btn.prop('disabled', false);
      
      // Trigger mock download (replace with actual download logic)
      mockDownload();
    });
  });
  
  // Mock function to display an iceberg chart
  function displayMockIceberg(topic, levelCount, topicType) {
    // Create mock data (replace with actual data generation logic)
    icebergData = {
      topic: topic,
      levels: []
    };
    
    for (let i = 1; i <= levelCount; i++) {
      let entries = [];
      let entryCount = Math.max(3, Math.floor(Math.random() * 6) + 2);
      
      for (let j = 0; j < entryCount; j++) {
        entries.push({
          name: `${topic} Theory ${i}-${j+1}`,
          description: `This is a description for ${topic} theory at depth ${i}, entry ${j+1}.`,
          significance: `This is the significance of this entry in ${topic} lore.`,
          controversy: i > 2 ? `Controversial aspects of this ${topic} theory.` : null,
          imagePrompt: `${topic} concept visualization, depth level ${i}`,
          imageURL: `https://image.pollinations.ai/prompt/${encodeURIComponent(topic)}%20concept%20${i}%20${j}?nologo=true&seed=${Math.floor(Math.random() * 1000000)}&width=300&height=300`
        });
      }
      
      icebergData.levels.push({
        depth: i,
        title: `Level ${i} - ${getDepthTitle(i, levelCount)}`,
        entries: entries
      });
    }
    
    // Render the iceberg chart
    renderIcebergChart(icebergData);
  }
  
  function getDepthTitle(depth, maxDepth) {
    const titles = [
      "Surface Level",
      "Shallow Waters",
      "Deep Dive",
      "Abyss",
      "Trenches",
      "Uncharted Territory",
      "Beyond Reality"
    ];
    
    // Normalize the depth to the available titles
    const index = Math.min(depth - 1, titles.length - 1);
    return titles[index];
  }
  
  // Render the iceberg chart with the provided data
  function renderIcebergChart(data) {
    const $chart = $('#icebergChart');
    $chart.empty();
    
    data.levels.forEach(level => {
      const $level = $(`<div class="level" data-depth="${level.depth}">
        <h2 class="level-title">${level.title}</h2>
        <ul class="entries"></ul>
      </div>`);
      
      const $entries = $level.find('.entries');
      
      level.entries.forEach((entry, index) => {
        const $entry = $(`<li tabindex="0" style="animation-delay: ${index * 0.12}s;">${entry.name}</li>`);
        const $panel = $(`<div class="panel-content">${generateEntryContent(entry)}</div>`);
        
        $entry.on('click', function() {
          $panel.toggleClass('active');
        });
        
        $entries.append($entry);
        $entries.append($panel);
      });
      
      $chart.append($level);
    });
  }
  
  // Mock download function
  function mockDownload() {
    if (!icebergData) return;
    
    // In a real app, this would create a zip file with all the content
    alert(`Download prepared for "${icebergData.topic}" with ${icebergData.levels.length} levels`);
  }
  
  // Initial function to handle existing entries (if any)
  function initializeExistingEntries() {
    // Add click handler to entries
    $('.entries li').on('click', function() {
      $(this).next('.panel-content').toggleClass('active');
    });
  }
  
  // Initialize any existing content
  initializeExistingEntries();
});