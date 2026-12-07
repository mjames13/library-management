// bookshelf.js - My Bookshelf tab: personal saved books, export and import
// this list is separate from the librarian inventory in library.js

var SHELF_NAME = "myBookshelf";
var shelf = [];

function loadShelf() {
  try {
    var saved = JSON.parse(localStorage.getItem(SHELF_NAME));
    shelf = Array.isArray(saved) ? saved : [];
  } catch (e) {
    console.log("Could not read the saved bookshelf, starting empty.", e);
    shelf = [];
  }
}

function saveShelf() {
  localStorage.setItem(SHELF_NAME, JSON.stringify(shelf));
  updateBadge();
}

function findShelfIndex(key) {
  for (var i = 0; i < shelf.length; i++) {
    if (shelf[i].key == key) {
      return i;
    }
  }
  return -1;
}

function isSaved(key) {
  return findShelfIndex(key) != -1;
}

// a saved book, in the same shape as a search result
function shelfDoc(key) {
  var i = findShelfIndex(key);
  return i == -1 ? null : shelf[i];
}

// keep only the information we need from a book
function makeShelfItem(doc) {
  function list(value, max) {
    return Array.isArray(value) ? value.slice(0, max).map(String) : [];
  }
  return {
    key: doc.key,
    title: String(doc.title || "Untitled"),
    author_name: list(doc.author_name, 5),
    author_key: list(doc.author_key, 5),
    first_publish_year: doc.first_publish_year || "",
    cover_i: Number(doc.cover_i) || null,
    isbn: list(doc.isbn, 1),
    publisher: list(doc.publisher, 3),
    subject: list(doc.subject, 5),
    edition_count: doc.edition_count || "",
    ebook_access: doc.ebook_access || "",
    ia: list(doc.ia, 1),
    lending_edition_s: doc.lending_edition_s || "",
    savedAt: doc.savedAt || new Date().toISOString()
  };
}

function toggleSave(doc) {
  if (!doc || !isWorkKey(doc.key)) {
    return;
  }
  if (isSaved(doc.key)) {
    removeFromShelf(doc.key);
  } else {
    shelf.push(makeShelfItem(doc));
    saveShelf();
    showShelf();
    refreshSaveButtons();
  }
}

function removeFromShelf(key) {
  var i = findShelfIndex(key);
  if (i == -1) {
    return;
  }
  var title = shelf[i].title;
  shelf.splice(i, 1);
  saveShelf();
  showShelf();
  refreshSaveButtons();
  shelfMessage("\"" + title + "\" was removed from your bookshelf.", "green");
}

function updateBadge() {
  var badge = document.getElementById("shelfBadge");
  badge.innerHTML = shelf.length;
  badge.setAttribute("aria-label", shelf.length + " saved books");
}

function shelfMessage(text, color) {
  var box = document.getElementById("shelfMessage");
  box.innerHTML = escapeHTML(text);
  box.style.color = color;
}

/* ---------- showing the bookshelf ---------- */

function showShelf() {
  var list = document.getElementById("shelfList");
  var info = document.getElementById("shelfInfo");
  var hasBooks = shelf.length > 0;

  document.getElementById("exportCsvBtn").disabled = !hasBooks;
  document.getElementById("exportJsonBtn").disabled = !hasBooks;
  document.getElementById("clearShelfBtn").disabled = !hasBooks;

  if (!hasBooks) {
    info.innerHTML = "Your bookshelf is empty.";
    list.innerHTML = "<li class='empty-box'><p>Go to <a href='#discover'>Discover Books</a> and click <b>Save</b> on any book to add it here.</p></li>";
    return;
  }

  info.innerHTML = "You have <b>" + shelf.length + "</b> saved book" + (shelf.length == 1 ? "" : "s") + ".";

  var html = "";
  // newest saved books first
  for (var i = shelf.length - 1; i >= 0; i--) {
    html += shelfCard(shelf[i]);
  }
  list.innerHTML = html;
}

function shelfCard(book) {
  var author = book.author_name.length > 0 ? book.author_name.join(", ") : "Unknown author";
  var html = "<li class='book-card'>";
  html += "<div class='card-cover'>" + coverImg(book.cover_i, "M", book.title, book.author_name[0]) + "</div>";
  html += "<div class='card-info'>";
  html += "<h3 class='card-title'>" + escapeHTML(book.title) + "</h3>";
  html += "<p class='card-author'>by " + escapeHTML(author) + "</p>";
  html += "<p class='card-meta'>" + (book.first_publish_year ? "First published " + escapeHTML(book.first_publish_year) : "Publish year not available") + "</p>";
  html += "<p class='card-meta muted'>Saved on " + escapeHTML(new Date(book.savedAt).toLocaleDateString()) + "</p>";
  html += "<div class='card-actions'>";
  html += "<button type='button' class='small-btn' data-action='details' data-key='" + book.key + "'>Details<span class='sr-only'> for " + escapeHTML(book.title) + "</span></button>";
  html += "<button type='button' class='small-btn delete-btn' data-action='remove' data-key='" + book.key + "'>Remove<span class='sr-only'> " + escapeHTML(book.title) + " from My Bookshelf</span></button>";
  html += "</div></div></li>";
  return html;
}

