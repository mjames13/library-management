// discover.js - Discover Books tab: live Open Library search, browsing and book details

var searchState = {
  type: "q",
  text: "",
  label: "",
  page: 1,
  sort: "",
  readableOnly: false
};

var loadedDocs = [];       // books shown on the screen right now
var docsByKey = {};        // quick way to find a book by its key
var totalFound = 0;
var lastResponse = null;   // last JSON answer (for the "View JSON" button)
var requestNumber = 0;     // used to ignore old answers if a newer search started
var searchController = null;
var lastFocus = null;      // where to put focus back after closing the popup

var resultsList = document.getElementById("results");
var statusBox = document.getElementById("searchStatus");
var resultInfo = document.getElementById("resultInfo");
var loadMoreBtn = document.getElementById("loadMoreBtn");
var dialog = document.getElementById("bookDialog");
var dialogBody = document.getElementById("dialogBody");
var dialogTitle = document.getElementById("dialogTitle");

var SEARCH_NAMES = {
  q: "all fields",
  title: "title",
  author: "author",
  subject: "subject",
  publisher: "publisher",
  isbn: "ISBN"
};

/* ---------- searching ---------- */

// check the form and start a new search
function startSearch(type, text, label) {
  text = text.trim();
  var errorBox = document.getElementById("searchError");
  errorBox.innerHTML = "";

  if (text == "") {
    errorBox.innerHTML = "Please type something to search for.";
    document.getElementById("searchText").focus();
    return;
  }

  if (type == "isbn") {
    text = text.replace(/[-\s]/g, "");
    if (!/^(\d{9}[\dXx]|\d{13})$/.test(text)) {
      errorBox.innerHTML = "An ISBN has 10 or 13 digits, for example 9780547928227.";
      document.getElementById("searchText").focus();
      return;
    }
  }

  searchState.type = type;
  searchState.text = text;
  searchState.label = label || ("\"" + text + "\" in " + SEARCH_NAMES[type]);
  searchState.page = 1;
  searchState.sort = document.getElementById("sortBy").value;
  searchState.readableOnly = document.getElementById("readableOnly").checked;

  if (type != "author") {
    document.getElementById("browseInfo").hidden = true;
  }

  runSearch(false);
}

// ask Open Library for results. append = true means "load more"
async function runSearch(append) {
  requestNumber++;
  var myNumber = requestNumber;

  // cancel the old request if it is still running
  if (searchController) {
    searchController.abort();
  }
  searchController = new AbortController();

  if (append) {
    loadMoreBtn.disabled = true;
    loadMoreBtn.innerHTML = "Loading...";
  } else {
    resultsList.innerHTML = "";
    loadedDocs = [];
    loadMoreBtn.hidden = true;
    resultInfo.innerHTML = "";
    statusBox.innerHTML = "<div class='spinner' aria-hidden='true'></div><p>Searching Open Library...</p>";
  }

  try {
    var data = await searchBooks(searchState.type, searchState.text, searchState.page, searchState.sort, searchState.readableOnly, searchController.signal);

    // a newer search started while we were waiting, so skip this answer
    if (myNumber != requestNumber) {
      return;
    }

    lastResponse = data;
    totalFound = data.numFound || 0;
    var docs = Array.isArray(data.docs) ? data.docs : [];
    statusBox.innerHTML = "";
    showResults(docs, append);
    updateJsonBox();
  } catch (err) {
    if (err.name == "AbortError" || myNumber != requestNumber) {
      return;
    }
    showError(err.message, append);
  } finally {
    if (myNumber == requestNumber) {
      loadMoreBtn.disabled = false;
      loadMoreBtn.innerHTML = "Load more";
    }
  }
}

function showError(message, append) {
  statusBox.innerHTML = "<div class='error-box' role='alert'><p><b>Something went wrong.</b> " + escapeHTML(message) + "</p>" +
    "<button type='button' class='btn' id='retryBtn'>Try again</button></div>";
  document.getElementById("retryBtn").onclick = function () {
    runSearch(append);
  };
}

