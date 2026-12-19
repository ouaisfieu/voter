// Petites améliorations progressives : le site reste entièrement lisible sans JavaScript.
(function () {
  "use strict";

  // Menu mobile
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav-principale");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  // Thème : automatique → clair → sombre → automatique
  var root = document.documentElement;
  var themeBtn = document.querySelector(".theme-toggle");
  var labels = { auto: "Auto", light: "Clair", dark: "Sombre" };
  function currentTheme() {
    return root.getAttribute("data-theme") || "auto";
  }
  function applyTheme(t) {
    if (t === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", t);
    try {
      if (t === "auto") localStorage.removeItem("theme");
      else localStorage.setItem("theme", t);
    } catch (e) {}
    if (themeBtn) themeBtn.querySelector(".theme-label").textContent = labels[t];
  }
  if (themeBtn) {
    themeBtn.querySelector(".theme-label").textContent = labels[currentTheme()];
    themeBtn.addEventListener("click", function () {
      var order = ["auto", "light", "dark"];
      applyTheme(order[(order.indexOf(currentTheme()) + 1) % order.length]);
    });
  }

  // Filtres à puces (ex. liste des partis) : [data-filter-group] contient des .chip[data-filter]
  document.querySelectorAll("[data-filter-group]").forEach(function (group) {
    var target = document.querySelector(group.getAttribute("data-filter-target"));
    if (!target) return;
    var chips = group.querySelectorAll(".chip");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var value = chip.getAttribute("data-filter");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
        target.querySelectorAll("[data-groupe]").forEach(function (item) {
          var groups = item.getAttribute("data-groupe").split(" ");
          item.classList.toggle("is-hidden", value !== "tous" && groups.indexOf(value) === -1);
        });
        // Masque les sections devenues vides
        target.querySelectorAll("section").forEach(function (sec) {
          sec.classList.toggle("is-hidden", !sec.querySelector("[data-groupe]:not(.is-hidden)"));
        });
      });
    });
  });

  // Recherche dans le lexique
  var search = document.getElementById("lexique-recherche");
  if (search) {
    var entries = document.querySelectorAll("[data-terme]");
    var count = document.getElementById("lexique-compte");
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      var shown = 0;
      entries.forEach(function (el) {
        var hay = el.getAttribute("data-terme");
        var match = !q || hay.indexOf(q) !== -1;
        el.classList.toggle("is-hidden", !match);
        var dd = el.nextElementSibling;
        if (dd) dd.classList.toggle("is-hidden", !match);
        if (match) shown++;
      });
      if (count) count.textContent = shown + " terme" + (shown > 1 ? "s" : "");
    });
  }

  // Checklist du jour du vote, mémorisée sur cet appareil uniquement
  document.querySelectorAll("[data-checklist]").forEach(function (list) {
    var key = "checklist:" + list.getAttribute("data-checklist");
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
    list.querySelectorAll("input[type=checkbox]").forEach(function (box) {
      if (saved[box.id]) box.checked = true;
      box.addEventListener("change", function () {
        saved[box.id] = box.checked;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
      });
    });
    var reset = document.querySelector('[data-checklist-reset="' + list.getAttribute("data-checklist") + '"]');
    if (reset) {
      reset.hidden = false;
      reset.addEventListener("click", function () {
        saved = {};
        try { localStorage.removeItem(key); } catch (e) {}
        list.querySelectorAll("input[type=checkbox]").forEach(function (box) { box.checked = false; });
      });
    }
  });
})();
