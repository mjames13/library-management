// library.js - all the book management logic
// books are saved in localStorage so they stay after refreshing the page

const STORAGE_KEY = "shelfwise_books";

// helper to get a date string X days from today (yyyy-mm-dd)
function daysFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// some starter books so the library isn't empty the first time
const starterBooks = [
  { title: "To Kill a Mockingbird", author: "Harper Lee", year: 1960, genre: "Fiction", isbn: "9780061120084" },
  { title: "1984", author: "George Orwell", year: 1949, genre: "Fiction", isbn: "9780451524935" },
  { title: "The Hobbit", author: "J.R.R. Tolkien", year: 1937, genre: "Fantasy", isbn: "9780547928227" },
  { title: "Sapiens", author: "Yuval Noah Harari", year: 2011, genre: "History", isbn: "9780062316097" },
  { title: "Clean Code", author: "Robert C. Martin", year: 2008, genre: "Technology", isbn: "9780132350884" },
  { title: "A Brief History of Time", author: "Stephen Hawking", year: 1988, genre: "Science", isbn: "9780553380163" },
  { title: "Atomic Habits", author: "James Clear", year: 2018, genre: "Self-Help", isbn: "9780735211292" },
  { title: "Pride and Prejudice", author: "Jane Austen", year: 1813, genre: "Fiction", isbn: "9780141439518" },
].map((b, i) => ({
  ...b,
  id: Date.now() + i,
  status: "available",
  borrower: "",
  dueDate: "",
}));

// make a couple of them borrowed so the demo looks real
starterBooks[1].status = "borrowed";
starterBooks[1].borrower = "Alex Johnson";
starterBooks[1].dueDate = daysFromToday(9);

starterBooks[4].status = "borrowed";
starterBooks[4].borrower = "Priya Shah";
starterBooks[4].dueDate = daysFromToday(-3); // this one is overdue

function loadBooks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(starterBooks));
  return JSON.parse(JSON.stringify(starterBooks)); // copy so the starter list stays untouched
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

let books = loadBooks();

function isOverdue(book) {
  if (book.status !== "borrowed" || !book.dueDate) return false;
  return book.dueDate < daysFromToday(0);
}

// so user typed text can't break the html
function clean(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : text;
  return div.innerHTML;
}

function getStats() {
  const borrowed = books.filter((b) => b.status === "borrowed");
  return {
    total: books.length,
    available: books.length - borrowed.length,
    borrowed: borrowed.length,
    overdue: borrowed.filter(isOverdue).length,
  };
}

// ===== HOME PAGE: animated stats =====
const homeStats = document.getElementById("homeStats");
if (homeStats) {
  const s = getStats();
  // wait until the stats are on screen before counting
  const statObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      countUp(document.getElementById("statTotal"), s.total);
      countUp(document.getElementById("statAvailable"), s.available);
      countUp(document.getElementById("statBorrowed"), s.borrowed);
      countUp(document.getElementById("statOverdue"), s.overdue);
      statObserver.disconnect();
    }
  });
  statObserver.observe(homeStats);
}

// ===== BOOKS PAGE =====
const bookList = document.getElementById("bookList");