function loadMore() {
  searchState.page++;
  runSearch(true);
}

/* ---------- showing results ---------- */

function showResults(docs, append) {
  var html = "";
  for (var i = 0; i < docs.length; i++) {
    var doc = docs[i];
    if (!doc || !isWorkKey(doc.key)) {
      continue; // skip broken records
    }
    if (!docsByKey[doc.key]) {
      docsByKey[doc.key] = doc;
    }
    loadedDocs.push(doc);
    html += bookCard(doc);
  }

  if (append) {
    resultsList.insertAdjacentHTML("beforeend", html);
  } else {
    resultsList.innerHTML = html;
  }

  if (loadedDocs.length == 0) {
    resultInfo.innerHTML = "";
    statusBox.innerHTML = "<div class='empty-box'><p><b>No books found</b> for " + escapeHTML(searchState.label) + ".</p>" +
      "<p>Try a different spelling, fewer words, or search in \"All fields\".</p></div>";
    return;
  }

  resultInfo.innerHTML = "Showing <b>" + loadedDocs.length + "</b> of <b>" + totalFound.toLocaleString() +
    "</b> books for " + escapeHTML(searchState.label);
  loadMoreBtn.hidden = loadedDocs.length >= totalFound || docs.length == 0;
}

// html for one book in the results
function bookCard(doc) {
  var title = doc.title || "Untitled";
  var authors = Array.isArray(doc.author_name) ? doc.author_name : [];
  var authorKeys = Array.isArray(doc.author_key) ? doc.author_key : [];
  var saved = isSaved(doc.key);

  var authorHtml = "Unknown author";
  if (authors.length > 0) {
    var links = [];
    for (var i = 0; i < authors.length && i < 3; i++) {
      links.push("<button type='button' class='link-btn' data-action='author' data-value='" + escapeHTML(authors[i]) +
        "' data-key='" + escapeHTML(authorKeys[i] || "") + "' aria-label='More books by " + escapeHTML(authors[i]) + "'>" +
        escapeHTML(authors[i]) + "</button>");
    }
    authorHtml = links.join(", ");
  }

  var html = "<li class='book-card'>";
  html += "<div class='card-cover'>" + coverImg(doc.cover_i, "M", title, authors[0]) + "</div>";
  html += "<div class='card-info'>";
  html += "<h3 class='card-title'>" + escapeHTML(title) + "</h3>";
  html += "<p class='card-author'>by " + authorHtml + "</p>";
  html += "<p class='card-meta'>" + (doc.first_publish_year ? "First published " + escapeHTML(doc.first_publish_year) : "Publish year not available");
  if (doc.edition_count) {
    html += " &middot; " + escapeHTML(doc.edition_count) + " editions";
  }
  html += "</p>";
  html += ratingText(doc.ratings_average, doc.ratings_count);
  html += availabilityTag(doc.ebook_access);

  // extra details only shown in list view
  html += "<div class='list-extra'>";
  if (Array.isArray(doc.subject) && doc.subject.length > 0) {
    html += "<p><b>Subjects:</b> " + escapeHTML(shortList(doc.subject, 5)) + "</p>";
  }
  if (Array.isArray(doc.publisher) && doc.publisher.length > 0) {
    html += "<p><b>Publishers:</b> " + escapeHTML(shortList(doc.publisher, 3)) + "</p>";
  }
  html += "</div>";

  html += "<div class='card-actions'>";
  html += "<button type='button' class='small-btn' data-action='details' data-key='" + doc.key + "'>Details<span class='sr-only'> for " + escapeHTML(title) + "</span></button>";
  html += saveButton(doc.key, title, saved);
  html += "</div>";
  html += "</div></li>";
  return html;
}

