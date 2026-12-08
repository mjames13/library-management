// app.js - application state, shared helpers and start-up

var NO_COVER = "../images/no-cover.svg";

// everything the app needs to remember is kept in this one object
var state = {
  search: {
    term: "",         // current search term
    page: 1,          // current page view
    totalPages: 0,    // 1 to 5
    accessible: 0,    // number of results the user can reach (50 at most)
    found: 0,         // total number of books Open Library found
    books: [],        // books on the current page
    loading: false,
    request: null,    // the running jQuery AJAX request
    requestId: 0,     // used to ignore old answers
    focusPager: false
  },
  details: {
    selectedId: null, // Work ID of the selected book
    requestId: 0,
    cache: {}         // book details that were already loaded, by Work ID
  },
  collection: {
    subject: "science_fiction",
    name: "Science Fiction",
    books: [],
    loading: false
  }
};

var MAX_RESULTS = 50; // only the first 50 search results can be reached (5 page views)

// make text safe to put inside html (API data is never trusted)
function escapeHTML(text) {
  if (text === undefined || text === null) {
    return "";
  }
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// "/works/OL27482W" -> "OL27482W" (or "" if it doesn't look like a Work ID)
function workIdFromKey(key) {
  var id = String(key || "").split("/").pop();
  return /^OL\d+W$/.test(id) ? id : "";
}

// <img> for a cover, or the placeholder picture when there is no cover
function coverImg(coverId, size, title, className) {
  var src = NO_COVER;
  var alt = "No cover available for " + title;
  if (coverId && coverId > 0) {
    src = COVER_BASE + coverId + "-" + size + ".jpg";
    alt = "Cover of " + title;
  }
  return "<img src='" + src + "' alt='" + escapeHTML(alt) + "'" + (className ? " class='" + className + "'" : "") +
    " loading='lazy' onerror=\"this.onerror=null; this.src='" + NO_COVER + "'; this.alt='No cover available'\">";
}

// search results and the collection come in different shapes,
// so both are changed into the same simple "book" object
function bookFromSearch(doc) {
  return {
    id: workIdFromKey(doc.key),
    title: doc.title || "Untitled",
    authors: Array.isArray(doc.author_name) ? doc.author_name : [],
    year: doc.first_publish_year || null,
    coverId: doc.cover_i || null,           // search results use cover_i
    editions: doc.edition_count || null,
    rating: doc.ratings_average || null,
    ratingCount: doc.ratings_count || null
  };
}

function bookFromSubject(work) {
  var names = [];
  if (Array.isArray(work.authors)) {
    for (var i = 0; i < work.authors.length; i++) {
      if (work.authors[i] && work.authors[i].name) {
        names.push(work.authors[i].name);
      }
    }
  }
  return {
    id: workIdFromKey(work.key),
    title: work.title || "Untitled",
    authors: names,
    year: work.first_publish_year || null,
    coverId: work.cover_id || null,         // the subjects API calls it cover_id
    editions: work.edition_count || null,
    rating: null,
    ratingCount: null
  };
}

// one book card. the same style is used for search results and the collection
function bookCard(book, listName, index) {
  var selected = book.id && book.id == state.details.selectedId;
  var author = book.authors.length ? book.authors.slice(0, 2).join(", ") : "Author unavailable";
  return "<li><button type='button' class='book-card' data-list='" + listName + "' data-index='" + index + "'" +
    " aria-pressed='" + (selected ? "true" : "false") + "'" + (book.id ? "" : " disabled") + ">" +
    coverImg(book.coverId, "M", book.title) +
    "<span class='card-title'>" + escapeHTML(book.title) + "</span>" +
    "<span class='card-author'>" + escapeHTML(author) + "</span>" +
    "<span class='sr-only'>, show details</span>" +
    "</button></li>";
}

// mark the selected book in both lists
function markSelected() {
  $(".book-card").each(function () {
    var list = $(this).data("list");
    var book = (list == "search" ? state.search.books : state.collection.books)[$(this).data("index")];
    $(this).attr("aria-pressed", book && book.id && book.id == state.details.selectedId ? "true" : "false");
  });
}

function showMessage($box, type, html) {
  $box.attr("class", "message " + type).html(html);
}

// start the app when the page is ready
$(function () {
  setUpSearch();

  // one click handler for all book cards (search results and collection)
  $("#results, #collection").on("click", ".book-card", function () {
    var list = $(this).data("list");
    var book = (list == "search" ? state.search.books : state.collection.books)[$(this).data("index")];
    if (book) {
      selectBook(book);
    }
  });

  loadCollection();
});
