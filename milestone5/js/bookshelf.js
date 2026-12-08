// bookshelf.js - "My Bookshelf" section, shown as a Bootstrap table.
// It uses the same localStorage list ("myBookshelf") and the same item shape as the
// My Bookshelf tab of the main project app, so books saved in one show up in the other.

var SHELF_NAME = "myBookshelf";
var shelf = []; // saved items, oldest first (same order as the main app)

function setUpBookshelf() {
  loadShelf();
  showShelf();

  // the table is made by a template, so listen on its container
  $("#shelfTable").on("click", ".shelf-details", function () {
    var item = shelf[$(this).data("index")];
    if (item) {
      selectBook(bookFromShelf(item), "bookshelf", this);
    }
  });
  $("#shelfTable").on("click", ".shelf-remove", function () {
    var item = shelf[$(this).data("index")];
    if (item) {
      removeFromShelf(item.key);
      $("#bookshelfHeading").trigger("focus"); // the button is gone, so move the focus somewhere sensible
    }
  });
}

// read the saved list. anything that doesn't look like a saved book is skipped
function loadShelf() {
  var saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(SHELF_NAME));
  } catch (e) {
    console.log("Could not read the saved bookshelf, starting empty.", e);
  }
  shelf = $.grep(Array.isArray(saved) ? saved : [], function (item) {
    return item && typeof item == "object" && workIdFromKey(item.key) != "";
  });
}

function saveShelf() {
  try {
    localStorage.setItem(SHELF_NAME, JSON.stringify(shelf));
  } catch (e) {
    console.log("Could not save the bookshelf.", e);
    showMessage($("#shelfMessage"), { type: "error", text: "Your bookshelf could not be saved in this browser." });
  }
}

function findShelfIndex(key) {
  for (var i = 0; i < shelf.length; i++) {
    if (shelf[i].key == key) {
      return i;
    }
  }
  return -1;
}

// one of our book objects -> a saved item in the main app's format
function shelfItemFromBook(book) {
  return {
    key: "/works/" + book.id,
    title: String(book.title || "Untitled"),
    author_name: book.authors.slice(0, 5).map(String),
    author_key: [],
    first_publish_year: book.year || "",
    cover_i: Number(book.coverId) || null,
    isbn: [],
    publisher: [],
    subject: [],
    edition_count: book.editions || "",
    ebook_access: "",
    ia: [],
    lending_edition_s: "",
    savedAt: new Date().toISOString()
  };
}

// a saved item -> one of our book objects (to open its details)
function bookFromShelf(item) {
  return {
    id: workIdFromKey(item.key),
    title: item.title || "Untitled",
    authors: Array.isArray(item.author_name) ? item.author_name : [],
    year: item.first_publish_year || null,
    coverId: item.cover_i || null,
    editions: item.edition_count || null,
    rating: null,
    ratingCount: null,
    languages: []
  };
}

// Save / Remove button in the details modal
function toggleShelfBook(book) {
  if (!book.id) {
    return;
  }
  var key = "/works/" + book.id;
  if (findShelfIndex(key) != -1) {
    removeFromShelf(key);
  } else {
    shelf.push(shelfItemFromBook(book));
    saveShelf();
    showShelf();
    updateSaveButton();
    showMessage($("#shelfMessage"), { type: "success", text: "\"" + book.title + "\" was saved to your bookshelf." });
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
  updateSaveButton();
  showMessage($("#shelfMessage"), { type: "success", text: "\"" + title + "\" was removed from your bookshelf." });
}

// the Save button in the details modal says what clicking it will do
function updateSaveButton() {
  var book = state.details.book;
  var saved = !!book && findShelfIndex("/works/" + book.id) != -1;
  $("#saveBookBtn")
    .text(saved ? "Remove from My Bookshelf" : "Save to My Bookshelf")
    .toggleClass("btn-warning", !saved)
    .toggleClass("btn-outline-danger", saved)
    .prop("disabled", !book || !book.id); // a book without a Work ID can't be saved
}

// render the table with the bookshelf template (newest first)
function showShelf() {
  var rows = [];
  for (var i = shelf.length - 1; i >= 0; i--) {
    var book = bookFromShelf(shelf[i]);
    var saved = new Date(shelf[i].savedAt);
    rows.push({
      index: i,
      title: book.title,
      authorText: book.authors.join(", "),
      year: book.year,
      savedText: isNaN(saved) ? "Not available" : saved.toLocaleDateString(),
      coverUrl: coverUrl(book.coverId, "S"),
      coverClass: COVER_CLASSES.shelf
    });
  }
  renderInto($("#shelfTable"), "bookshelf", { hasBooks: rows.length > 0, books: rows, count: rows.length, many: rows.length != 1 });
  $("#shelfCount").text(shelf.length);
}