function saveButton(key, title, saved) {
  return "<button type='button' class='small-btn save-btn" + (saved ? " saved" : "") + "' data-action='save' data-key='" + key +
    "' aria-pressed='" + saved + "'>" + (saved ? "Saved &#10003;" : "Save") +
    "<span class='sr-only'> " + escapeHTML(title) + " to My Bookshelf</span></button>";
}

function ratingText(average, count) {
  if (!average || !count) {
    return "<p class='card-rating muted'>No ratings yet</p>";
  }
  return "<p class='card-rating'><span aria-hidden='true'>&#9733;</span> " + Number(average).toFixed(1) +
    " out of 5 <span class='muted'>(" + Number(count).toLocaleString() + " ratings)</span></p>";
}

function availabilityTag(access) {
  if (access == "public") {
    return "<p class='tag tag-read'>Free to read online</p>";
  }
  if (access == "borrowable") {
    return "<p class='tag tag-borrow'>Can be borrowed online</p>";
  }
  if (access == "printdisabled") {
    return "<p class='tag tag-none'>Print-disabled access only</p>";
  }
  return "<p class='tag tag-none'>No e-book available</p>";
}

// after saving or removing, update the save buttons that are on the screen
function refreshSaveButtons() {
  var buttons = document.querySelectorAll("button[data-action='save']");
  for (var i = 0; i < buttons.length; i++) {
    var key = buttons[i].getAttribute("data-key");
    var saved = isSaved(key);
    var title = docsByKey[key] ? docsByKey[key].title : "book";
    // change the button in place so keyboard focus stays on it
    buttons[i].classList.toggle("saved", saved);
    buttons[i].setAttribute("aria-pressed", saved);
    buttons[i].innerHTML = (saved ? "Saved &#10003;" : "Save") + "<span class='sr-only'> " + escapeHTML(title) + " to My Bookshelf</span>";
  }
}

/* ---------- browsing by author / subject / publisher ---------- */

function browseBy(type, value, authorKey) {
  document.getElementById("searchType").value = type;
  document.getElementById("searchText").value = value;

  var label = SEARCH_NAMES[type] + " \"" + value + "\"";
  if (type == "author") {
    label = "books by " + value;
    showAuthorInfo(value, authorKey);
  }

  if (dialog.open) {
    dialog.close();
  }
  if (location.hash != "#discover" && location.hash != "") {
    location.hash = "#discover";
  }
  startSearch(type, value, label);
  document.getElementById("resultInfo").scrollIntoView({ behavior: "smooth", block: "center" });
}

// short information about an author, shown above the results
async function showAuthorInfo(name, authorKey) {
  var box = document.getElementById("browseInfo");
  box.hidden = false;
  box.innerHTML = "<h2>" + escapeHTML(name) + "</h2><p class='muted'>Loading author information...</p>";

  if (!isAuthorKey(authorKey)) {
    box.innerHTML = "<h2>" + escapeHTML(name) + "</h2>";
    return;
  }

  try {
    var author = await getAuthor(authorKey);
    var bio = author.bio;
    if (bio && typeof bio == "object") {
      bio = bio.value;
    }
    var years = "";
    if (author.birth_date || author.death_date) {
      years = (author.birth_date || "?") + " - " + (author.death_date || "");
    }
    var html = "<h2>" + escapeHTML(author.name || name) + "</h2>";
    if (years) {
      html += "<p class='muted'>" + escapeHTML(years) + "</p>";
    }
    if (bio) {
      var shortBio = String(bio);
      if (shortBio.length > 400) {
        shortBio = shortBio.substring(0, 400) + "...";
      }
      html += "<p>" + escapeHTML(shortBio) + "</p>";
    }
    html += "<p><a href='https://openlibrary.org/authors/" + authorKey + "' target='_blank' rel='noopener'>" +
      escapeHTML(author.name || name) + " on Open Library</a></p>";
    box.innerHTML = html;
  } catch (err) {
    console.log("Could not load author info:", err);
    box.innerHTML = "<h2>" + escapeHTML(name) + "</h2>";
  }
}

