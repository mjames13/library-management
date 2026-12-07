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
- `data/sample-book.json` (one book) and `data/sample-search.json` (search results) are saved Open Library JSON
  files that can be shown from the Discover page or imported into My Bookshelf.

## Files
| File | What it does |
|---|---|
| `index.html` | The whole app (all tabs) |
| `css/style.css` | Styles (KSU black and gold) |
| `js/utils.js` | Small helper functions |
| `js/api.js` | All Open Library API calls |
| `js/discover.js` | Discover Books tab |
| `js/bookshelf.js` | My Bookshelf tab |
| `js/library.js` | Library Management tab |
| `js/main.js` | Switching tabs, contact form |

## Run it
Open `index.html` in a browser, or use the GitHub Pages link above. No install needed.
