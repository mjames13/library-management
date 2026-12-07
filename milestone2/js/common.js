// common.js - small helpers used by all three pages of the Open Library app

var OPEN_LIBRARY = "https://openlibrary.org";
var COVERS = "https://covers.openlibrary.org/b/id/";
var NO_COVER = "../images/no-cover.svg";

// make text safe to put inside html (data from the API is never trusted)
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

// a Work ID looks like OL27482W
function isWorkId(id) {
  return /^OL\d+W$/.test(id);
}

// "/works/OL27482W" -> "OL27482W"
function idFromKey(key) {
  return String(key || "").split("/").pop();
}

// <img> for a cover. size is S, M or L. uses a placeholder when there is no cover
function coverImg(coverId, size, title, className) {
  var src = NO_COVER;
  var alt = "No cover available for " + title;
  if (coverId && coverId > 0) {
    src = COVERS + coverId + "-" + size + ".jpg";
    alt = "Cover of " + title;
  }
  return "<img src='" + src + "' alt='" + escapeHTML(alt) + "' class='" + (className || "") + "' loading='lazy'" +
    " onerror=\"this.onerror=null; this.src='" + NO_COVER + "'; this.alt='No cover available'\">";
}

// get JSON from the API with fetch(). gives up after 15 seconds
async function getJSON(url) {
  var controller = new AbortController();
  var timer = setTimeout(function () {
    controller.abort();
  }, 15000);

  try {
    var response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      var error = new Error("Open Library answered with error " + response.status + ".");
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } catch (err) {
    if (err.name == "AbortError") {
      throw new Error("Open Library took too long to answer.");
    }
    if (err instanceof TypeError) {
      throw new Error("Could not connect to Open Library. Please check your internet connection.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// get one work. some old works are "redirect" records that point to a new Work ID
async function getWork(id) {
  var work = await getJSON(OPEN_LIBRARY + "/works/" + id + ".json");
  if (work && work.type && work.type.key == "/type/redirect" && work.location) {
    work = await getJSON(OPEN_LIBRARY + work.location + ".json");
  }
  return work;
}

// look up author names from a work's author keys (only the first 3)
async function getAuthorNames(work) {
  var names = [];
  var authors = Array.isArray(work.authors) ? work.authors.slice(0, 3) : [];
  for (var i = 0; i < authors.length; i++) {
    var key = authors[i].author ? authors[i].author.key : null;
    if (!key) {
      continue;
    }
    try {
      var author = await getJSON(OPEN_LIBRARY + key + ".json");
      if (author.name) {
        names.push(author.name);
      }
    } catch (err) {
      console.log("Could not load author " + key, err);
    }
  }
  return names;
}

// the description can be plain text or an object like { "type": "/type/text", "value": "..." }
function getDescription(work) {
  var d = work.description;
  if (d && typeof d == "object") {
    d = d.value;
  }
  if (typeof d == "string") {
    // some descriptions contain html tags like <h2>, so remove them and keep only the text
    d = d.replace(/<[^>]*>/g, " ");
    d = d.replace(/[ \t]+/g, " ").replace(/ *\r?\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (d != "") {
      return d;
    }
  }
  return null;
}

// first real cover id from a work's covers array (-1 means no cover)
function firstCover(work) {
  if (Array.isArray(work.covers)) {
    for (var i = 0; i < work.covers.length; i++) {
      if (work.covers[i] > 0) {
        return work.covers[i];
      }
    }
  }
  return null;
}
