// Comparateur : affiche ou masque partis (colonnes) et thèmes (lignes).
(function () {
  "use strict";
  var table = document.getElementById("compare-table");
  var form = document.getElementById("compare-form");
  if (!table || !form) return;
  form.hidden = false;

  function update() {
    var partis = Array.prototype.map.call(form.querySelectorAll('input[name="parti"]:checked'), function (i) { return i.value; });
    var themes = Array.prototype.map.call(form.querySelectorAll('input[name="theme"]:checked'), function (i) { return i.value; });
    table.querySelectorAll("[data-parti]").forEach(function (cell) {
      cell.classList.toggle("is-hidden", partis.indexOf(cell.getAttribute("data-parti")) === -1);
    });
    table.querySelectorAll("tr[data-theme]").forEach(function (row) {
      row.classList.toggle("is-hidden", themes.indexOf(row.getAttribute("data-theme")) === -1);
    });
    var status = document.getElementById("compare-status");
    if (status) status.textContent = partis.length + " parti" + (partis.length > 1 ? "s" : "") + " et " + themes.length + " thème" + (themes.length > 1 ? "s" : "") + " affichés.";
  }

  form.addEventListener("change", update);
  form.querySelectorAll("[data-select]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var spec = btn.getAttribute("data-select").split(":"); // ex. "parti:fr" ou "theme:all"
      var name = spec[0], value = spec[1];
      form.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
        if (value === "all") input.checked = true;
        else if (value === "none") input.checked = false;
        else input.checked = (input.getAttribute("data-groupe") || "").split(" ").indexOf(value) !== -1;
      });
      update();
    });
  });
  update();
})();
