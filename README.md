# My Library

Web development project by James, Kennesaw State University (KSU).

A single-page library website made with HTML, CSS and JavaScript. It searches real books from the
[Open Library API](https://openlibrary.org/developers/api), lets you save books to a personal bookshelf,
and has a small library management system for a librarian.

Live site: https://mjames13.github.io/library-management/

## Tabs
- **Discover Books** (main page) - live Open Library search by title, author, subject, publisher, ISBN or all fields.
  Grid and list layouts, sorting, "readable online only" filter, load more, browse by author / subject / publisher,
  and a details popup with description, publication and edition information, subjects, ratings and read / borrow links.
- **My Bookshelf** - personal saved books. Remove books, export as CSV or JSON, import a JSON file.
- **Library Management** - the librarian's inventory. Add, issue, return and delete books, due dates, overdue books and statistics.
- **About** and **Contact**

## How it works
- All data from Open Library is loaded with `fetch` (AJAX) and shown without reloading the page.
- Tabs use the part of the link after `#` (for example `#bookshelf`), so the back button works.
- My Bookshelf and Library Management are saved separately in the browser with localStorage.
- The home page (`#home`) has the course information, Lab Work and Individual Project Milestone links.

## Milestone 1: JSON Data Display
- `milestone1/single-book.html` reads `milestone1/openlibrary-book.json` and shows one book.
- `milestone1/search-results.html` reads `milestone1/openlibrary-search.json` ("modern web" search) and loops through the `docs` array.
- Both pages use jQuery (`$.getJSON`, `$.each`) with the CSS and JavaScript inside each page.

## Milestone 2: Open Library API Application
- `milestone2/index.html` - Book Search with 10 results per page and page selection (up to 60 results).
- `milestone2/book-details.html?id=WORK_ID` - details of one book from the Works API.
- `milestone2/bookshelf.html` - a fixed collection of 5 books loaded by Work ID.
- Code: `milestone2/css/style.css`, `milestone2/js/common.js`, `search.js`, `details.js`, `bookshelf.js`.

## Milestone 3: AJAX Single-Page Application
- `milestone3/index.html` - one page with search, 10-book pages (up to 50 results), selected-book details and a Science Fiction collection.
- All Open Library requests use jQuery AJAX (`$.ajax`) in `milestone3/js/api.js`.
- `js/app.js` (state), `js/search.js` (search + pagination), `js/details.js` (book details), `js/collection.js` (Subjects API collection).

## Milestone 4: Improved SPA with Mustache.js
- `milestone4/index.html` - one page with the search, Search Results and Science Fiction Books tabs, Grid View / List View, pagination (10 per page, up to 50 results) and a shared book details section.
- The Mustache.js templates are `<script type="text/x-mustache">` blocks at the bottom of `milestone4/index.html` (cover, book card, book list, results line, pagination, message, book details).
- `js/templates.js` renders the templates, `js/api.js` makes the jQuery AJAX requests, and `js/app.js`, `js/search.js`, `js/details.js` and `js/collection.js` prepare the API data for the templates.

## Milestone 5: Bootstrap-Enhanced Responsive SPA
- `milestone5/index.html` - the Milestone 4 app rebuilt with Bootstrap 5.3: collapsible navbar, search form controls, nav pills for Search Results / Science Fiction Books, cards (Grid View) and list groups (List View), Bootstrap pagination, a details modal and a My Bookshelf table.
- Still uses jQuery AJAX (`js/api.js`) and Mustache.js templates (bottom of `index.html`, rendered by `js/templates.js`).
- `js/bookshelf.js` shows the saved books (same `myBookshelf` list as the main app) in a responsive Bootstrap table.

## Files
| File | What it does |
|---|---|
| `index.html` | The whole app (all tabs) |
| `milestone1/` | Milestone 1 JSON pages and the two provided JSON files |
| `milestone2/` | Milestone 2 Open Library API app (Book Search, Book Details, My Bookshelf) |
| `milestone3/` | Milestone 3 AJAX single-page app (jQuery) |
| `milestone4/` | Milestone 4 improved single-page app (jQuery AJAX + Mustache.js) |
| `milestone5/` | Milestone 5 Bootstrap-enhanced responsive single-page app |
| `css/style.css` | Styles (KSU black and gold) |
| `js/utils.js` | Small helper functions |
| `js/api.js` | All Open Library API calls |
| `js/discover.js` | Discover Books tab |
| `js/bookshelf.js` | My Bookshelf tab |
| `js/library.js` | Library Management tab |
| `js/main.js` | Switching tabs, contact form |

## Run it
Open `index.html` in a browser, or use the GitHub Pages link above. No install needed.
