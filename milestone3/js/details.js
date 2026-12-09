// details.js - "Selected Book Details" section.
// Details are only requested when the user clicks a book, and are cached after the first time.

var MAX_SUBJECTS = 10;

// called when a book card is clicked (from the search results or the collection)
function selectBook(book) {
  var d = state.details;
  d.selectedId = book.id;
  d.requestId++;
  var myId = d.requestId;
  markSelected();
  goToDetails();

  // a search result without a Work ID can't be looked up
  if (!book.id) {
    $("#details").html("<div class='message error' role='alert'><p><b>Sorry, the details for this book are unavailable.</b> Open Library did not send a Work ID for it.</p></div>");
    return;
  }

  // already loaded before: show it from the cache, no new request
  if (d.cache[book.id]) {
    showDetails(book, d.cache[book.id].work, d.cache[book.id].authors);
    return;
  }

  $("#details").html("<p class='loading'>Loading details for \"" + escapeHTML(book.title) + "\"...</p>");

  loadWork(book.id, function (work) {
    if (myId != d.requestId) {
      return; // the user already picked another book
    }
    loadAuthorNames(book, work, function (authors) {
      d.cache[book.id] = { work: work, authors: authors };
      if (myId == d.requestId) {
        showDetails(book, work, authors);
      }
    });
  }, function (xhr, textStatus) {
    if (myId != d.requestId) {
      return;
    }
    var html;
    if (xhr && xhr.status == 404) {
      html = "<p><b>This book could not be found on Open Library</b> (Work ID " + escapeHTML(book.id) + ").</p>";
    } else {
      html = "<p><b>Sorry, the book details are unavailable right now.</b> " + ajaxErrorMessage(xhr, textStatus) + "</p>" +
        "<button type='button' class='btn' id='retryDetails'>Try again</button>";
    }
    $("#details").html("<div class='message error' role='alert'>" + html + "</div>");
    $("#retryDetails").on("click", function () {
      selectBook(book);
    });
  });
}

// scroll to the details section without losing the search results
function goToDetails() {
  var section = document.getElementById("detailsSection");
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("detailsHeading").focus({ preventScroll: true });
}

// get /works/WORK_ID.json. some old records are redirects to a newer Work ID
function loadWork(workId, onSuccess, onError) {
  requestWork(workId)
    .done(function (work) {
      if (!work || typeof work != "object") {
        onError(null, "parsererror");
      } else if (work.type && work.type.key == "/type/redirect" && workIdFromKey(work.location)) {
        loadWork(workIdFromKey(work.location), onSuccess, onError);
      } else {
        onSuccess(work);
      }
    })
    .fail(onError);
}

// search results and the collection already have author names.
// only when they are missing, look them up from the work's author keys (3 at most)
function loadAuthorNames(book, work, done) {
  if (book.authors.length > 0) {
    done(book.authors);
    return;
  }

  var keys = [];
  if (Array.isArray(work.authors)) {
    for (var i = 0; i < work.authors.length && keys.length < 3; i++) {
      var a = work.authors[i];
      if (a && a.author && a.author.key) {
        keys.push(a.author.key);
      }
    }
  }
  if (keys.length == 0) {
    done([]);
    return;
  }

  var names = [];
  var waiting = keys.length;
  $.each(keys, function (index, key) {
    requestAuthor(key)
      .done(function (author) {
        if (author && author.name) {
          names[index] = author.name;
        }
      })
      .always(function () {
        waiting--;
        if (waiting == 0) {
          done($.grep(names, function (n) { return !!n; }));
        }
      });
  });
}

// the description can be plain text, or an object like { "type": "/type/text", "value": "..." }
function getDescription(work) {
  var text = work.description;
  if (text && typeof text == "object") {
    text = text.value;
  }
  if (typeof text != "string") {
    return "";
  }
  // remove html tags that some descriptions contain, and extra blank lines
  text = text.replace(/<[^>]*>/g, " ").replace(/[ \t]+/g, " ").replace(/ *\r?\n */g, "\n").replace(/\n{3,}/g, "\n\n");
  return $.trim(text);
}

// first real id from a work's covers array (-1 means no cover)
function firstCover(work) {
  if (Array.isArray(work.covers)) {
    for (var i = 0; i < work.covers.length; i++) {
      if (work.covers[i] > 0) {
        return work.covers[i];
      }
    }
  }
  return null;
}

function infoRow(label, value, fallback) {
  var text = value ? escapeHTML(value) : "<span class='muted'>" + fallback + "</span>";
  return "<dt>" + label + "</dt><dd>" + text + "</dd>";
}

function showDetails(book, work, authors) {
  var title = work.title || book.title;
  var workId = workIdFromKey(work.key) || book.id;

  // covers array from the work record first, then cover_i / cover_id from the list
  var coverId = firstCover(work) || book.coverId;

  var rating = null;
  if (book.rating && book.ratingCount) {
    rating = Number(book.rating).toFixed(1) + " out of 5 (" + Number(book.ratingCount).toLocaleString() + " rating" + (book.ratingCount == 1 ? "" : "s") + ")";
  }

  var html = "<div class='details-box'>";
  html += "<div>" + coverImg(coverId, "L", title, "details-cover") + "</div>";
  html += "<div class='details-text'>";
  html += "<h3>" + escapeHTML(title) + "</h3>";
  if (work.subtitle) {
    html += "<p class='muted'>" + escapeHTML(work.subtitle) + "</p>";
  }

  html += "<dl class='info'>";
  html += infoRow("Work ID", workId, "Not available");
  html += infoRow(authors.length > 1 ? "Authors" : "Author", authors.join(", "), "Author information unavailable");
  html += infoRow("First published", book.year || work.first_publish_date, "Publication information unavailable");
  html += infoRow("Editions", book.editions, "Edition information unavailable");
  html += infoRow("Rating", rating, "No ratings available");
  html += "</dl>";

  var description = getDescription(work);
  html += "<h4>Description</h4>";
  html += description ? "<p class='description'>" + escapeHTML(description) + "</p>" :
    "<p class='muted'>No description is available for this book on Open Library.</p>";

  var subjects = Array.isArray(work.subjects) ? work.subjects : [];
  html += "<h4>Subjects</h4>";
  if (subjects.length > 0) {
    html += "<ul class='subjects'>";
    for (var i = 0; i < subjects.length && i < MAX_SUBJECTS; i++) {
      html += "<li>" + escapeHTML(subjects[i]) + "</li>";
    }
    html += "</ul>";
    if (subjects.length > MAX_SUBJECTS) {
      html += "<p class='muted'>Showing the first " + MAX_SUBJECTS + " of " + subjects.length + " subjects.</p>";
    }
  } else {
    html += "<p class='muted'>No subjects are listed for this book.</p>";
  }

  html += "<a class='ol-link' href='" + API_BASE + "/works/" + workId + "' target='_blank' rel='noopener'>View " +
    escapeHTML(title) + " on Open Library</a>";
  html += "</div></div>";

  $("#details").html(html);
}
