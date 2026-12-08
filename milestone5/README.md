# My Library - Milestone 5: Bootstrap-Enhanced Responsive SPA

IT 4403 Adv Web and Mobile App - James - Kennesaw State University

A single-page app that searches the Open Library API. It builds on the Milestone 4 (Mustache.js) app and adds Bootstrap 5.3 for the layout and components.

## How to run
Open `index.html` in a browser (an internet connection is needed for the Open Library API and the CDN libraries), or use the live link:
https://mjames13.github.io/library-management/milestone5/index.html

## Libraries (loaded from CDNs)
- Bootstrap 5.3.9 (CSS + JavaScript bundle) - navbar, grid, cards, list groups, nav pills, pagination, modal, table, form controls, utilities
- jQuery 3.8.0 - all Open Library requests use `$.ajax`
- Mustache.js 4.2.0 - all dynamic HTML is rendered from the templates at the bottom of `index.html`

## Files
| File | What it does |
|------|--------------|
| `index.html` | the one main page and the Mustache.js templates |
| `css/style.css` | KSU black-and-gold branding on top of Bootstrap |
| `js/api.js` | jQuery AJAX requests (search, works, authors, subjects) |
| `js/templates.js` | Mustache.js rendering |
| `js/app.js` | application state, navbar, tabs, Grid/List switch |
| `js/search.js` | search form and pagination (10 per page, 50 results max) |
| `js/details.js` | selected-book details in a Bootstrap modal |
| `js/collection.js` | Science Fiction collection (Subjects API, 10 books) |
| `js/bookshelf.js` | My Bookshelf table (saved in localStorage) |
| `images/no-cover.svg` | placeholder when a book has no cover |
