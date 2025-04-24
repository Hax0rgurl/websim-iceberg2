function generateEntryContent(fact) {
  return `<img src="${fact.imageURL}" alt="${fact.imagePrompt || fact.name}" width="300" height="300" class="float-left">
    <h3>${fact.name}</h3>
    <p><strong>Description:</strong> ${fact.description}</p>
    <p><strong>Significance:</strong> ${fact.significance}</p>
    ${fact.controversy ? `<p><strong>Controversy:</strong> ${fact.controversy}</p>` : ''}
    <div style="clear: both;"></div>`;
}

// When document is ready
$(document).ready(function() {
  // Add click handler to entries
  $('.entries li').on('click', function() {
    // Toggle all panels at once
    $('.panel-content').addClass('active');
    
    // If we're in a specific level, make sure all entries in this level are shown
    const parentLevel = $(this).closest('.level');
    if (parentLevel.length) {
      parentLevel.find('.panel-content').addClass('active');
    }
  });
  
  // Optional: Add a close all button or behavior if needed
  $(document).on('click', '.close-panels', function() {
    $('.panel-content').removeClass('active');
  });
});