/* ---------- book details popup ---------- */

// doc = search result (optional), workData = work JSON we already have (optional)
async function openDetails(key, doc, workData) {
  if (!isWorkKey(key)) {
    return;
  }
  doc = doc || docsByKey[key] || shelfDoc(key) || {};
  if (!dialog.open) {
    lastFocus = document.activeElement;
  }
  dialog.setAttribute("data-key", key);

  dialogTitle.innerHTML = escapeHTML(doc.title || "Book details");
  dialogBody.innerHTML = "<div class='spinner' aria-hidden='true'></div><p class='center'>Loading book details...</p>";
  if (!dialog.open) {
    dialog.showModal();
  }

  // get the work, ratings and editions at the same time
  var results = await Promise.allSettled([
    workData ? Promise.resolve(workData) : getWork(key),
    getWorkRatings(key),
    getWorkEditions(key)
  ]);

  // the user may have closed the popup or opened another book while waiting
  if (!dialog.open || dialog.getAttribute("data-key") != key) {
    return;
  }

  var work = results[0].status == "fulfilled" ? results[0].value : null;
  var ratings = results[1].status == "fulfilled" ? results[1].value : null;
  var editions = results[2].status == "fulfilled" ? results[2].value : null;

  if (!work && !doc.title) {
    dialogBody.innerHTML = "<div class='error-box' role='alert'><p>Could not load this book from Open Library.</p>" +
      "<button type='button' class='btn' id='detailRetry'>Try again</button></div>";
    document.getElementById("detailRetry").onclick = function () {
      openDetails(key, doc, workData);
    };
    return;
  }

  work = work || {};
  var authorNames = Array.isArray(doc.author_name) ? doc.author_name : [];
  var authorKeys = Array.isArray(doc.author_key) ? doc.author_key : [];

  // the work record only has author keys, so look up the names if we don't have them
  if (authorNames.length == 0 && Array.isArray(work.authors)) {
    for (var a = 0; a < work.authors.length && a < 3; a++) {
      var aKey = work.authors[a].author ? String(work.authors[a].author.key).replace("/authors/", "") : "";
      if (isAuthorKey(aKey)) {
        try {
          var info = await getAuthor(aKey);
          authorNames.push(info.name || "Unknown author");
          authorKeys.push(aKey);
        } catch (e) {
          console.log("Skipping an author we could not load:", e);
        }
      }
    }
  }

  var title = work.title || doc.title || "Untitled";
  dialogTitle.innerHTML = escapeHTML(title);
  var coverId = doc.cover_i || (Array.isArray(work.covers) ? work.covers[0] : null);
  var fullDoc = {
    key: key,
    title: title,
    author_name: authorNames,
    author_key: authorKeys,
    first_publish_year: doc.first_publish_year,
    cover_i: coverId,
    isbn: doc.isbn,
    publisher: doc.publisher,
    subject: doc.subject || work.subjects,
    ebook_access: doc.ebook_access
  };
  docsByKey[key] = Object.assign({}, docsByKey[key] || {}, fullDoc);

  var html = "<div class='detail-top'>";
  html += "<div class='detail-cover'>" + coverImg(coverId, "L", title, authorNames[0]) + "</div>";
  html += "<div class='detail-main'>";

  // authors
  if (authorNames.length > 0) {
    var authorLinks = [];
    for (var i = 0; i < authorNames.length; i++) {
      authorLinks.push("<button type='button' class='link-btn' data-action='author' data-value='" + escapeHTML(authorNames[i]) +
        "' data-key='" + escapeHTML(authorKeys[i] || "") + "'>" + escapeHTML(authorNames[i]) + "</button>");
    }
    html += "<p class='detail-author'>by " + authorLinks.join(", ") + "</p>";
  } else {
    html += "<p class='detail-author'>Author not available</p>";
  }

  html += detailRating(ratings, doc);
  html += readLinks(doc, title);
  html += "<div class='card-actions'>" + saveButton(key, title, isSaved(key)) + "</div>";
  html += "</div></div>";

  // description
  var description = work.description;
  if (description && typeof description == "object") {
    description = description.value;
  }
  html += "<h3>Description</h3>";
  html += description ? "<p class='description'>" + escapeHTML(description) + "</p>" : "<p class='muted'>No description available.</p>";

  // publication information
  html += "<h3>Publication information</h3><dl class='info-list'>";
  html += infoRow("First published", doc.first_publish_year || work.first_publish_date);
  html += infoRow("Number of editions", doc.edition_count || (editions ? editions.size : null));
  html += infoRow("Pages (typical)", doc.number_of_pages_median);
  html += infoRow("Languages", Array.isArray(doc.language) ? shortList(doc.language.map(languageName), 6) : null);
  html += infoRow("ISBN", Array.isArray(doc.isbn) ? doc.isbn[0] : null);
  html += infoRow("Open Library ID", key.replace("/works/", ""));
  html += "</dl>";

  // subjects (click to browse)
  var subjects = Array.isArray(work.subjects) ? work.subjects : (Array.isArray(doc.subject) ? doc.subject : []);
  html += "<h3>Subjects</h3>";
  html += chipList(subjects, "subject", 15, "No subjects listed.");
  if (Array.isArray(work.subject_places) && work.subject_places.length > 0) {
    html += "<p><b>Places:</b> " + escapeHTML(shortList(work.subject_places, 8)) + "</p>";
  }
  if (Array.isArray(work.subject_times) && work.subject_times.length > 0) {
    html += "<p><b>Time periods:</b> " + escapeHTML(shortList(work.subject_times, 5)) + "</p>";
  }

  // publishers (click to browse)
  var publishers = Array.isArray(doc.publisher) ? doc.publisher : publishersFromEditions(editions);
  html += "<h3>Publishers</h3>";
  html += chipList(publishers, "publisher", 8, "No publishers listed.");

  // editions table
  html += "<h3>Editions</h3>" + editionsTable(editions);

  // raw JSON of this book
  html += "<button type='button' class='small-btn' id='detailJsonBtn' aria-expanded='false' aria-controls='detailJson'>View JSON record</button>";
  html += "<pre id='detailJson' class='json-box' hidden tabindex='0' aria-label='Raw JSON of this book'>" + escapeHTML(JSON.stringify(work, null, 2)) + "</pre>";

  dialogBody.innerHTML = html;
  document.getElementById("detailJsonBtn").onclick = function () {
    toggleJson(this, document.getElementById("detailJson"));
  };
}

