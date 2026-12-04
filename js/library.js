// library.js - add, issue, return and delete books
// the books are saved in localStorage so they don't disappear on refresh

var books = [];

// get today's date as yyyy-mm-dd
function getDate(addDays) {
  var d = new Date();
  d.setDate(d.getDate() + addDays);
  return d.toISOString().substring(0, 10);
}

// load books from localStorage, or use some sample books the first time
function loadBooks() {
  var saved = localStorage.getItem("libraryBooks");
  if (saved != null) {
    books = JSON.parse(saved);
  } else {
    books = [
      { title: "To Kill a Mockingbird", author: "Harper Lee", genre: "Fiction", year: "1960", status: "Available", borrower: "", due: "" },
      { title: "1984", author: "George Orwell", genre: "Fiction", year: "1949", status: "Borrowed", borrower: "Alex", due: getDate(7) },
      { title: "The Hobbit", author: "J.R.R. Tolkien", genre: "Fantasy", year: "1937", status: "Available", borrower: "", due: "" },
      { title: "Sapiens", author: "Yuval Noah Harari", genre: "History", year: "2011", status: "Available", borrower: "", due: "" },
      { title: "Clean Code", author: "Robert C. Martin", genre: "Technology", year: "2008", status: "Borrowed", borrower: "Priya", due: getDate(-2) },
      { title: "Atomic Habits", author: "James Clear", genre: "Self-Help", year: "2018", status: "Available", borrower: "", due: "" }
    ];
    saveBooks();
  }
}

function saveBooks() {
  localStorage.setItem("libraryBooks", JSON.stringify(books));
}

// check if a borrowed book is past its due date
function isLate(book) {
  if (book.status == "Borrowed" && book.due < getDate(0)) {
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
  var rows = "";
  var count = 0;

  for (var i = 0; i < books.length; i++) {
    var b = books[i];

    // skip books that don't match the search
    if (b.title.toLowerCase().indexOf(search) == -1 && b.author.toLowerCase().indexOf(search) == -1) {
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
        statusText = "<span class='late'>Overdue</span><br>" + b.borrower + " (due " + b.due + ")";
        rowClass = "overdue";
      } else {
        statusText = "<span class='borrowed'>Borrowed</span><br>" + b.borrower + " (due " + b.due + ")";
      }
      button = "<button class='small-btn' onclick='returnBook(" + i + ")'>Return</button>";
    }

    rows += "<tr class='" + rowClass + "'>";
    rows += "<td>" + (i + 1) + "</td>";
    rows += "<td>" + b.title + "</td>";
    rows += "<td>" + b.author + "</td>";
    rows += "<td>" + b.genre + "</td>";
    rows += "<td>" + b.year + "</td>";
    rows += "<td>" + statusText + "</td>";
    rows += "<td>" + button + " <button class='small-btn delete-btn' onclick='deleteBook(" + i + ")'>Delete</button></td>";
    rows += "</tr>";
  }

  if (count == 0) {
    rows = "<tr><td colspan='7'>No books found.</td></tr>";
  }

  table.innerHTML = rows;
}

// add a new book from the form
function addBook() {
  var title = document.getElementById("title").value;
  var author = document.getElementById("author").value;
  var genre = document.getElementById("genre").value;
  var year = document.getElementById("year").value;
  var message = document.getElementById("addMessage");

  if (title == "" || author == "") {
    message.innerHTML = "Title and author are required.";
    message.style.color = "red";
    return false;
  }

  if (genre == "") {
    genre = "Other";
  }

  var newBook = { title: title, author: author, genre: genre, year: year, status: "Available", borrower: "", due: "" };
  books.push(newBook);
  saveBooks();
  showBooks();

  message.innerHTML = "\"" + title + "\" was added to the library.";
  message.style.color = "green";
  document.getElementById("addForm").reset();
  return false;
}

function issueBook(i) {
  var name = prompt("Who is borrowing \"" + books[i].title + "\"?");
  if (name == null || name == "") {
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
