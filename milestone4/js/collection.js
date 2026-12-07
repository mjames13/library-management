// collection.js - "Science Fiction Books" tab.
// Loaded from the Open Library Subjects API. It has its own state, so searching
// never changes it, and loading it never changes the search results.

var COLLECTION_SIZE = 10;

function loadCollection() {
  var c = state.collection;
  if (c.loading) {
    return;
  }
  c.loading = true;
  showMessage($("#collectionMessage"), { type: "info", loading: true, text: "Loading " + c.name + " books from Open Library..." });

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
        showMessage($("#collectionMessage"), {
          type: "info",
          heading: "The " + c.name + " collection is unavailable right now.",
          text: "Open Library did not return any books for this subject.",
          retryId: "retryCollection"
        });
        $("#retryCollection").on("click", loadCollection);
        return;
      }

      renderBookList($("#collection"), c.books, "collection");

      var total = Number(data.work_count) || 0;
      showMessage($("#collectionMessage"), {
        type: "info",
        text: "Showing " + c.books.length + " of " + (total ? total.toLocaleString() : "the") + " " +
          c.name.toLowerCase() + " books on Open Library. Click a book to see its details."
      });
    })
    .fail(function (xhr, textStatus) {
      console.log("Collection request failed:", textStatus, xhr.status);
      $("#collection").empty();
      showMessage($("#collectionMessage"), {
        type: "error",
        heading: "The " + c.name + " collection could not be loaded.",
        text: ajaxErrorMessage(xhr, textStatus),
        retryId: "retryCollection"
      });
      $("#retryCollection").on("click", loadCollection);
    })
    .always(function () {
      c.loading = false;
    });
}
