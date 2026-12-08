// app.js - application state, data preparation for the templates, navbar, tabs, layout switch and start-up

var NO_COVER = "images/no-cover.svg";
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
    field: "q",       // "q" (title or keyword), "title" or "author"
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
    book: null,       // the selected book object
    from: "search",   // which list the selected book came from
    requestId: 0,
    cache: {},        // book details that were already loaded, by Work ID
    opener: null      // the button that opened the details, gets the focus back afterwards
  },
  collection: {
    subject: "science_fiction",
    name: "Science Fiction",
    books: [],
    loading: false
  }
};

// cover image sizes (css classes) for each place a cover is shown
var COVER_CLASSES = {
  grid: "cover-grid",
  list: "cover-list rounded",
  details: "cover-details img-fluid rounded shadow",
  shelf: "cover-shelf rounded"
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

// the data one book card (Grid View) or row (List View) template needs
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
    coverClass: COVER_CLASSES[state.view.layout],
    selected: !!book.id && book.id == state.details.selectedId
  };
}

// render a list of books (search results or collection) with the current layout
function renderBookList($list, books, listName) {
  var cards = [];
  for (var i = 0; i < books.length; i++) {
    cards.push(cardView(books[i], listName, i));
  }
  renderInto($list, "book-list", { books: cards, isList: state.view.layout == "list" });
}

// mark the selected book in both lists (only a class and an attribute change, nothing is rebuilt)
function markSelected() {
  $(".book-select").each(function () {
    var book = bookFromCard($(this));
    var isSelected = !!book && !!book.id && book.id == state.details.selectedId;
    $(this).attr("aria-pressed", isSelected ? "true" : "false");
    $(this).closest(".book-card").toggleClass("selected", isSelected);
  });
}

// find the book object behind a clicked card
function bookFromCard($button) {
  var list = $button.data("list") == "collection" ? state.collection.books : state.search.books;
  return list[$button.data("index")];
}

// ---------- Bootstrap nav pills: Search Results / Science Fiction Books ----------

// show a tab with Bootstrap's Tab component. the panels are only hidden, never emptied,
// so the search results, the current page and the collection all stay as they were
function showTab(tab) {
  var button = document.getElementById(tab == "collection" ? "tabCollection" : "tabSearch");
  bootstrap.Tab.getOrCreateInstance(button).show();
  state.view.tab = tab == "collection" ? "collection" : "search";
}

// highlight the navbar link of the section the user is in
function setActiveNav(section) {
  $("#mainNav .nav-link[data-section]").each(function () {
    var isActive = $(this).data("section") == section;
    $(this).toggleClass("active", isActive);
    if (isActive) {
      $(this).attr("aria-current", "true");
    } else {
      $(this).removeAttr("aria-current");
    }
  });
}

// ---------- navbar: move between sections without reloading the page ----------

function goToSection(section) {
  var target = "searchSection";
  if (section == "collection") {
    showTab("collection");
    target = "browseSection";
  } else if (section == "bookshelf") {
    target = "bookshelfSection";
  } else {
    showTab("search");
  }
  setActiveNav(section);

  // close the collapsed menu on small screens after a link is used
  var menu = document.getElementById("mainNav");
  if (menu.classList.contains("show")) {
    bootstrap.Collapse.getOrCreateInstance(menu).hide();
  }
  document.getElementById(target).scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- layout: Grid View / List View ----------

function setLayout(layout) {
  if (layout == state.view.layout) {
    return;
  }
  state.view.layout = layout;
  $(".layout-btn").each(function () {
    var isOn = $(this).data("layout") == layout;
    $(this).toggleClass("active", isOn).attr("aria-pressed", isOn ? "true" : "false");
  });

  // draw both lists again from the saved data with the new layout.
  // no new request is sent, so the search term and the current page stay the same.
  if (state.search.books.length) {
    renderBookList($("#results"), state.search.books, "search");
  }
  if (state.collection.books.length) {
    renderBookList($("#collection"), state.collection.books, "collection");
  }
}

// ---------- start the app when the page is ready ----------
$(function () {
  if (!window.Mustache || !window.bootstrap) {
    return; // the message at the bottom of index.html explains the problem
  }
  loadTemplates();
  setUpSearch();
  setUpDetails();
  setUpBookshelf();

  // keep state.view.tab and the navbar in step when a pill is clicked or chosen with the arrow keys
  $("#tabSearch, #tabCollection").on("shown.bs.tab", function () {
    state.view.tab = this.id == "tabCollection" ? "collection" : "search";
    setActiveNav(state.view.tab);
  });

  $("[data-section]").on("click", function (e) {
    e.preventDefault();
    goToSection($(this).data("section"));
  });

  $(".layout-btn").on("click", function () {
    setLayout($(this).data("layout"));
  });

  // one click handler for all books (search results and collection, grid and list)
  $("#results, #collection").on("click", ".book-select", function () {
    var book = bookFromCard($(this));
    if (book) {
      selectBook(book, $(this).data("list"), this);
    }
  });

  loadCollection();
});
