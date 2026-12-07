// details.js - Book Details page: reads the Work ID from the address bar
// and gets that book from the Open Library Works API

var MAX_SUBJECTS = 10;
var detailsBox = document.getElementById("details");

function showError(html) {
  detailsBox.innerHTML = "<div class='message error' role='alert'>" + html +
    "<p><a href='index.html'>Go to Book Search</a> or <a href='bookshelf.html'>open My Bookshelf</a>.</p></div>";
}

// one row of the information list, with "Not available" when the value is missing
function infoRow(label, value) {
  var text = value ? escapeHTML(value) : "<span class='muted'>Not available</span>";
  return "<dt>" + escapeHTML(label) + "</dt><dd>" + text + "</dd>";
}

async function loadDetails() {
  var params = new URLSearchParams(location.search);
  var id = (params.get("id") || "").trim().toUpperCase();
  var coverFromSearch = parseInt(params.get("cover"), 10); // cover_i passed from the search page

  if (id == "") {
    showError("<p><b>No book was selected.</b> Please choose a book from the search results or your bookshelf.</p>");
    return;
  }
  if (!isWorkId(id)) {
    showError("<p><b>\"" + escapeHTML(params.get("id")) + "\" is not a valid Work ID.</b> Open Library Work IDs look like OL27482W.</p>");
    return;
  }

  detailsBox.innerHTML = "<p class='loading'>Loading book " + id + " from Open Library...</p>";

  var work;
  try {
    work = await getWork(id);
  } catch (err) {
    console.log("Could not load work " + id, err);
    if (err.status == 404) {
      showError("<p><b>No book was found with the Work ID " + id + ".</b> It may have been removed from Open Library.</p>");
    } else {
      detailsBox.innerHTML = "<div class='message error' role='alert'><p><b>Sorry, the book information is unavailable right now.</b> " +
        escapeHTML(err.message) + "</p><button type='button' class='btn btn-small' id='retryBtn'>Try again</button></div>";
      document.getElementById("retryBtn").onclick = loadDetails;
    }
    return;
  }

  if (!work || typeof work != "object") {
    showError("<p><b>The book information is unavailable.</b></p>");
    return;
  }

  var realId = idFromKey(work.key) || id;
  var title = work.title || "Untitled";
  document.title = title + " | Book Details";

  // cover: covers array from the work record, or cover_i from the search result
  var coverId = firstCover(work);
  if (!coverId && coverFromSearch > 0) {
    coverId = coverFromSearch;
  }

  var authors = await getAuthorNames(work);
  var description = getDescription(work);
  var subjects = Array.isArray(work.subjects) ? work.subjects : [];

  var html = "<div class='details-top'>";
  html += "<div>" + coverImg(coverId, "L", title, "details-cover") + "</div>";
  html += "<div class='details-main'>";
  html += "<h2>" + escapeHTML(title) + "</h2>";
  if (work.subtitle) {
    html += "<p class='muted'>" + escapeHTML(work.subtitle) + "</p>";
  }
  html += "<dl class='info'>";
  html += infoRow("Work ID", realId);
  html += infoRow("Author", authors.join(", "));
  html += infoRow("First published", work.first_publish_date);
  html += infoRow("Subjects listed", subjects.length ? String(subjects.length) : null);
  html += "</dl>";
  html += "<a class='btn' href='" + OPEN_LIBRARY + "/works/" + realId + "' target='_blank' rel='noopener'>View " +
    escapeHTML(title) + " on Open Library</a>";
  html += "</div></div>";

  html += "<h2>Description</h2>";
  if (description) {
    html += "<p class='description'>" + escapeHTML(description) + "</p>";
  } else {
    html += "<p class='muted'>No description is available for this book on Open Library.</p>";
  }

  html += "<h2>Subjects</h2>";
  if (subjects.length > 0) {
    html += "<ul class='subjects'>";
    for (var i = 0; i < subjects.length && i < MAX_SUBJECTS; i++) {
      html += "<li>" + escapeHTML(subjects[i]) + "</li>";
    }
    html += "</ul>";
    if (subjects.length > MAX_SUBJECTS) {
      html += "<p class='hint'>Showing the first " + MAX_SUBJECTS + " of " + subjects.length + " subjects.</p>";
    }
  } else {
    html += "<p class='muted'>No subjects are listed for this book.</p>";
  }

  if (Array.isArray(work.subject_places) && work.subject_places.length > 0) {
    html += "<p><b>Places:</b> " + escapeHTML(work.subject_places.slice(0, 5).join(", ")) + "</p>";
  }

  detailsBox.innerHTML = html;
}

// "Back to search results" goes back in history if we came from the search page
document.getElementById("backLink").addEventListener("click", function (e) {
  if (document.referrer.indexOf("/milestone2/index.html") != -1 || /\/milestone2\/(\?|$)/.test(document.referrer)) {
    e.preventDefault();
    history.back();
  }
});

loadDetails();