function detailRating(ratings, doc) {
  if (ratings && ratings.summary && ratings.summary.count) {
    return ratingText(ratings.summary.average, ratings.summary.count);
  }
  return ratingText(doc.ratings_average, doc.ratings_count);
}

// read / borrow links, only when Open Library really has them
function readLinks(doc, title) {
  var html = "<div class='read-links'>";

  // the Open Library book page always shows the right "Read" button for free books
  if (doc.ebook_access == "public") {
    html += "<a class='btn' href='https://openlibrary.org" + doc.key + "' target='_blank' rel='noopener'>Read " + escapeHTML(title) + " free on Open Library</a>";
  } else if (doc.ebook_access == "borrowable" && isEditionKey(doc.lending_edition_s)) {
    html += "<a class='btn' href='https://openlibrary.org/books/" + doc.lending_edition_s + "' target='_blank' rel='noopener'>Borrow or preview " +
      escapeHTML(title) + " on Open Library</a><p class='hint'>Borrowing is free but needs an Open Library account.</p>";
  } else if (doc.ebook_access == "printdisabled") {
    html += "<p class='hint'>This e-book is only available to readers with print disabilities.</p>";
  } else if (doc.ebook_access) {
    html += "<p class='hint'>No e-book is available for this book.</p>";
  }

  html += "<a class='plain-link' href='https://openlibrary.org" + doc.key + "' target='_blank' rel='noopener'>View " + escapeHTML(title) + " on Open Library</a>";
  html += "</div>";
  return html;
}

