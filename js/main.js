// main.js - code used on all pages

// highlight the page we are on in the menu
var links = document.querySelectorAll("nav ul li a");
var page = window.location.pathname.split("/").pop();
if (page == "") {
  page = "index.html";
}
for (var i = 0; i < links.length; i++) {
  if (links[i].getAttribute("href") == page) {
    links[i].className = "active";
  }
}

// typing effect on home page
var typingText = document.getElementById("typing");
if (typingText) {
  var words = ["organized", "easy to find", "on time"];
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
    typingText.innerHTML = word.substring(0, letterNum);

    var speed = 120;
    if (deleting == false && letterNum == word.length) {
      speed = 1500;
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

  typeWord();
}

// contact form check
function sendMessage() {
  var name = document.getElementById("name").value.trim();
  var email = document.getElementById("email").value.trim();
  var msg = document.getElementById("msg").value.trim();
  var result = document.getElementById("result");

  if (name == "" || email == "" || msg == "") {
    result.innerHTML = "Please fill in all the fields.";
    result.style.color = "red";
  } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) == false) {
    result.innerHTML = "Please enter a valid email.";
    result.style.color = "red";
  } else {
    result.innerHTML = "Thank you " + name.replace(/</g, "&lt;") + "! Your message has been sent.";
    result.style.color = "green";
    document.getElementById("contactForm").reset();
  }
  return false; // stop the page from reloading
}
