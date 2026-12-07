// main.js - switching tabs without reloading the page (single-page app),
// the typing effect and the contact form

var VIEWS = {
  home: "Home",
  discover: "Discover Books",
  bookshelf: "My Bookshelf",
  manage: "Library Management",
  about: "About",
  contact: "Contact"
};

// show the tab that matches the link after the # (for example #bookshelf)
function showView(moveFocus) {
  var name = location.hash.replace("#", "");
  if (!VIEWS[name]) {
    name = "home";
  }

  for (var view in VIEWS) {
    document.getElementById("view-" + view).hidden = (view != name);
  }

  var links = document.querySelectorAll("nav a[data-view]");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("data-view") == name) {
      links[i].className = "active";
      links[i].setAttribute("aria-current", "page");
    } else {
      links[i].className = "";
      links[i].removeAttribute("aria-current");
    }
  }

  document.title = VIEWS[name] + " | My Library";

  // refresh the numbers when opening a tab
  if (name == "manage") {
    showStats();
    showBooks();
  }
  if (name == "bookshelf") {
    showShelf();
  }

  // move keyboard focus to the new heading so screen readers announce it
  if (moveFocus) {
    var heading = document.querySelector("#view-" + name + " h1");
    heading.focus();
    window.scrollTo(0, 0);
  }
}

window.addEventListener("hashchange", function () {
  if (location.hash == "#main") {
    return; // the "skip to main content" link
  }
  if (document.getElementById("bookDialog").open) {
    document.getElementById("bookDialog").close();
  }
  showView(true);
});

showView(false);

// typing effect on the Discover page
var typingText = document.getElementById("typing");
if (typingText) {
  var words = ["easy to find.", "free to read.", "worth saving."];
  var wordNum = 0;
  var letterNum = 0;
  var deleting = false;

  function typeWord() {
    var word = words[wordNum];

    if (deleting == false) {
      letterNum++;
    } else {
      letterNum--;
    }
    typingText.textContent = word.substring(0, letterNum);

    var speed = 120;
    if (deleting == false && letterNum == word.length) {
      speed = 1800;
      deleting = true;
    } else if (deleting == true && letterNum == 0) {
      deleting = false;
      wordNum++;
      if (wordNum == words.length) {
        wordNum = 0;
      }
    } else if (deleting == true) {
      speed = 60;
    }
    setTimeout(typeWord, speed);
  }

  // people who turn off animations just see the first word
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    typingText.textContent = words[0];
  } else {
    typeWord();
  }
}

// contact form check
function sendMessage() {
  var name = document.getElementById("name").value.trim();
  var email = document.getElementById("email").value.trim();
  var msg = document.getElementById("msg").value.trim();
  var result = document.getElementById("result");

  if (name == "" || email == "" || msg == "") {
    result.innerHTML = "Please fill in all the fields.";
    result.style.color = "#b33a2c";
  } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) == false) {
    result.innerHTML = "Please enter a valid email.";
    result.style.color = "#b33a2c";
  } else {
    result.innerHTML = "Thank you " + escapeHTML(name) + "! Your message has been sent.";
    result.style.color = "green";
    document.getElementById("contactForm").reset();
  }
  return false; // stop the page from reloading
}

// "skip to main content" link: jump to the content without changing the tab
document.querySelector(".skip-link").addEventListener("click", function (e) {
  e.preventDefault();
  var heading = document.querySelector(".view:not([hidden]) h1");
  heading.focus();
});
