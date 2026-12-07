// collection.js - "Science Fiction Books" section.
// Loaded from the Open Library Subjects API. It has its own state, so searching
// never changes it, and loading it never changes the search results.

var COLLECTION_SIZE = 10;

function loadCollection() {
  var c = state.collection;
  if (c.loading) {
    return;
  }
  c.loading = true;
  showMessage($("#collectionMessage"), "info", "<p class='loading'>Loading " + c.name + " books from Open Library...</p>");

  requestSubject(c.subject, COLLECTION_SIZE)
    .done(function (data) {
      var works = data && Array.isArray(data.works) ? data.works : [];

      c.books = [];
      for (var i = 0; i < works.length && c.books.length < COLLECTION_SIZE; i++) {
        if (works[i] && typeof works[i] == "object") {
          var book = bookFromSubject(works[i]);
          if (book.id) {
            c.books.push(book);
          }
        }
      }

      if (c.books.length == 0) {
        $("#collection").empty();
        showMessage($("#collectionMessage"), "info", "<p><b>The " + c.name + " collection is unavailable right now.</b> " +
          "Open Library did not return any books for this subject.</p><button type='button' class='btn' id='retryCollection'>Try again</button>");
        $("#retryCollection").on("click", loadCollection);
        return;
      }

      var html = "";
      for (var j = 0; j < c.books.length; j++) {
        html += bookCard(c.books[j], "collection", j);
      }
      $("#collection").html(html);

      var total = Number(data.work_count) || 0;
      showMessage($("#collectionMessage"), "info", "<p>Showing " + c.books.length + " of " +
        (total ? total.toLocaleString() : "the") + " " + c.name.toLowerCase() + " books on Open Library. Click a book to see its details.</p>");
    })
    .fail(function (xhr, textStatus) {
      console.log("Collection request failed:", textStatus, xhr.status);
      $("#collection").empty();
      showMessage($("#collectionMessage"), "error", "<p><b>The " + c.name + " collection could not be loaded.</b> " +
        ajaxErrorMessage(xhr, textStatus) + "</p><button type='button' class='btn' id='retryCollection'>Try again</button>");
      $("#retryCollection").on("click", loadCollection);
    })
    .always(function () {
      c.loading = false;
    });
}
