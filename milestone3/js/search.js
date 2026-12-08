// search.js - book search and pagination (10 books per page view, 50 results at most)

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
      showMessage($("#searchMessage"), "error", "<p>" + problem + "</p>");
      $("#searchText").focus();
      return;
    }

    state.search.term = term;
    loadSearchPage(1); // a new search always starts on page 1
  });

  // page buttons are made by JavaScript, so listen on their container
  $("#pageButtons").on("click", "button[data-page]", function () {
    var page = Number($(this).data("page"));
    if (!state.search.loading && page != state.search.page) {
      state.search.focusPager = true; // put keyboard focus back on the page buttons afterwards
      loadSearchPage(page);
      document.getElementById("resultsSection").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

// returns an error message, or "" when the search term is OK
function checkSearchTerm(term) {
  if (term == "") {
    return "<b>Please enter a search term.</b> Type a book title or keyword, for example <i>modern web</i>.";
  }
  // \p{L} = any letter (also non-English ones like é or 日), \p{N} = any number
  if (!/[\p{L}\p{N}]/u.test(term)) {
    return "<b>That search can't be used.</b> Please include at least one letter or number.";
  }
  if (term.length > 100) {
    return "<b>That search is too long.</b> Please use 100 characters or less.";
  }
  return "";
}

// turn the Search and page buttons off while a request is running, and back on after
function setSearchLoading(isLoading) {
  state.search.loading = isLoading;
  $("#searchBtn").prop("disabled", isLoading).text(isLoading ? "Searching..." : "Search");
  // turn the page buttons back on, except Previous on the first page and Next on the last page
  $("#pageButtons button").each(function () {
    var page = Number($(this).data("page"));
    $(this).prop("disabled", isLoading || page < 1 || page > state.search.totalPages);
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
  showMessage($("#searchMessage"), "info", "<p class='loading'>Searching Open Library for \"" + escapeHTML(s.term) + "\"" +
    (page > 1 ? " (page " + page + ")" : "") + "...</p>");

  s.request = requestSearch(s.term, page)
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
      showMessage($("#searchMessage"), "error", "<p><b>Sorry, the search did not work.</b> " + ajaxErrorMessage(xhr, textStatus) + "</p>" +
        "<button type='button' class='btn' id='retrySearch'>Try again</button>");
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
    $("#pagination").prop("hidden", true);
    $("#resultsInfo").text("No results for \"" + s.term + "\".");
    showMessage($("#searchMessage"), "info", "<p><b>No books found for \"" + escapeHTML(s.term) + "\".</b> Check the spelling or try different keywords.</p>");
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

  // replace the old results (never add to them)
  var html = "";
  for (var j = 0; j < s.books.length; j++) {
    html += bookCard(s.books[j], "search", j);
  }
  $("#results").html(html);

  $("#searchMessage").empty().attr("class", "message");
  $("#resultsInfo").html("Results for <b>\"" + escapeHTML(s.term) + "\"</b> &middot; " + s.found.toLocaleString() +
    " books found on Open Library, the first " + s.accessible + " can be viewed. Click a book to see its details.");
  showPagination();

  if (s.focusPager) {
    s.focusPager = false;
    $("#pageButtons [aria-current='page']").focus();
  }
}

// page indicator, page buttons and the "Showing 1-10 of 50" line
function showPagination() {
  var s = state.search;
  var first = (s.page - 1) * PER_PAGE + 1;
  var last = first + s.books.length - 1;

  $("#pageIndicator").text("Page " + s.page + " of " + s.totalPages);
  $("#pageRange").html("Showing " + first + "&ndash;" + last + " of " + s.accessible + " accessible results.");

  var buttons = "<button type='button' class='page-btn' data-page='" + (s.page - 1) + "' aria-label='Previous page'" +
    (s.page <= 1 ? " disabled" : "") + ">&lsaquo;</button>";
  for (var p = 1; p <= s.totalPages; p++) {
    buttons += "<button type='button' class='page-btn' data-page='" + p + "' aria-label='Page " + p + "'" +
      (p == s.page ? " aria-current='page'" : "") + ">" + p + "</button>";
  }
  buttons += "<button type='button' class='page-btn' data-page='" + (s.page + 1) + "' aria-label='Next page'" +
    (s.page >= s.totalPages ? " disabled" : "") + ">&rsaquo;</button>";

  $("#pageButtons").html(buttons);
  $("#pagination").prop("hidden", false);
}
