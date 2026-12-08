// templates.js - Mustache.js rendering.
// The templates are <script type="text/x-mustache"> blocks in index.html.
// The other files only prepare plain data objects ("views") and call these functions,
// so no HTML is written inside the JavaScript.

var templates = {}; // template text by name, e.g. templates["book-card"]

// read every template from the page once, when the app starts
function loadTemplates() {
  $("script[type='text/x-mustache']").each(function () {
    var name = this.id.replace("tpl-", "");
    templates[name] = $.trim($(this).html());
    Mustache.parse(templates[name]); // parse once so later renders are faster
  });
}

// turn a template + data into HTML.
// all templates are also passed as partials, so {{> cover}} and {{> book-card}} work.
function render(name, view) {
  if (!templates[name]) {
    console.log("Missing template:", name);
    return "";
  }
  return Mustache.render(templates[name], view, templates);
}

// render a template straight into an element
function renderInto($element, name, view) {
  $element.html(render(name, view));
}

// render a message (loading, error, no results...) into a message area as a Bootstrap alert.
// options: { type: "info", "error" or "success", heading, text, loading: true/false, retryId }
var ALERT_TYPES = { info: "warning", error: "danger", success: "success" };

function showMessage($box, options) {
  options.alertType = ALERT_TYPES[options.type] || "warning";
  renderInto($box, "message", options);
}

function clearMessage($box) {
  $box.empty();
}

// a cover that fails to download is swapped for the placeholder picture.
// image errors don't bubble, so this listens in the "capture" phase for the whole page.
document.addEventListener("error", function (e) {
  var img = e.target;
  if (img.tagName == "IMG" && img.classList.contains("cover") && img.getAttribute("src") != NO_COVER) {
    img.src = NO_COVER;
    img.alt = "No cover available for " + (img.getAttribute("data-title") || "this book");
  }
}, true);
