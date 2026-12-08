// app.js - application state, data preparation for the templates, tabs, layout switch and start-up

var NO_COVER = "../images/no-cover.svg";
var MAX_RESULTS = 50; // only the first 50 search results can be reached (5 page views)

// everything the app needs to remember is kept in this one object.
// switching tabs or layouts only changes "view", so the search and collection are never lost.
var state = {
  view: {
    tab: "search",    // "search" or "collection"
    layout: "grid"    // "grid" or "list"
  },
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
    from: "search",   // which list the selected book came from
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

// ---------- preparing API data ----------

// "/works/OL27482W" -> "OL27482W" (or "" if it doesn't look like a Work ID)
function workIdFromKey(key) {
  var id = String(key || "").split("/").pop();
  return /^OL\d+W$/.test(id) ? id : "";
}

// cover link for a cover id, or "" when there is no cover (the template then shows the placeholder)
function coverUrl(coverId, size) {
  return coverId && coverId > 0 ? COVER_BASE + coverId + "-" + size + ".jpg" : "";
}

// "4.1 out of 5 (20 ratings)", or "" when the book has no ratings
function ratingText(average, count) {
  if (!average || !count) {
    return "";
  }
  return Number(average).toFixed(1) + " out of 5 (" + Number(count).toLocaleString() + " rating" + (count == 1 ? "" : "s") + ")";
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
    ratingCount: doc.ratings_count || null,
    languages: Array.isArray(doc.language) ? doc.language : []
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
    ratingCount: null,
    languages: []
  };
}

// the data one book card template needs
function cardView(book, listName, index) {
  return {
    listName: listName,
    index: index,
    title: book.title,
    authorText: book.authors.slice(0, 2).join(", "),
    year: book.year,
    editions: book.editions,
    manyEditions: book.editions != 1,
    ratingText: ratingText(book.rating, book.ratingCount),
    coverUrl: coverUrl(book.coverId, "M"),
    selected: !!book.id && book.id == state.details.selectedId
  };
}

// render a list of books (search results or collection) with the current layout
function renderBookList($list, books, listName) {
  var cards = [];
  for (var i = 0; i < books.length; i++) {
    cards.push(cardView(books[i], listName, i));
  }
  $list.attr("class", "book-list " + state.view.layout);
  renderInto($list, "book-list", { books: cards, isList: state.view.layout == "list" });
}

// mark the selected book in both lists (only an attribute changes, nothing is rebuilt)
function markSelected() {
  $(".book-card").each(function () {
    var book = bookFromCard($(this));
    $(this).attr("aria-pressed", book && book.id && book.id == state.details.selectedId ? "true" : "false");
  });
}

// find the book object behind a clicked card
function bookFromCard($card) {
  var list = $card.data("list") == "collection" ? state.collection.books : state.search.books;
  return list[$card.data("index")];
}

// ---------- tabs: Search Results / Science Fiction Books ----------

function showTab(tab, moveFocus) {
  state.view.tab = tab;
  var isSearch = tab == "search";

  // only hide/show the panels, so their content (and the current page) stays as it was
  $("#searchPanel").prop("hidden", !isSearch);
  $("#collectionPanel").prop("hidden", isSearch);
  $("#tabSearch").attr({ "aria-selected": isSearch ? "true" : "false", tabindex: isSearch ? "0" : "-1" });
  $("#tabCollection").attr({ "aria-selected": isSearch ? "false" : "true", tabindex: isSearch ? "-1" : "0" });

  if (moveFocus) {
    $(isSearch ? "#tabSearch" : "#tabCollection").trigger("focus");
  }
}

function setUpTabs() {
  $("#tabSearch").on("click", function () {
    showTab("search");
  });
  $("#tabCollection").on("click", function () {
    showTab("collection");
  });
  // left/right arrow keys move between the two tabs (normal keyboard behaviour for tabs)
  $(".tabs").on("keydown", ".tab", function (e) {
    if (e.key == "ArrowLeft" || e.key == "ArrowRight" || e.key == "Home" || e.key == "End") {
      e.preventDefault();
      var goSearch = e.key == "Home" || (e.key != "End" && state.view.tab == "collection");
      showTab(goSearch ? "search" : "collection", true);
    }
  });
}

// ---------- layout: Grid View / List View ----------

function setLayout(layout) {
  if (layout == state.view.layout) {
    return;
  }
  state.view.layout = layout;
  $(".layout-btn").each(function () {
    $(this).attr("aria-pressed", $(this).data("layout") == layout ? "true" : "false");
  });

  // draw both lists again from the saved data with the new layout.
  // no new request is sent, so the search term and the current page stay the same.
  if (state.search.books.length) {
    renderBookList($("#results"), state.search.books, "search");
  } else {
    $("#results").attr("class", "book-list " + layout);
  }
  if (state.collection.books.length) {
    renderBookList($("#collection"), state.collection.books, "collection");
  } else {
    $("#collection").attr("class", "book-list " + layout);
  }
}

// ---------- start the app when the page is ready ----------
$(function () {
  if (!window.Mustache) {
    return; // the message at the bottom of index.html explains the problem
  }
  loadTemplates();
  setUpTabs();
  setUpSearch();

  $(".layout-btn").on("click", function () {
    setLayout($(this).data("layout"));
  });

  // one click handler for all book cards (search results and collection)
  $("#results, #collection").on("click", ".book-card", function () {
    var book = bookFromCard($(this));
    if (book) {
      selectBook(book, $(this).data("list"));
    }
  });

  // "Back to ..." link in the details: show the right tab and focus the selected book again
  $("#details").on("click", ".back-link", function (e) {
    e.preventDefault();
    showTab(state.details.from);
    var $list = state.details.from == "collection" ? $("#collection") : $("#results");
    var $card = $list.find(".book-card[aria-pressed='true']");
    document.getElementById("browseSection").scrollIntoView({ behavior: "smooth", block: "start" });
    // plain DOM focus() is used here because it can skip the jump (the page is already scrolling)
    var target = $card.length ? $card[0] : document.getElementById(state.details.from == "collection" ? "tabCollection" : "tabSearch");
    target.focus({ preventScroll: true });
  });

  loadCollection();
});
