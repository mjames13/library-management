// library.js - add, issue, return and delete books
// the books are saved in localStorage so they don't disappear on refresh

var books = [];
var STORAGE_NAME = "libraryBooks_v2"; // changed the name so the new book list loads
var NO_COVER = "images/no-cover.svg";

// get a date as yyyy-mm-dd (today + addDays), using local time
function getDate(addDays) {
  var d = new Date();
  d.setDate(d.getDate() + addDays);
  var month = d.getMonth() + 1;
  var day = d.getDate();
  if (month < 10) {
    month = "0" + month;
  }
  if (day < 10) {
    day = "0" + day;
  }
  return d.getFullYear() + "-" + month + "-" + day;
}

// stop html tags typed by the user from running as real html
function cleanText(text) {
  text = String(text);
  text = text.replace(/&/g, "&amp;");
  text = text.replace(/</g, "&lt;");
  text = text.replace(/>/g, "&gt;");
  text = text.replace(/"/g, "&quot;");
  text = text.replace(/'/g, "&#39;");
  return text;
}

// book cover from Open Library using the ISBN number
function cover(isbn) {
  return "https://covers.openlibrary.org/b/isbn/" + isbn + "-M.jpg";
}

// makes one book object
function makeBook(title, author, genre, year, isbn) {
  return {
    title: title,
    author: author,
    genre: genre,
    year: year,
    image: cover(isbn),
    status: "Available",
    borrower: "",
    due: ""
  };
}

// sample books for the first visit
function sampleBooks() {
  var list = [
    makeBook("To Kill a Mockingbird", "Harper Lee", "Fiction", "1960", "9780061120084"),
    makeBook("1984", "George Orwell", "Fiction", "1949", "9780451524935"),
    makeBook("Animal Farm", "George Orwell", "Fiction", "1945", "9780451526342"),
    makeBook("The Great Gatsby", "F. Scott Fitzgerald", "Fiction", "1925", "9780743273565"),
    makeBook("Pride and Prejudice", "Jane Austen", "Fiction", "1813", "9780141439518"),
    makeBook("The Catcher in the Rye", "J.D. Salinger", "Fiction", "1951", "9780316769488"),
    makeBook("Of Mice and Men", "John Steinbeck", "Fiction", "1937", "9780140177398"),
    makeBook("The Alchemist", "Paulo Coelho", "Fiction", "1988", "9780062315007"),
    makeBook("The Kite Runner", "Khaled Hosseini", "Fiction", "2003", "9781594631931"),
    makeBook("Things Fall Apart", "Chinua Achebe", "Fiction", "1958", "9780385474542"),
    makeBook("Frankenstein", "Mary Shelley", "Fiction", "1818", "9780486282114"),
    makeBook("The Hunger Games", "Suzanne Collins", "Fiction", "2008", "9780439023481"),
    makeBook("The Hobbit", "J.R.R. Tolkien", "Fantasy", "1937", "9780547928227"),
    makeBook("Harry Potter and the Sorcerer's Stone", "J.K. Rowling", "Fantasy", "1997", "9780590353427"),
    makeBook("The Lion, the Witch and the Wardrobe", "C.S. Lewis", "Fantasy", "1950", "9780064404990"),
    makeBook("A Game of Thrones", "George R.R. Martin", "Fantasy", "1996", "9780553593716"),
    makeBook("Dune", "Frank Herbert", "Science Fiction", "1965", "9780441172719"),
    makeBook("Fahrenheit 451", "Ray Bradbury", "Science Fiction", "1953", "9781451673319"),
    makeBook("Ender's Game", "Orson Scott Card", "Science Fiction", "1985", "9780812550702"),
    makeBook("The Martian", "Andy Weir", "Science Fiction", "2011", "9780553418026"),
    makeBook("Sapiens", "Yuval Noah Harari", "History", "2011", "9780062316097"),
    makeBook("Guns, Germs, and Steel", "Jared Diamond", "History", "1997", "9780393317558"),
    makeBook("The Diary of a Young Girl", "Anne Frank", "Biography", "1947", "9780553296983"),
    makeBook("Steve Jobs", "Walter Isaacson", "Biography", "2011", "9781451648539"),
    makeBook("Becoming", "Michelle Obama", "Biography", "2018", "9781524763138"),
    makeBook("Long Walk to Freedom", "Nelson Mandela", "Biography", "1994", "9780316548182"),
    makeBook("Educated", "Tara Westover", "Biography", "2018", "9780399590504"),
    makeBook("A Brief History of Time", "Stephen Hawking", "Science", "1988", "9780553380163"),
    makeBook("Cosmos", "Carl Sagan", "Science", "1980", "9780345539434"),
    makeBook("The Selfish Gene", "Richard Dawkins", "Science", "1976", "9780198788607"),
    makeBook("The Immortal Life of Henrietta Lacks", "Rebecca Skloot", "Science", "2010", "9781400052189"),
    makeBook("Clean Code", "Robert C. Martin", "Technology", "2008", "9780132350884"),
    makeBook("The Pragmatic Programmer", "Andrew Hunt", "Technology", "1999", "9780201616224"),
    makeBook("Eloquent JavaScript", "Marijn Haverbeke", "Technology", "2011", "9781593279509"),
    makeBook("The Art of Deception", "Kevin Mitnick", "Technology", "2002", "9780764542800"),
    makeBook("Hacking: The Art of Exploitation", "Jon Erickson", "Technology", "2003", "9781593271442"),
    makeBook("Atomic Habits", "James Clear", "Self-Help", "2018", "9780735211292"),
    makeBook("The 7 Habits of Highly Effective People", "Stephen R. Covey", "Self-Help", "1989", "9780743269513"),
    makeBook("How to Win Friends and Influence People", "Dale Carnegie", "Self-Help", "1936", "9780671027032"),
    makeBook("Rich Dad Poor Dad", "Robert T. Kiyosaki", "Self-Help", "1997", "9781612680194"),
    makeBook("Thinking, Fast and Slow", "Daniel Kahneman", "Self-Help", "2011", "9780374533557"),
    makeBook("Deep Work", "Cal Newport", "Self-Help", "2016", "9781455586691")
  ];

  // a few books are already borrowed (two of them overdue) so the demo looks real
  lendSample(list[1], "Alex", 7);
  lendSample(list[13], "Emma", 3);
  lendSample(list[16], "Marcus", 10);
  lendSample(list[31], "Priya", -2);
  lendSample(list[36], "Sarah", -5);

  return list;
}

function lendSample(book, name, days) {
  book.status = "Borrowed";
  book.borrower = name;
  book.due = getDate(days);
}

// load books from localStorage, or use the sample books the first time
function loadBooks() {
  var saved = localStorage.getItem(STORAGE_NAME);
  if (saved != null) {
    try {
      books = JSON.parse(saved);
      return;
    } catch (e) {
      // saved data is broken, so we start again with the sample books
      console.log("Could not read saved books, resetting the list.", e);
    }
  }
  books = sampleBooks();
  saveBooks();
}

function saveBooks() {
  localStorage.setItem(STORAGE_NAME, JSON.stringify(books));
  showStats(); // keep the summary numbers up to date
}

// check if a borrowed book is past its due date
function isLate(book) {
  if (book.status == "Borrowed" && book.due < getDate(0)) {
    return true;
  }
  return false;
}

// image link has to start with http:// or https://
function isImageLink(link) {
  if (link.indexOf("http://") == 0 || link.indexOf("https://") == 0) {
    return true;
  }
  return false;
}

// show the books in the table
function showBooks() {
  var table = document.getElementById("bookTable");
  if (!table) {
    return;
  }

  var search = document.getElementById("search").value.toLowerCase();
  var genreFilter = document.getElementById("genreFilter").value;
  var rows = "";
  var count = 0;

  for (var i = 0; i < books.length; i++) {
    var b = books[i];

    // skip books that don't match the search
    if (b.title.toLowerCase().indexOf(search) == -1 && b.author.toLowerCase().indexOf(search) == -1) {
      continue;
    }
    // skip books that are not in the chosen genre
    if (genreFilter != "All" && b.genre != genreFilter) {
      continue;
    }
    count++;

    var statusText = "";
    var rowClass = "";
    var button = "";

    if (b.status == "Available") {
      statusText = "<span class='available'>Available</span>";
      button = "<button class='small-btn' onclick='issueBook(" + i + ")'>Issue</button>";
    } else {
      if (isLate(b)) {
        statusText = "<span class='late'>Overdue</span><br>" + cleanText(b.borrower) + " (due " + b.due + ")";
        rowClass = "overdue";
      } else {
        statusText = "<span class='borrowed'>Borrowed</span><br>" + cleanText(b.borrower) + " (due " + b.due + ")";
      }
      button = "<button class='small-btn' onclick='returnBook(" + i + ")'>Return</button>";
    }

    var image = b.image;
    if (!image) {
      image = NO_COVER;
    }

    rows += "<tr class='" + rowClass + "'>";
    rows += "<td><img class='cover' src='" + cleanText(image) + "' alt='Cover of " + cleanText(b.title) + "' onerror=\"this.onerror=null; this.src='" + NO_COVER + "'\"></td>";
    rows += "<td><b>" + cleanText(b.title) + "</b></td>";
    rows += "<td>" + cleanText(b.author) + "</td>";
    rows += "<td>" + cleanText(b.genre) + "</td>";
    rows += "<td class='year'>" + cleanText(b.year) + "</td>";
    rows += "<td>" + statusText + "</td>";
    rows += "<td class='actions'>" + button +
      " <button class='small-btn' onclick='changeImage(" + i + ")'>Image</button>" +
      " <button class='small-btn delete-btn' onclick='deleteBook(" + i + ")'>Delete</button></td>";
    rows += "</tr>";
  }

  if (count == 0) {
    rows = "<tr><td colspan='7'>No books found.</td></tr>";
  }

  table.innerHTML = rows;
  document.getElementById("bookCount").innerHTML = "Showing " + count + " of " + books.length + " books";
}

// add a new book from the form
function addBook() {
  var title = document.getElementById("title").value.trim();
  var author = document.getElementById("author").value.trim();
  var genre = document.getElementById("genre").value;
  var year = document.getElementById("year").value.trim();
  var image = document.getElementById("image").value.trim();
  var message = document.getElementById("addMessage");

  if (title == "" || author == "") {
    message.innerHTML = "Title and author are required.";
    message.style.color = "red";
    return false;
  }

  var thisYear = new Date().getFullYear();
  if (year != "" && (year < 1000 || year > thisYear)) {
    message.innerHTML = "Please enter a year between 1000 and " + thisYear + ".";
    message.style.color = "red";
    return false;
  }

  if (image != "" && isImageLink(image) == false) {
    message.innerHTML = "Image link should start with http:// or https://";
    message.style.color = "red";
    return false;
  }

  var newBook = {
    title: title,
    author: author,
    genre: genre,
    year: year,
    image: image,
    status: "Available",
    borrower: "",
    due: ""
  };
  books.push(newBook);
  saveBooks();
  showBooks();

  message.innerHTML = "\"" + cleanText(title) + "\" was added to the library.";
  message.style.color = "green";
  document.getElementById("addForm").reset();
  return false;
}

// librarian can add or change the cover image of a book
function changeImage(i) {
  var link = prompt("Paste an image link for \"" + books[i].title + "\" (leave empty to remove the image):", books[i].image);
  if (link == null) {
    return; // user clicked cancel
  }
  link = link.trim();
  if (link != "" && isImageLink(link) == false) {
    alert("Image link should start with http:// or https://");
    return;
  }
  books[i].image = link;
  saveBooks();
  showBooks();
}

function issueBook(i) {
  var name = prompt("Who is borrowing \"" + books[i].title + "\"?");
  if (name == null) {
    return; // user clicked cancel
  }
  name = name.trim();
  if (name == "") {
    alert("Please enter the borrower's name.");
    return;
  }
  books[i].status = "Borrowed";
  books[i].borrower = name;
  books[i].due = getDate(14); // books are due in 2 weeks
  saveBooks();
  showBooks();
}

function returnBook(i) {
  books[i].status = "Available";
  books[i].borrower = "";
  books[i].due = "";
  saveBooks();
  showBooks();
}

function deleteBook(i) {
  if (confirm("Are you sure you want to delete \"" + books[i].title + "\"?")) {
    books.splice(i, 1);
    saveBooks();
    showBooks();
  }
}

// put back the sample books
function resetBooks() {
  if (confirm("This will remove your changes and load the sample books again. Continue?")) {
    books = sampleBooks();
    saveBooks();
    showBooks();
  }
}

// numbers for the home page
function showStats() {
  if (!document.getElementById("totalBooks")) {
    return;
  }
  var borrowed = 0;
  var late = 0;
  for (var i = 0; i < books.length; i++) {
    if (books[i].status == "Borrowed") {
      borrowed++;
    }
    if (isLate(books[i])) {
      late++;
    }
  }
  document.getElementById("totalBooks").innerHTML = books.length;
  document.getElementById("availableBooks").innerHTML = books.length - borrowed;
  document.getElementById("borrowedBooks").innerHTML = borrowed;
  document.getElementById("lateBooks").innerHTML = late;
}

loadBooks();
showBooks();
showStats();
