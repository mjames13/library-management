// main.js - stuff used on every page (menu, animations, toast, contact form)

// ----- mobile menu -----
const menuBtn = document.querySelector(".menu-btn");
const navLinks = document.querySelector(".nav-links");

if (menuBtn) {
  menuBtn.addEventListener("click", () => {
    menuBtn.classList.toggle("open");
    navLinks.classList.toggle("open");
  });
}

// ----- highlight the current page in the nav -----
const currentPage = location.pathname.split("/").pop() || "index.html";
document.querySelectorAll(".nav-links a").forEach((link) => {
  if (link.getAttribute("href") === currentPage) {
    link.classList.add("active");
  }
});

// ----- fade sections in when you scroll to them -----
const revealItems = document.querySelectorAll(".reveal");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        observer.unobserve(entry.target); // only animate once
      }
    });
  },
  { threshold: 0.15 }
);

revealItems.forEach((item) => observer.observe(item));

// ----- typing effect on the home page -----
const typedEl = document.querySelector(".typed");

if (typedEl) {
  const words = ["organized.", "tracked.", "easy to find.", "never lost."];
  let wordIndex = 0;
  let charIndex = 0;
  let deleting = false;

  function type() {
    const word = words[wordIndex];

    if (deleting) {
      charIndex--;
    } else {
      charIndex++;
    }

    typedEl.textContent = word.substring(0, charIndex);

    let speed = deleting ? 50 : 110;

    if (!deleting && charIndex === word.length) {
      speed = 1500; // pause at the end of a word
      deleting = true;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      speed = 400;
    }

    setTimeout(type, speed);
  }

  type();
}

// ----- small popup message at the bottom -----
function showToast(msg) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

// ----- count up numbers (used for the stats) -----
function countUp(el, target) {
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 30));
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = current;
  }, 30);
}

// ----- contact form -----
const contactForm = document.getElementById("contactForm");

if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;

    const fields = [
      { id: "name", check: (v) => v.trim().length >= 2 },
      { id: "email", check: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      { id: "message", check: (v) => v.trim().length >= 10 },
    ];

    fields.forEach((f) => {
      const input = document.getElementById(f.id);
      const group = input.parentElement;
      if (f.check(input.value)) {
        group.classList.remove("invalid");
      } else {
        group.classList.add("invalid");
        ok = false;
      }
    });

    if (ok) {
      document.getElementById("successMsg").style.display = "block";
      contactForm.reset();
      showToast("Message sent - thanks!");
    }
  });
}

// footer year
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