if (bookList) {
  const searchInput = document.getElementById("search");
  const genreFilter = document.getElementById("genreFilter");
  const statusFilter = document.getElementById("statusFilter");
  const sortSelect = document.getElementById("sortBy");

  const bookModal = document.getElementById("bookModal");
  const bookForm = document.getElementById("bookForm");
  const issueModal = document.getElementById("issueModal");
  const issueForm = document.getElementById("issueForm");

  let editingId = null;
  let issuingId = null;

  // fill the genre dropdown from whatever genres exist
  function fillGenres() {
    const current = genreFilter.value;
    const genres = [...new Set(books.map((b) => b.genre).filter(Boolean))].sort();
    genreFilter.innerHTML = '<option value="all">All genres</option>';
    genres.forEach((g) => {
      genreFilter.innerHTML += `<option value="${clean(g)}">${clean(g)}</option>`;
    });
    genreFilter.value = genres.includes(current) ? current : "all";
  }

  function coverHTML(book) {
    if (book.isbn) {
      // open library has free covers by isbn. if it fails we show the title instead
      return `<img src="https://covers.openlibrary.org/b/isbn/${clean(book.isbn)}-M.jpg?default=false"
                   alt="${clean(book.title)} cover" loading="lazy"
                   onerror="this.parentElement.textContent = this.alt.replace(' cover','')">`;
    }
    return clean(book.title);
  }

  function statusTag(book) {
    if (isOverdue(book)) return '<span class="tag overdue">Overdue</span>';
    if (book.status === "borrowed") return '<span class="tag borrowed">Borrowed</span>';
    return '<span class="tag available">Available</span>';
  }

  function render() {
    const term = searchInput.value.toLowerCase().trim();
    const genre = genreFilter.value;
    const status = statusFilter.value;

    let list = books.filter((b) => {
      const matchText =
        b.title.toLowerCase().includes(term) ||
        b.author.toLowerCase().includes(term) ||
        (b.isbn || "").includes(term);
      const matchGenre = genre === "all" || b.genre === genre;
      let matchStatus = true;
      if (status === "available") matchStatus = b.status === "available";
      if (status === "borrowed") matchStatus = b.status === "borrowed";
      if (status === "overdue") matchStatus = isOverdue(b);
      return matchText && matchGenre && matchStatus;
    });

    // sorting
    const sort = sortSelect.value;
    if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "author") list.sort((a, b) => a.author.localeCompare(b.author));
    if (sort === "year") list.sort((a, b) => (b.year || 0) - (a.year || 0));
    if (sort === "newest") list.sort((a, b) => b.id - a.id);

    if (list.length === 0) {
      bookList.innerHTML = '<p class="empty">No books found. Try a different search or add a new book.</p>';
    } else {
      bookList.innerHTML = list
        .map((b, i) => `
          <div class="book" style="animation-delay:${i * 0.04}s">
            <div class="cover">${coverHTML(b)}</div>
            <div class="book-info">
              <h3>${clean(b.title)}</h3>
              <span class="author">${clean(b.author)}${b.year ? " &middot; " + clean(b.year) : ""}</span>
              <span class="genre">${clean(b.genre)}</span>
              ${statusTag(b)}
              ${b.status === "borrowed" ? `<span class="due">${clean(b.borrower)} &middot; due ${clean(b.dueDate)}</span>` : ""}
              <div class="book-actions">
                ${b.status === "available"
                  ? `<button class="btn btn-small" data-action="issue" data-id="${b.id}">Issue</button>`
                  : `<button class="btn btn-small" data-action="return" data-id="${b.id}">Return</button>`}
                <button class="btn btn-small btn-outline" data-action="edit" data-id="${b.id}">Edit</button>
                <button class="btn btn-small btn-danger" data-action="delete" data-id="${b.id}">Delete</button>
              </div>
            </div>
          </div>`)
        .join("");
    }

    const s = getStats();
    document.getElementById("miniStats").innerHTML = `
      <span>Showing <b>${list.length}</b> of <b>${s.total}</b></span>
      <span>Available: <b>${s.available}</b></span>
      <span>Borrowed: <b>${s.borrowed}</b></span>
      <span>Overdue: <b>${s.overdue}</b></span>`;
  }

  // ----- modal open / close -----
  function openModal(modal) {
    modal.classList.add("open");
  }

  function closeModal(modal) {
    modal.classList.remove("open");
  }

  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      // close when clicking the dark background or the X
      if (e.target === m || e.target.classList.contains("close-btn")) closeModal(m);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach(closeModal);
  });

  // ----- add / edit -----
  document.getElementById("addBtn").addEventListener("click", () => {
    editingId = null;
    bookForm.reset();
    document.getElementById("modalTitle").textContent = "Add a Book";
    openModal(bookModal);
  });

  function openEdit(id) {
    const b = books.find((x) => x.id === id);
    editingId = id;
    document.getElementById("modalTitle").textContent = "Edit Book";
    document.getElementById("bTitle").value = b.title;
    document.getElementById("bAuthor").value = b.author;
    document.getElementById("bYear").value = b.year || "";
    document.getElementById("bGenre").value = b.genre || "";
    document.getElementById("bIsbn").value = b.isbn || "";
    openModal(bookModal);
  }

  bookForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      title: document.getElementById("bTitle").value.trim(),
      author: document.getElementById("bAuthor").value.trim(),
      year: document.getElementById("bYear").value.trim(),
      genre: document.getElementById("bGenre").value.trim() || "Other",
      isbn: document.getElementById("bIsbn").value.replace(/[^0-9X]/gi, ""),
    };

    if (!data.title || !data.author) {
      showToast("Title and author are required");
      return;
    }

    if (editingId) {
      const b = books.find((x) => x.id === editingId);
      Object.assign(b, data);
      showToast("Book updated");
    } else {
      books.push({ ...data, id: Date.now(), status: "available", borrower: "", dueDate: "" });
      showToast("Book added to the library");
    }

    saveBooks();
    fillGenres();
    render();
    closeModal(bookModal);
  });

  // ----- look up a book online (Open Library API) -----
  document.getElementById("lookupBtn").addEventListener("click", async () => {
    const q = document.getElementById("lookupQuery").value.trim();
    if (!q) return;

    const btn = document.getElementById("lookupBtn");
    btn.textContent = "...";
    btn.disabled = true;

    try {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=1`);
      const json = await res.json();
      const doc = json.docs && json.docs[0];

      if (!doc) {
        showToast("No match found, fill it in manually");
      } else {
        document.getElementById("bTitle").value = doc.title || "";
        document.getElementById("bAuthor").value = (doc.author_name || [""])[0];
        document.getElementById("bYear").value = doc.first_publish_year || "";
        document.getElementById("bIsbn").value = (doc.isbn || [""])[0];
        showToast("Found it! Check the details and save");
      }
    } catch (err) {
      console.log(err);
      showToast("Couldn't reach Open Library");
    }

    btn.textContent = "Find";
    btn.disabled = false;
  });

  // ----- issue / return / delete -----
  bookList.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = Number(btn.dataset.id);
    const book = books.find((b) => b.id === id);

    switch (btn.dataset.action) {
      case "edit":
        openEdit(id);
        break;

      case "issue":
        issuingId = id;
        issueForm.reset();
        document.getElementById("issueBookName").textContent = book.title;
        document.getElementById("iDue").value = daysFromToday(14); // 2 weeks default
        openModal(issueModal);
        break;

      case "return":
        book.status = "available";
        book.borrower = "";
        book.dueDate = "";
        saveBooks();
        render();
        showToast(`"${book.title}" returned`);
        break;

      case "delete":
        if (confirm(`Delete "${book.title}" from the library?`)) {
          books = books.filter((b) => b.id !== id);
          saveBooks();
          fillGenres();
          render();
          showToast("Book deleted");
        }
        break;
    }
  });

  issueForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("iName").value.trim();
    const due = document.getElementById("iDue").value;
    if (!name || !due) return;

    const book = books.find((b) => b.id === issuingId);
    book.status = "borrowed";
    book.borrower = name;
    book.dueDate = due;

    saveBooks();
    render();
    closeModal(issueModal);
    showToast(`Issued to ${name}`);
  });

  // ----- grid / list toggle -----
  document.querySelectorAll(".view-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".view-toggle button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      bookList.classList.toggle("list", btn.dataset.view === "list");
    });
  });

  // reset back to the starter books (handy for demos)
  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("Reset the library to the sample books? Your changes will be lost.")) {
      localStorage.removeItem(STORAGE_KEY);
      books = loadBooks();
      fillGenres();
      render();
      showToast("Library reset");
    }
  });

  [searchInput, genreFilter, statusFilter, sortSelect].forEach((el) => {
    el.addEventListener("input", render);
  });

  fillGenres();
  render();
}
