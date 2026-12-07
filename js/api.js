// api.js - all the calls to the Open Library API are in this file
// docs: https://openlibrary.org/developers/api

var API_BASE = "https://openlibrary.org";
var PAGE_SIZE = 20;

// only ask for the fields we use, so the answer is smaller and faster
var SEARCH_FIELDS = [
  "key", "title", "author_name", "author_key", "first_publish_year", "edition_count",
  "cover_i", "subject", "publisher", "language", "ratings_average", "ratings_count",
  "isbn", "ebook_access", "ia", "lending_edition_s", "number_of_pages_median"
].join(",");

// answers we already got are kept here, so we don't ask Open Library twice
var apiCache = {};
var cacheOrder = [];
var CACHE_LIMIT = 60;

// get JSON from a link (AJAX with fetch). gives up after 15 seconds
async function getJSON(url, signal) {
  if (apiCache[url]) {
    return apiCache[url];
  }

  var timeoutController = new AbortController();
  var timer = setTimeout(function () {
    timeoutController.abort();
  }, 15000);

  // stop the request if either the timeout or the caller cancels it
  if (signal) {
    signal.addEventListener("abort", function () {
      timeoutController.abort();
    });
  }

  try {
    var response = await fetch(url, { signal: timeoutController.signal });
    if (!response.ok) {
      throw new Error("Open Library answered with error " + response.status);
    }
    var data = await response.json();

    apiCache[url] = data;
    cacheOrder.push(url);
    if (cacheOrder.length > CACHE_LIMIT) {
      delete apiCache[cacheOrder.shift()];
    }
    return data;
  } catch (err) {
    if (err.name == "AbortError") {
      if (signal && signal.aborted) {
        throw err; // a newer search replaced this one
      }
      throw new Error("Open Library is taking too long to answer.");
    }
    if (err instanceof TypeError) {
      throw new Error("Could not connect to Open Library. Check your internet connection.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// search books. type is q, title, author, subject, publisher or isbn
function searchBooks(type, text, page, sort, readableOnly, signal) {
  var url = API_BASE + "/search.json?" + type + "=" + encodeURIComponent(text) +
    "&page=" + page + "&limit=" + PAGE_SIZE + "&fields=" + SEARCH_FIELDS;
  if (sort) {
    url += "&sort=" + sort;
  }
  if (readableOnly) {
    url += "&has_fulltext=true";
  }
  return getJSON(url, signal);
}

// full information about one book (a "work")
function getWork(workKey) {
  return getJSON(API_BASE + workKey + ".json");
}

function getWorkRatings(workKey) {
  return getJSON(API_BASE + workKey + "/ratings.json");
}

function getWorkEditions(workKey) {
  return getJSON(API_BASE + workKey + "/editions.json?limit=5");
}

function getAuthor(authorKey) {
  return getJSON(API_BASE + "/authors/" + authorKey + ".json");
}

// load one of our own saved JSON files from the data folder
function getLocalJSON(path) {
  return getJSON(path);
}
