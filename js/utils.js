// utils.js - small helper functions used by the other files

var NO_COVER_IMG = "images/no-cover.svg";

// turn text into safe html (so data from the API can't add its own html or scripts)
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

// show a value, or "Not available" when it is missing
function orNA(value) {
  if (value === undefined || value === null || value === "" || (Array.isArray(value) && value.length == 0)) {
    return "Not available";
  }
  return value;
}

// join the first few items of a list, like "A, B, C and 4 more"
function shortList(list, max) {
  if (!Array.isArray(list) || list.length == 0) {
    return "";
  }
  var shown = list.slice(0, max).join(", ");
  if (list.length > max) {
    shown += " and " + (list.length - max) + " more";
  }
  return shown;
}

// cover picture link from an Open Library cover id
function coverUrl(coverId, size) {
  if (!coverId || coverId < 0) {
    return NO_COVER_IMG;
  }
  return "https://covers.openlibrary.org/b/id/" + encodeURIComponent(coverId) + "-" + size + ".jpg";
}

// <img> tag for a book cover with good alt text and a backup picture
function coverImg(coverId, size, title, author) {
  var alt = "Cover of " + (title || "this book");
  if (author) {
    alt += " by " + author;
  }
  if (!coverId) {
    alt = "No cover available for " + (title || "this book");
  }
  return "<img src='" + coverUrl(coverId, size) + "' alt='" + escapeHTML(alt) + "' loading='lazy'" +
    " onerror=\"this.onerror=null; this.src='" + NO_COVER_IMG + "'; this.alt='No cover available'\">";
}

// only allow Open Library keys that look right, like /works/OL27482W or OL26320A
function isWorkKey(key) {
  return /^\/works\/OL\d+W$/.test(key);
}

function isAuthorKey(key) {
  return /^OL\d+A$/.test(key);
}

function isEditionKey(key) {
  return /^OL\d+M$/.test(key);
}

function isArchiveId(id) {
  return /^[A-Za-z0-9._-]+$/.test(id);
}

// some common language codes used by Open Library
var LANGUAGES = {
  eng: "English", spa: "Spanish", fre: "French", ger: "German", ita: "Italian",
  por: "Portuguese", rus: "Russian", jpn: "Japanese", chi: "Chinese", ara: "Arabic",
  hin: "Hindi", dut: "Dutch", pol: "Polish", tur: "Turkish", kor: "Korean", swe: "Swedish"
};

function languageName(code) {
  if (LANGUAGES[code]) {
    return LANGUAGES[code];
  }
  return code;
}

// save text as a file download (used for CSV and JSON export)
function downloadFile(text, fileName, type) {
  var blob = new Blob([text], { type: type });
  var link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(function () {
    URL.revokeObjectURL(link.href);
  }, 1000);
}