/* ---------- export ---------- */

function csvCell(value) {
  var text = Array.isArray(value) ? value.join("; ") : String(value === undefined || value === null ? "" : value);
  // stop spreadsheet programs from running text that starts like a formula
  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  return "\"" + text.replace(/"/g, "\"\"") + "\"";
}

function exportCSV() {
  var rows = [["Title", "Authors", "First Published", "Publishers", "ISBN", "Subjects", "Open Library Link", "Saved On"]];
  for (var i = 0; i < shelf.length; i++) {
    var b = shelf[i];
    rows.push([b.title, b.author_name, b.first_publish_year, b.publisher, b.isbn, b.subject,
      "https://openlibrary.org" + b.key, b.savedAt.substring(0, 10)]);
  }
  var text = rows.map(function (row) {
    return row.map(csvCell).join(",");
  }).join("\r\n");
  downloadFile("﻿" + text, "my-bookshelf.csv", "text/csv;charset=utf-8");
  shelfMessage("Exported " + shelf.length + " books as my-bookshelf.csv", "green");
}

function exportJSON() {
  var data = {
    exportedFrom: "My Library",
    exportedAt: new Date().toISOString(),
    count: shelf.length,
    books: shelf
  };
  downloadFile(JSON.stringify(data, null, 2), "my-bookshelf.json", "application/json");
  shelfMessage("Exported " + shelf.length + " books as my-bookshelf.json", "green");
}

/* ---------- import (reads one book or a list of books from a JSON file) ---------- */

function importJSON(file) {
  if (!file) {
    return;
  }
  if (file.size > 2000000) {
    shelfMessage("That file is too big. Please choose a JSON file under 2 MB.", "red");
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    var data;
    try {
      data = JSON.parse(reader.result);
    } catch (e) {
      console.log("Import failed:", e);
      shelfMessage("That file is not valid JSON.", "red");
      return;
    }

    // accept our export file, a list of books, a search result, or one single book
    var books = [];
    if (Array.isArray(data)) {
      books = data;
    } else if (data && Array.isArray(data.books)) {
      books = data.books;
    } else if (data && Array.isArray(data.docs)) {
      books = data.docs;
    } else if (data && typeof data == "object") {
      books = [data];
    }

    var added = 0;
    var skipped = 0;
    for (var i = 0; i < books.length; i++) {
      var b = books[i];
      if (!b || !isWorkKey(b.key) || !b.title || isSaved(b.key)) {
        skipped++;
        continue;
      }
      if (!b.cover_i && Array.isArray(b.covers)) {
        b.cover_i = b.covers[0];
      }
      shelf.push(makeShelfItem(b));
      added++;
    }
    saveShelf();
    showShelf();
    refreshSaveButtons();
    shelfMessage("Imported " + added + " book" + (added == 1 ? "" : "s") + (skipped ? ", skipped " + skipped + " (already saved or missing information)." : "."), added ? "green" : "red");
  };
  reader.readAsText(file);
}

/* ---------- events ---------- */

document.getElementById("exportCsvBtn").addEventListener("click", exportCSV);
document.getElementById("exportJsonBtn").addEventListener("click", exportJSON);

document.getElementById("importFile").addEventListener("change", function () {
  importJSON(this.files[0]);
  this.value = ""; // so the same file can be chosen again
});

document.getElementById("clearShelfBtn").addEventListener("click", function () {
  if (confirm("Remove all " + shelf.length + " books from your bookshelf?")) {
    shelf = [];
    saveShelf();
    showShelf();
    refreshSaveButtons();
    shelfMessage("Your bookshelf is now empty.", "green");
  }
});

document.getElementById("shelfList").addEventListener("click", handleBookButtons);

// if the bookshelf is changed in another browser tab, update this one too
window.addEventListener("storage", function (e) {
  if (e.key == SHELF_NAME) {
    loadShelf();
    updateBadge();
    showShelf();
    refreshSaveButtons();
  }
});

loadShelf();
updateBadge();
showShelf();
