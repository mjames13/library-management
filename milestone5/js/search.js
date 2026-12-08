// search.js - book search and pagination (10 books per page view, 50 results at most)

// shown next to the search term when the user searches by title or author only
var FIELD_LABELS = { title: "title search", author: "author search" };

function setUpSearch() {
  $("#searchForm").on("submit", function (e) {
    e.preventDefault(); // never reload the page

    // a search is already running, so don't start another one on top of it
    if (state.search.loading) {
      return;
    }

    var term = $.trim($("#searchText").val());
    var problem = checkSearchTerm(term);
    if (problem) {
      showMessage($("#searchMessage"), { type: "error", heading: problem.heading, text: problem.text });
      $("#searchText").trigger("focus");
      return;
    }

    state.search.term = term;
    state.search.field = $("#searchField").val();
    showTab("search"); // a new search always shows the Search Results tab...
    loadSearchPage(1); // ...and starts on page 1
  });

  // page buttons are made by the template, so listen on their container
  $("#pagination").on("click", "button[data-page]", function () {
    var page = Number($(this).data("page"));
    if (!state.search.loading && page != state.search.page) {
      state.search.focusPager = true; // put keyboard focus back on the page buttons afterwards
      loadSearchPage(page);
      document.getElementById("browseSection").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

// returns null when the search term is OK, or { heading, text } with the problem
function checkSearchTerm(term) {
  if (term == "") {
    return { heading: "Please enter a search term.", text: "Type a book title or keyword, for example: modern web." };
  }
  // \p{L} = any letter (also non-English ones like é or 日), \p{N} = any number
  if (!/[\p{L}\p{N}]/u.test(term)) {
    return { heading: "That search can't be used.", text: "Please include at least one letter or number." };
  }
  if (term.length > 100) {
    return { heading: "That search is too long.", text: "Please use 100 characters or less." };
  }
  return null;
}

// turn the Search and page buttons off while a request is running, and back on after
function setSearchLoading(isLoading) {
  state.search.loading = isLoading;
  $("#searchBtn").prop("disabled", isLoading).text(isLoading ? "Searching..." : "Search");
  // turn the page buttons back on, except Previous on the first page and Next on the last page
  $("#pagination button[data-page]").each(function () {
    var page = Number($(this).data("page"));
    var off = isLoading || page < 1 || page > state.search.totalPages;
    $(this).prop("disabled", off);
    $(this).parent(".page-item").toggleClass("disabled", off); // Bootstrap's grey "disabled" look
  });
}

// get one page of results with jQuery AJAX
function loadSearchPage(page) {
  var s = state.search;
  s.requestId++;
  var myId = s.requestId;

  if (s.request) {
    s.request.abort(); // stop an older request that is still running
  }

  setSearchLoading(true);
  showMessage($("#searchMessage"), {
    type: "info",
    loading: true,
    text: "Searching Open Library for \"" + s.term + "\"" + (FIELD_LABELS[s.field] ? " (" + FIELD_LABELS[s.field] + ")" : "") +
      (page > 1 ? ", page " + page : "") + "..."
  });

  s.request = requestSearch(s.term, page, s.field)
    .done(function (data) {
      if (myId != s.requestId) {
        return; // a newer request started, so this answer is out of date
      }
      showSearchResults(data, page);
    })
    .fail(function (xhr, textStatus) {
      if (textStatus == "abort" || myId != s.requestId) {
        return;
      }
      console.log("Search request failed:", textStatus, xhr.status);
      showMessage($("#searchMessage"), {
        type: "error",
        heading: "Sorry, the search did not work.",
        text: ajaxErrorMessage(xhr, textStatus),
        retryId: "retrySearch"
      });
      $("#retrySearch").on("click", function () {
        loadSearchPage(page);
      });
    })
    .always(function () {
      if (myId == s.requestId) {
        s.request = null;
        setSearchLoading(false);
      }
    });
}

function showSearchResults(data, page) {
  var s = state.search;
  var docs = data && Array.isArray(data.docs) ? data.docs : [];
  var found = data ? Number(data.numFound) || 0 : 0;

  // no books found
  if (found == 0 || (page == 1 && docs.length == 0)) {
    s.books = [];
    s.totalPages = 0;
    s.page = 1;
    $("#results").empty();
    $("#pagination").prop("hidden", true).empty();
    $("#resultsInfo").text("No results for \"" + s.term + "\".");
    showMessage($("#searchMessage"), {
      type: "info",
      heading: "No books found for \"" + s.term + "\".",
      text: "Check the spelling or try different keywords."
    });
    return;
  }

  s.found = found;
  s.accessible = Math.min(found, MAX_RESULTS);
  s.totalPages = Math.ceil(s.accessible / PER_PAGE);

  // only show books up to the 50th result
  var left = s.accessible - (page - 1) * PER_PAGE;
  docs = docs.slice(0, Math.max(0, Math.min(PER_PAGE, left)));

  s.page = page;
  s.books = [];
  for (var i = 0; i < docs.length; i++) {
    if (docs[i] && typeof docs[i] == "object") {
      s.books.push(bookFromSearch(docs[i]));
    }
  }

  // the template replaces the old results (never adds to them)
  renderBookList($("#results"), s.books, "search");

  clearMessage($("#searchMessage"));
  renderInto($("#resultsInfo"), "results-info", {
    term: s.term,
    fieldLabel: FIELD_LABELS[s.field] || "",
    foundText: s.found.toLocaleString(),
    accessible: s.accessible
  });
  showPagination();

  if (s.focusPager) {
    s.focusPager = false;
    $("#pagination [aria-current='page']").trigger("focus");
  }
}

// page indicator, page buttons and the "Showing 1-10 of 50" line
function showPagination() {
  var s = state.search;
  var first = (s.page - 1) * PER_PAGE + 1;

  var pages = [];
  for (var p = 1; p <= s.totalPages; p++) {
    pages.push({ number: p, current: p == s.page });
  }

  renderInto($("#pagination"), "pagination", {
    page: s.page,
    totalPages: s.totalPages,
    pages: pages,
    prevPage: s.page - 1,
    nextPage: s.page + 1,
    hasPrev: s.page > 1,
    hasNext: s.page < s.totalPages,
    first: first,
    last: first + s.books.length - 1,
    accessible: s.accessible
  });
  $("#pagination").prop("hidden", false);
  $("#pageStatus").text("Page " + s.page + " of " + s.totalPages);
}
