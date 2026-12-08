// search.js - Book Search page: live Open Library search with 10 books per page

var PER_PAGE = 10;
var MAX_RESULTS = 60; // only the first 60 results can be reached (6 pages)

var searchTerm = "";
var currentPage = 1;
var requestNumber = 0; // used to ignore an old answer if a newer search started

var form = document.getElementById("searchForm");
var input = document.getElementById("searchText");
var messageBox = document.getElementById("searchMessage");
var resultInfo = document.getElementById("resultInfo");
var resultList = document.getElementById("results");
var pagination = document.getElementById("pagination");
var pageSelect = document.getElementById("pageSelect");
var pageText = document.getElementById("pageText");
var prevBtn = document.getElementById("prevBtn");
var nextBtn = document.getElementById("nextBtn");

function showMessage(html, type) {
  messageBox.className = "message " + type;
  messageBox.innerHTML = html;
}

function clearResults() {
  resultList.innerHTML = "";
  resultInfo.innerHTML = "";
  pagination.hidden = true;
}

// keep the search term and page in the address bar, so the back button
// (for example coming back from Book Details) shows the same page again
function saveToAddressBar(addToHistory) {
  var url = "?q=" + encodeURIComponent(searchTerm) + "&page=" + currentPage;
  if (addToHistory) {
    history.pushState(null, "", url);
  } else {
    history.replaceState(null, "", url);
  }
}

// build the API link from the search term and page number
function buildSearchUrl(term, page) {
  return OPEN_LIBRARY + "/search.json?q=" + encodeURIComponent(term) +
    "&limit=" + PER_PAGE + "&page=" + page +
    "&fields=key,title,author_name,first_publish_year,cover_i,edition_count";
}

async function loadPage() {
  requestNumber++;
  var myNumber = requestNumber;

  clearResults();
  showMessage("<p class='loading'>Searching Open Library for \"" + escapeHTML(searchTerm) + "\"...</p>", "info");

  try {
    var data = await getJSON(buildSearchUrl(searchTerm, currentPage));

    if (myNumber != requestNumber) {
      return; // a newer search is running, so skip this answer
    }

    var found = Number(data.numFound) || 0;
    var docs = Array.isArray(data.docs) ? data.docs : [];

    if (found == 0) {
      showMessage("<p><b>No books found for \"" + escapeHTML(searchTerm) + "\".</b> Check the spelling or try different keywords.</p>", "info");
      return;
    }

    var accessible = Math.min(found, MAX_RESULTS);
    var totalPages = Math.ceil(accessible / PER_PAGE);

    // someone typed a page number that is too big in the address bar
    if (currentPage > totalPages) {
      currentPage = totalPages;
      saveToAddressBar(false);
      loadPage();
      return;
    }

    // never show more than 60 results in total
    var allowed = accessible - (currentPage - 1) * PER_PAGE;
    docs = docs.slice(0, Math.min(PER_PAGE, allowed));

    messageBox.innerHTML = "";
    showBooks(docs);

    var first = (currentPage - 1) * PER_PAGE + 1;
    var last = first + docs.length - 1;
    resultInfo.innerHTML = "Showing " + first + "&ndash;" + last + " of " + accessible + " accessible results for \"" +
      escapeHTML(searchTerm) + "\" <span class='muted'>(" + found.toLocaleString() + " found on Open Library)</span>";

    showPagination(totalPages);
  } catch (err) {
    if (myNumber != requestNumber) {
      return;
    }
    console.log("Search failed:", err);
    showMessage("<p><b>Sorry, the search did not work.</b> " + escapeHTML(err.message) + "</p>" +
      "<button type='button' class='btn btn-small' id='retryBtn'>Try again</button>", "error");
    document.getElementById("retryBtn").onclick = loadPage;
  }
}

// loop through the docs array and make one list item for each book
function showBooks(docs) {
  var html = "";
  var number = (currentPage - 1) * PER_PAGE;

  for (var i = 0; i < docs.length; i++) {
    var book = docs[i];
    if (!book) {
      continue;
    }
    number++;

    var title = book.title || "Untitled";
    var workId = idFromKey(book.key);
    var authors = Array.isArray(book.author_name) && book.author_name.length > 0 ? book.author_name.slice(0, 3).join(", ") : "Author not available";
    var year = book.first_publish_year ? "First published " + book.first_publish_year : "Publish year not available";

    html += "<li class='book-item'>";
    html += coverImg(book.cover_i, "M", title);
    html += "<div>";

    // the title opens the Book Details page with the Work ID
    if (isWorkId(workId)) {
      var link = "book-details.html?id=" + workId;
      if (book.cover_i > 0) {
        link += "&cover=" + book.cover_i; // backup cover from the search result
      }
      html += "<h2><span class='number'>" + number + ".</span> <a href='" + link + "'>" + escapeHTML(title) + "</a></h2>";
    } else {
      html += "<h2><span class='number'>" + number + ".</span> " + escapeHTML(title) + "</h2>";
    }

    html += "<p>by " + escapeHTML(authors) + "</p>";
    html += "<p class='muted'>" + year;
    if (book.edition_count) {
      html += " &middot; " + book.edition_count + " edition" + (book.edition_count == 1 ? "" : "s");
    }
    html += "</p>";
    html += "</div></li>";
  }

  resultList.innerHTML = html;
}

// fill the page dropdown with 1 to totalPages (6 at most)
function showPagination(totalPages) {
  var options = "";
  for (var p = 1; p <= totalPages; p++) {
    options += "<option value='" + p + "'" + (p == currentPage ? " selected" : "") + ">Page " + p + "</option>";
  }
  pageSelect.innerHTML = options;
  pageText.innerHTML = "Page " + currentPage + " of " + totalPages;
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
  pagination.hidden = false;
}

function goToPage(page) {
  currentPage = page;
  saveToAddressBar(true);
  loadPage();
  resultInfo.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- events ----------

form.addEventListener("submit", function (e) {
  e.preventDefault();
  var term = input.value.trim();

  if (term == "") {
    clearResults();
    showMessage("<p><b>Please type a book title, author or keyword</b> before you search.</p>", "error");
    input.focus();
    return;
  }

  searchTerm = term;
  currentPage = 1; // a new search always starts on page 1
  saveToAddressBar(true);
  loadPage();
});

pageSelect.addEventListener("change", function () {
  goToPage(Number(pageSelect.value));
});

prevBtn.addEventListener("click", function () {
  goToPage(currentPage - 1);
});

nextBtn.addEventListener("click", function () {
  goToPage(currentPage + 1);
});

// read the search from the address bar (first visit, refresh or back button)
function loadFromAddressBar() {
  var params = new URLSearchParams(location.search);
  var term = (params.get("q") || "").trim();
  var page = parseInt(params.get("page"), 10);

  if (term == "") {
    clearResults();
    showMessage("<p>Type a title, author or keyword above and click <b>Search</b>. For example: <i>modern web</i>.</p>", "info");
    return;
  }

  searchTerm = term;
  input.value = term;
  currentPage = (page >= 1 && page <= MAX_RESULTS / PER_PAGE) ? page : 1;
  loadPage();
}

window.addEventListener("popstate", loadFromAddressBar);
loadFromAddressBar();
