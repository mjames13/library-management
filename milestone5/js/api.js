// api.js - every call to the Open Library API goes through this file (Milestone 5).
// All requests use jQuery AJAX ($.ajax) and HTTPS links.

var API_BASE = "https://openlibrary.org";
var COVER_BASE = "https://covers.openlibrary.org/b/id/";
var PER_PAGE = 10;            // books per page view
var REQUEST_TIMEOUT = 15000;  // give up after 15 seconds

// fields we need from the search API (a smaller answer loads faster)
var SEARCH_FIELDS = "key,title,author_name,author_key,first_publish_year,cover_i,edition_count,ratings_average,ratings_count,language";

// one place to make a jQuery AJAX request for JSON.
// returns the jqXHR object, which works like a promise and can be aborted.
function getJSON(url) {
  return $.ajax({
    url: url,
    method: "GET",
    dataType: "json",
    timeout: REQUEST_TIMEOUT
  });
}

// 1. book search: /search.json
// field is "q" (title or keyword), "title" or "author" - all three are Open Library search parameters
function requestSearch(term, page, field) {
  if (field != "title" && field != "author") {
    field = "q";
  }
  var url = API_BASE + "/search.json?" + field + "=" + encodeURIComponent(term) +
    "&limit=" + PER_PAGE + "&page=" + page + "&fields=" + SEARCH_FIELDS;
  return getJSON(url);
}

// 2. selected book details: /works/WORK_ID.json
function requestWork(workId) {
  return getJSON(API_BASE + "/works/" + workId + ".json");
}

// author name lookup, only used when the selected book came without author names
function requestAuthor(authorKey) {
  return getJSON(API_BASE + authorKey + ".json");
}

// 3. predefined subject collection: /subjects/SUBJECT.json
function requestSubject(subject, limit) {
  return getJSON(API_BASE + "/subjects/" + subject + ".json?limit=" + limit);
}

// turn a failed jQuery AJAX request into a message people can understand
function ajaxErrorMessage(xhr, textStatus) {
  if (textStatus == "timeout") {
    return "Open Library took too long to answer.";
  }
  if (textStatus == "parsererror") {
    return "Open Library sent back data that could not be read.";
  }
  if (xhr && xhr.status == 404) {
    return "Open Library could not find this item.";
  }
  if (xhr && xhr.status >= 500) {
    return "Open Library is having problems right now (error " + xhr.status + ").";
  }
  if (xhr && xhr.status == 429) {
    return "Too many requests were sent to Open Library. Please wait a moment and try again.";
  }
  if (xhr && xhr.status === 0) {
    return "Could not connect to Open Library. Please check your internet connection.";
  }
  return "The request to Open Library failed.";
}
