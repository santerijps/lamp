// Lamp: the only client-side script. The site works fully without it.
(function () {
  var root = document.documentElement;
  var button = document.querySelector(".theme-toggle");

  function current() {
    var set = root.dataset.theme;
    if (set === "dark" || set === "light") return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function label() {
    if (!button) return;
    var target = current() === "dark" ? "light" : "dark";
    button.textContent = button.dataset["text" + (target === "dark" ? "Dark" : "Light")];
    button.setAttribute(
      "aria-label",
      button.dataset["label" + (target === "dark" ? "Dark" : "Light")],
    );
  }

  if (button) {
    button.hidden = false;
    label();
    button.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      label();
    });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", label);
  }

  // Print the full passage text even when its disclosure is closed.
  var opened = [];
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll("details:not([open])").forEach(function (d) {
      d.open = true;
      opened.push(d);
    });
  });
  window.addEventListener("afterprint", function () {
    opened.forEach(function (d) {
      d.open = false;
    });
    opened = [];
  });
})();