function infoRow(name, value) {
  return "<dt>" + escapeHTML(name) + "</dt><dd>" + escapeHTML(orNA(value)) + "</dd>";
}

function chipList(items, type, max, emptyText) {
  if (!items || items.length == 0) {
    return "<p class='muted'>" + emptyText + "</p>";
  }
  var html = "<div class='chips'>";
  for (var i = 0; i < items.length && i < max; i++) {
    html += "<button type='button' class='chip' data-action='" + type + "' data-value='" + escapeHTML(items[i]) +
      "' aria-label='Browse books with " + type + " " + escapeHTML(items[i]) + "'>" + escapeHTML(items[i]) + "</button>";
  }
  html += "</div>";
  if (items.length > max) {
    html += "<p class='hint'>and " + (items.length - max) + " more</p>";
  }
  return html;
}

function publishersFromEditions(editions) {
  var list = [];
  if (editions && Array.isArray(editions.entries)) {
    for (var i = 0; i < editions.entries.length; i++) {
      var pubs = editions.entries[i].publishers || [];
      for (var j = 0; j < pubs.length; j++) {
        if (list.indexOf(pubs[j]) == -1) {
          list.push(pubs[j]);
        }
      }
    }
  }
  return list;
}

function editionsTable(editions) {
  if (!editions || !Array.isArray(editions.entries) || editions.entries.length == 0) {
    return "<p class='muted'>Edition information not available.</p>";
  }
  var html = "<div class='table-wrap'><table class='small-table'><caption class='sr-only'>Some editions of this book</caption>";
  html += "<thead><tr><th scope='col'>Edition title</th><th scope='col'>Published</th><th scope='col'>Publisher</th><th scope='col'>Pages</th><th scope='col'>ISBN</th></tr></thead><tbody>";
  for (var i = 0; i < editions.entries.length; i++) {
    var e = editions.entries[i];
    var isbn = (e.isbn_13 && e.isbn_13[0]) || (e.isbn_10 && e.isbn_10[0]);
    html += "<tr><td>" + escapeHTML(orNA(e.title)) + "</td><td>" + escapeHTML(orNA(e.publish_date)) + "</td><td>" +
      escapeHTML(orNA(shortList(e.publishers, 2))) + "</td><td>" + escapeHTML(orNA(e.number_of_pages)) + "</td><td>" + escapeHTML(orNA(isbn)) + "</td></tr>";
  }
  html += "</tbody></table></div>";
  if (editions.size > editions.entries.length) {
    html += "<p class='hint'>Showing " + editions.entries.length + " of " + Number(editions.size).toLocaleString() + " editions.</p>";
  }
  return html;
}

function closeDetails() {
  dialog.close();
}

/* ---------- JSON views ---------- */

function toggleJson(button, box) {
  var show = box.hidden;
  box.hidden = !show;
  button.setAttribute("aria-expanded", show);
  button.innerHTML = show ? button.innerHTML.replace("View", "Hide") : button.innerHTML.replace("Hide", "View");
}

function updateJsonBox() {
  document.getElementById("resultsJson").textContent = lastResponse ? JSON.stringify(lastResponse, null, 2) : "No data yet.";
}

// show our saved JSON files with the same layout as the live search
async function loadSampleSearch() {
  try {
    var data = await getLocalJSON("data/sample-search.json");
    requestNumber++; // stop any running search from replacing this
    lastResponse = data;
    totalFound = Array.isArray(data.docs) ? data.docs.length : 0;
    searchState.label = "the saved file sample-search.json";
    document.getElementById("browseInfo").hidden = true;
    statusBox.innerHTML = "";
    loadedDocs = [];
    showResults(data.docs || [], false);
    loadMoreBtn.hidden = true;
    updateJsonBox();
    resultInfo.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    showError("Could not read the sample JSON file. " + err.message, false);
  }
}

