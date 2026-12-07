// bookshelf.js - My Bookshelf page: a fixed collection of 5 books
// only the Work IDs are saved here, everything else comes live from the Open Library API

var MY_BOOKS = [
  "OL27482W",     // The Hobbit
  "OL45804W",     // Fantastic Mr Fox
  "OL66554W",     // Pride and Prejudice
  "OL17308344W",  // Web Scraping with Python
  "OL21572859W"   // Modern Web Development
];

var shelfList = document.getElementById("shelf");
var shelfMessage = document.getElementById("shelfMessage");

// get one book and its first author. never throws, so one bad book can't stop the others
async function loadBook(id) {
  try {
    var work = await getWork(id);
    var authors = await getAuthorNames(work);
    return { id: id, ok: true, work: work, author: authors[0] || null };
  } catch (err) {
    console.log("Could not load " + id, err);
    return { id: id, ok: false };
  }
}

function shelfCard(book) {
  var link = "book-details.html?id=" + book.id;
  var html = "<li class='shelf-book'>";

  if (!book.ok) {
    html += coverImg(null, "M", "this book");
    html += "<h2>Book information unavailable</h2>";
    html += "<p class='muted'>Work ID " + book.id + " could not be loaded right now.</p>";
    html += "<p><a href='" + link + "'>Try the details page</a></p>";
    return html + "</li>";
  }

  var title = book.work.title || "Untitled";
  html += coverImg(firstCover(book.work), "M", title);
  html += "<h2><a href='" + link + "'>" + escapeHTML(title) + "</a></h2>";
  html += "<p>" + (book.author ? "by " + escapeHTML(book.author) : "<span class='muted'>Author not available</span>") + "</p>";
  html += "<p class='muted'>" + (book.work.first_publish_date ? "First published " + escapeHTML(book.work.first_publish_date) : "Work ID " + book.id) + "</p>";
  return html + "</li>";
}

async function loadShelf() {
  shelfMessage.className = "message info";
  shelfMessage.innerHTML = "<p class='loading'>Loading my books from Open Library...</p>";

  // load all books at the same time, then show them in the same order as MY_BOOKS
  var requests = [];
  for (var i = 0; i < MY_BOOKS.length; i++) {
    requests.push(loadBook(MY_BOOKS[i]));
  }
  var books = await Promise.all(requests);

  var html = "";
  var failed = 0;
  for (var j = 0; j < books.length; j++) {
    html += shelfCard(books[j]);
    if (!books[j].ok) {
      failed++;
    }
  }
  shelfList.innerHTML = html;

  if (failed == books.length) {
    shelfMessage.className = "message error";
    shelfMessage.innerHTML = "<p><b>Sorry, Open Library could not be reached.</b> Please check your connection.</p>" +
      "<button type='button' class='btn btn-small' id='retryBtn'>Try again</button>";
    document.getElementById("retryBtn").onclick = loadShelf;
  } else if (failed > 0) {
    shelfMessage.className = "message error";
    shelfMessage.innerHTML = "<p>" + failed + " of " + books.length + " books could not be loaded right now. The others are shown below.</p>";
  } else {
    shelfMessage.innerHTML = "";
  }
}

loadShelf();
