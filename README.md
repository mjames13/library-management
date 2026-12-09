<div align="center">

<img src="https://capsule-render.vercel.app/api?type=soft&color=231f20&height=200&section=header&text=My%20Library&fontColor=ffc629&fontSize=60&fontAlignY=38&desc=Web%20Development%20Project%20%E2%80%A2%20Kennesaw%20State%20University&descAlignY=60&descSize=16&animation=fadeIn" width="100%" alt="My Library banner">

<img src="https://readme-typing-svg.demolab.com?font=Georgia&weight=700&size=22&duration=2800&pause=900&color=FFC629&background=231F20&center=true&vCenter=true&width=620&height=50&lines=%F0%9F%93%9A+Search+millions+of+real+books;%F0%9F%94%96+Save+books+to+your+bookshelf;%F0%9F%8F%9B%EF%B8%8F+Manage+a+small+library;%F0%9F%9A%80+5+course+milestones+in+one+site" alt="Typing animation">

<br><br>

<a href="https://mjames13.github.io/library-management/"><img src="https://img.shields.io/badge/%F0%9F%8C%90_Live_Site-Open_My_Library-ffc629?style=for-the-badge&labelColor=231f20" alt="Live site"></a>

<br><br>

<img src="https://img.shields.io/badge/HTML5-231f20?style=for-the-badge&logo=html5&logoColor=ffc629" alt="HTML5">
<img src="https://img.shields.io/badge/CSS3-231f20?style=for-the-badge&logo=css&logoColor=ffc629" alt="CSS3">
<img src="https://img.shields.io/badge/JavaScript-231f20?style=for-the-badge&logo=javascript&logoColor=ffc629" alt="JavaScript">
<img src="https://img.shields.io/badge/jQuery-231f20?style=for-the-badge&logo=jquery&logoColor=ffc629" alt="jQuery">
<img src="https://img.shields.io/badge/Mustache.js-231f20?style=for-the-badge&logo=handlebarsdotjs&logoColor=ffc629" alt="Mustache.js">
<img src="https://img.shields.io/badge/Bootstrap-231f20?style=for-the-badge&logo=bootstrap&logoColor=ffc629" alt="Bootstrap">
<img src="https://img.shields.io/badge/Open_Library_API-231f20?style=for-the-badge&logo=internetarchive&logoColor=ffc629" alt="Open Library API">

</div>

---

## 👋 About

Hi, I'm **James Chakanyuka**, a student at **Kennesaw State University** 🦉.
**My Library** is my web development project for **IT 4403: Adv Web and Mobile App** (Section W01, Fall 2026, CCSE).

It is a library website made with HTML, CSS and JavaScript. It searches real books from the
[Open Library API](https://openlibrary.org/developers/api), lets you save books to a personal bookshelf,
and has a small library management system for a librarian. The site also holds all of my course milestones.

---

## 🚀 Quick Links

| | Page | Link |
|:-:|---|---|
| 🏠 | Project homepage | [Open](https://mjames13.github.io/library-management/) |
| 📄 | Milestone 1: JSON Data Display | [Single book](https://mjames13.github.io/library-management/milestone1/single-book.html) · [Search results](https://mjames13.github.io/library-management/milestone1/search-results.html) |
| 🔎 | Milestone 2: Open Library API App | [Open](https://mjames13.github.io/library-management/milestone2/index.html) |
| ⚡ | Milestone 3: AJAX Single-Page App | [Open](https://mjames13.github.io/library-management/milestone3/index.html) |
| 🧩 | Milestone 4: Mustache.js SPA | [Open](https://mjames13.github.io/library-management/milestone4/index.html) |
| 🎨 | Milestone 5: Bootstrap Responsive SPA | [Open](https://mjames13.github.io/library-management/milestone5/index.html) |

---

## 📚 Main App Tabs

| Tab | What it does |
|---|---|
| 🏠 **Home** | Course information, Lab Work and links to every milestone |
| 🔍 **Discover Books** | Live Open Library search by title, author, subject, publisher or ISBN, grid and list layouts, sorting and a details popup |
| 🔖 **My Bookshelf** | Your saved books, with remove, export to CSV / JSON and import |
| 🏛️ **Library Management** | Add, issue, return and delete books, due dates, overdue books and statistics |
| 🙋 **About** / ✉️ **Contact** | About me and a contact form |

---

## 🏁 Milestones

<details>
<summary><b>📄 Milestone 1: JSON Data Display</b></summary>
<br>

- `single-book.html` reads `openlibrary-book.json` and shows one book.
- `search-results.html` reads `openlibrary-search.json` ("modern web") and loops through the `docs` array.
- jQuery `$.getJSON` and `$.each`, with the CSS and JavaScript inside each page.

</details>

<details>
<summary><b>🔎 Milestone 2: Open Library API Application</b></summary>
<br>

- Three pages: **Book Search**, **Book Details** and **My Bookshelf**.
- 10 results per page with page selection (up to 60 results).
- Book Details loads a book from the Works API by its Work ID.

</details>

<details>
<summary><b>⚡ Milestone 3: AJAX Single-Page Application</b></summary>
<br>

- One page with search, pagination (10 per page, up to 50 results), book details and a Science Fiction collection.
- Every request uses jQuery AJAX (`$.ajax`).
- Loading, validation, no-results and error messages.

</details>

<details>
<summary><b>🧩 Milestone 4: Improved SPA with Mustache.js</b></summary>
<br>

- All dynamic HTML is rendered from Mustache.js templates.
- **Grid View** and **List View**, plus tabs for Search Results and Science Fiction Books.
- Switching tabs or layouts keeps the search and the current page.

</details>

<details>
<summary><b>🎨 Milestone 5: Bootstrap-Enhanced Responsive SPA</b></summary>
<br>

- Bootstrap 5 navbar, cards, list groups, nav pills, pagination, a details modal and a bookshelf table.
- Responsive for desktop, tablet and phone.
- Still uses jQuery AJAX and Mustache.js.

</details>

---

## 🛠️ Built With

| Tool | Used for |
|---|---|
| 🧱 HTML, CSS, JavaScript | The whole website |
| 💲 jQuery | AJAX requests and page updates (Milestones 1, 3, 4, 5) |
| 🥸 Mustache.js | HTML templates (Milestones 4, 5) |
| 🅱️ Bootstrap 5 | Responsive layout and components (Milestone 5) |
| 📖 Open Library API | Live book data and covers |
| ☁️ GitHub Pages | Hosting |

---

## 📁 Folder Structure

```
library-management/
├── index.html        🏠 main app and project homepage
├── css/              🎨 styles (KSU black and gold)
├── js/               ⚙️ main app scripts
├── images/           🖼️ photo and placeholder cover
├── milestone1/       📄 JSON data display
├── milestone2/       🔎 three-page API app
├── milestone3/       ⚡ AJAX single-page app
├── milestone4/       🧩 Mustache.js app
└── milestone5/       🎨 Bootstrap app
```

---

## ▶️ Run It

No install needed. Open `index.html` in a browser, or use the **[live site](https://mjames13.github.io/library-management/)**.

---

<div align="center">

**Made by James Chakanyuka** · Kennesaw State University 🖤💛

<sub>Book data and covers from <a href="https://openlibrary.org">Open Library</a></sub>

<img src="https://capsule-render.vercel.app/api?type=wave&color=ffc629&height=90&section=footer" width="100%" alt="footer">

</div>
