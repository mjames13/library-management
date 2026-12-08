// details.js - "Selected Book Details", shown in a Bootstrap modal on the same page.
// Details are only requested when the user clicks a book, and are cached after the first time.

var MAX_SUBJECTS = 10;

// names for the language codes Open Library uses most (other codes are shown as they are)
var LANGUAGE_NAMES = {
  eng: "English", spa: "Spanish", fre: "French", ger: "German", ita: "Italian", por: "Portuguese",
  rus: "Russian", chi: "Chinese", jpn: "Japanese", kor: "Korean", ara: "Arabic", hin: "Hindi",
  dut: "Dutch", swe: "Swedish", pol: "Polish", tur: "Turkish", gre: "Greek", heb: "Hebrew"
};

// the modal and its buttons
function setUpDetails() {
  var modal = document.getElementById("detailsModal");

  // when the modal closes, put the keyboard focus back on the book that opened it
  // (or on the bookshelf heading if that row was removed while the modal was open)
  modal.addEventListener("hidden.bs.modal", function () {
    var opener = state.details.opener;
    if (opener && document.body.contains(opener)) {
      opener.focus();
    } else if (state.details.from == "bookshelf") {
      document.getElementById("bookshelfHeading").focus();
    }
  });

  $("#saveBookBtn").on("click", function () {
    if (state.details.book) {
      toggleShelfBook(state.details.book);
    }
  });
}

// open the modal (Bootstrap keeps the focus inside it while it is open)
function openDetailsModal() {
  bootstrap.Modal.getOrCreateInstance(document.getElementById("detailsModal")).show();
}

// called when a book is clicked (search results, collection or bookshelf).
// opener is the button that was clicked, so the focus can go back to it later
function selectBook(book, from, opener) {
  var d = state.details;
  d.selectedId = book.id;
  d.book = book;
  d.from = from;
  d.opener = opener || null;
  d.requestId++;
  var myId = d.requestId;
  markSelected();
  updateSaveButton();
  openDetailsModal();

  // a search result without a Work ID can't be looked up
  if (!book.id) {
    showMessage($("#details"), {
      type: "error",
      heading: "Sorry, the details for this book are unavailable.",
      text: "Open Library did not send a Work ID for it."
    });
    return;
  }

  // already loaded before: show it from the cache, no new request
  if (d.cache[book.id]) {
    showDetails(book, d.cache[book.id].work, d.cache[book.id].authors);
    return;
  }

  showMessage($("#details"), { type: "info", loading: true, text: "Loading details for \"" + book.title + "\"..." });

  loadWork(book.id, function (work) {
    if (myId != d.requestId) {
      return; // the user already picked another book
    }
    loadAuthorNames(book, work, function (authors) {
      d.cache[book.id] = { work: work, authors: authors };
      if (myId == d.requestId) {
        showDetails(book, work, authors);
      }
    });
  }, function (xhr, textStatus) {
    if (myId != d.requestId) {
      return;
    }
    if (xhr && xhr.status == 404) {
      showMessage($("#details"), {
        type: "error",
        heading: "This book could not be found on Open Library.",
        text: "(Work ID " + book.id + ")"
      });
      return;
    }
    showMessage($("#details"), {
      type: "error",
      heading: "Sorry, the book details are unavailable right now.",
      text: ajaxErrorMessage(xhr, textStatus),
      retryId: "retryDetails"
    });
    $("#retryDetails").on("click", function () {
      // the Try again button is about to disappear, so keep the keyboard focus inside the modal
      $("#detailsHeading").trigger("focus");
      selectBook(book, from, d.opener);
    });
  });
}

// get /works/WORK_ID.json. some old records are redirects to a newer Work ID
function loadWork(workId, onSuccess, onError) {
  requestWork(workId)
    .done(function (work) {
      if (!work || typeof work != "object") {
        onError(null, "parsererror");
      } else if (work.type && work.type.key == "/type/redirect" && workIdFromKey(work.location)) {
        loadWork(workIdFromKey(work.location), onSuccess, onError);
      } else {
        onSuccess(work);
      }
    })
    .fail(onError);
}

// search results and the collection already have author names.
// only when they are missing, look them up from the work's author keys (3 at most)
function loadAuthorNames(book, work, done) {
  if (book.authors.length > 0) {
    done(book.authors);
    return;
  }

  var keys = [];
  if (Array.isArray(work.authors)) {
    for (var i = 0; i < work.authors.length && keys.length < 3; i++) {
      var a = work.authors[i];
      if (a && a.author && a.author.key) {
        keys.push(a.author.key);
      }
    }
  }
  if (keys.length == 0) {
    done([]);
    return;
  }

  var names = [];
  var waiting = keys.length;
  $.each(keys, function (index, key) {
    requestAuthor(key)
      .done(function (author) {
        if (author && author.name) {
          names[index] = author.name;
        }
      })
      .always(function () {
        waiting--;
        if (waiting == 0) {
          done($.grep(names, function (n) { return !!n; }));
        }
      });
  });
}

// the description can be plain text, or an object like { "type": "/type/text", "value": "..." }
function getDescription(work) {
  var text = work.description;
  if (text && typeof text == "object") {
    text = text.value;
  }
  if (typeof text != "string") {
    return "";
  }
  // remove html tags that some descriptions contain, and extra blank lines
  text = text.replace(/<[^>]*>/g, " ").replace(/[ \t]+/g, " ").replace(/ *\r?\n */g, "\n").replace(/\n{3,}/g, "\n\n");
  return $.trim(text);
}

// first real id from a work's covers array (-1 means no cover)
function firstCover(work) {
  if (Array.isArray(work.covers)) {
    for (var i = 0; i < work.covers.length; i++) {
      if (work.covers[i] > 0) {
        return work.covers[i];
      }
    }
  }
  return null;
}

// ["eng", "fre", ...] -> "English, French" (5 at most, then "and 3 more")
function languageText(codes) {
  var names = [];
  for (var i = 0; i < codes.length && i < 5; i++) {
    names.push(LANGUAGE_NAMES[codes[i]] || String(codes[i]).toUpperCase());
  }
  var text = names.join(", ");
  if (codes.length > 5) {
    text += " and " + (codes.length - 5) + " more";
  }
  return text;
}

// get the data ready for the details template, then render it
function showDetails(book, work, authors) {
  var title = work.title || book.title;
  var workId = workIdFromKey(work.key) || book.id;
  // keep only real text subjects
  var subjects = $.grep(Array.isArray(work.subjects) ? work.subjects : [], function (sub) {
    return typeof sub == "string" && $.trim(sub) != "";
  });
  var shown = subjects.slice(0, MAX_SUBJECTS);

  var view = {
    title: title,
    subtitle: work.subtitle || "",
    workId: workId,
    // the covers array from the work record first, then cover_i / cover_id from the list
    coverUrl: coverUrl(firstCover(work) || book.coverId, "L"),
    coverClass: COVER_CLASSES.details,
    authorLabel: authors.length > 1 ? "Authors" : "Author",
    authorText: authors.join(", "),
    published: book.year || work.first_publish_date || "",
    editions: book.editions || "",
    languageText: languageText(book.languages),
    ratingText: ratingText(book.rating, book.ratingCount),
    description: getDescription(work),
    hasSubjects: shown.length > 0,
    subjects: shown,
    moreSubjects: subjects.length > MAX_SUBJECTS,
    shownSubjects: shown.length,
    totalSubjects: subjects.length,
    olUrl: API_BASE + "/works/" + workId
  };

  renderInto($("#details"), "book-details", view);
}