async function loadSampleBook() {
  try {
    var work = await getLocalJSON("data/sample-book.json");
    openDetails(work.key, { title: work.title, cover_i: work.covers ? work.covers[0] : null }, work);
  } catch (err) {
    console.log("Sample file error:", err);
    alert("Could not read the sample JSON file.");
  }
}

/* ---------- events ---------- */

document.getElementById("searchForm").addEventListener("submit", function (e) {
  e.preventDefault();
  startSearch(document.getElementById("searchType").value, document.getElementById("searchText").value);
});

document.getElementById("subjectChips").addEventListener("click", function (e) {
  var chip = e.target.closest("button[data-subject]");
  if (chip) {
    browseBy("subject", chip.textContent.trim());
  }
});

// sort and filter run the same search again
document.getElementById("sortBy").addEventListener("change", function () {
  if (searchState.text) {
    startSearch(searchState.type, searchState.text, searchState.label);
  }
});

document.getElementById("readableOnly").addEventListener("change", function () {
  if (searchState.text) {
    startSearch(searchState.type, searchState.text, searchState.label);
  }
});

loadMoreBtn.addEventListener("click", loadMore);

// grid / list layout
function setLayout(layout) {
  resultsList.className = "results " + layout;
  document.getElementById("gridBtn").setAttribute("aria-pressed", layout == "grid");
  document.getElementById("listBtn").setAttribute("aria-pressed", layout == "list");
  try {
    localStorage.setItem("resultLayout", layout);
  } catch (e) {
    console.log("Could not remember the layout:", e); // not important
  }
}

document.getElementById("gridBtn").addEventListener("click", function () {
  setLayout("grid");
});
document.getElementById("listBtn").addEventListener("click", function () {
  setLayout("list");
});

document.getElementById("jsonBtn").addEventListener("click", function () {
  toggleJson(this, document.getElementById("resultsJson"));
});

document.getElementById("sampleSearchBtn").addEventListener("click", loadSampleSearch);
document.getElementById("sampleBookBtn").addEventListener("click", loadSampleBook);

// one click handler for buttons inside results, bookshelf and the popup
function handleBookButtons(e) {
  var btn = e.target.closest("button[data-action]");
  if (!btn) {
    return;
  }
  var action = btn.getAttribute("data-action");
  var key = btn.getAttribute("data-key");
  var value = btn.getAttribute("data-value");

  if (action == "details") {
    openDetails(key);
  } else if (action == "save") {
    toggleSave(docsByKey[key] || shelfDoc(key));
  } else if (action == "remove") {
    removeFromShelf(key);
  } else if (action == "author") {
    browseBy("author", value, key);
  } else if (action == "subject") {
    browseBy("subject", value);
  } else if (action == "publisher") {
    browseBy("publisher", value);
  }
}

resultsList.addEventListener("click", handleBookButtons);
dialogBody.addEventListener("click", handleBookButtons);

document.getElementById("dialogClose").addEventListener("click", closeDetails);

// clicking the dark area outside the popup closes it
dialog.addEventListener("click", function (e) {
  if (e.target == dialog) {
    closeDetails();
  }
});

dialog.addEventListener("close", function () {
  dialog.removeAttribute("data-key");
  if (lastFocus && document.body.contains(lastFocus)) {
    lastFocus.focus();
  }
});

// start with the saved layout and some popular books
(function () {
  var layout = "grid";
  try {
    layout = localStorage.getItem("resultLayout") || "grid";
  } catch (e) {
    console.log("Using grid layout:", e);
  }
  setLayout(layout == "list" ? "list" : "grid");
  searchState.type = "subject";
  searchState.text = "classics";
  searchState.label = "popular classics";
  runSearch(false);
})();
