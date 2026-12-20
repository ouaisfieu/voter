// Test d'affinité : amélioration progressive. Sans JavaScript, la page affiche
// toutes les positions et leurs sources. Les réponses restent dans le navigateur.
(function () {
  "use strict";

  var root = document.getElementById("quiz");
  var dataEl = document.getElementById("test-data");
  if (!root || !dataEl) return;

  var data;
  try {
    data = JSON.parse(dataEl.textContent);
  } catch (e) {
    return;
  }

  var KEY = "voter-test-v1";
  var LABELS = { "1": "D'accord", "0": "Neutre", "-1": "Pas d'accord" };
  var affs = data.affirmations;
  var N = affs.length;
  var partiBySlug = {};
  data.partis.forEach(function (p) { partiBySlug[p.slug] = p; });

  var state = load() || fresh();

  function fresh() {
    return { region: "tous", answers: {}, imp: {}, index: 0, done: false };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === "object" && s.answers) {
        s.imp = s.imp || {};
        return s;
      }
    } catch (e) {}
    return null;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function hasProgress() {
    return Object.keys(state.answers).length > 0;
  }

  // Partis présents dans la circonscription choisie
  function inRegion(slug) {
    var g = partiBySlug[slug].groupe;
    if (state.region === "tous" || g === "national") return true;
    if (state.region === "bruxelles") return true;
    if (state.region === "wallonie") return g === "fr";
    if (state.region === "flandre") return g === "nl";
    return true;
  }

  var panels = {};
  root.querySelectorAll(".quiz-panel").forEach(function (el) { panels[el.getAttribute("data-step")] = el; });
  var el = {
    count: document.getElementById("quiz-count"),
    fill: root.querySelector(".quiz-progress-fill"),
    theme: document.getElementById("quiz-theme"),
    statement: document.getElementById("quiz-statement"),
    context: document.getElementById("quiz-context"),
    important: document.getElementById("quiz-important"),
    answers: root.querySelectorAll(".quiz-answer"),
    bars: document.getElementById("quiz-bars"),
    summary: document.getElementById("quiz-summary"),
    resultsTitle: document.getElementById("quiz-results-title"),
    resume: root.querySelector('[data-action="resume"]'),
    filterNote: document.getElementById("positions-filter-note")
  };

  function show(step) {
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== step; });
  }

  // Étape 1
  function renderStart() {
    var radio = root.querySelector('input[name="region"][value="' + state.region + '"]');
    if (radio) radio.checked = true;
    el.resume.hidden = !hasProgress();
    el.resume.textContent = state.done ? "Revoir mes résultats" : "Reprendre où j'en étais";
    show("start");
  }
  function readRegion() {
    var r = root.querySelector('input[name="region"]:checked');
    state.region = r ? r.value : "tous";
  }

  // Étape 2
  function renderQuestion(focus) {
    var a = affs[state.index];
    el.count.textContent = "Affirmation " + (state.index + 1) + " sur " + N;
    el.fill.style.width = ((state.index) / N * 100) + "%";
    el.theme.textContent = a.theme;
    el.statement.textContent = a.texte;
    var ctx = document.querySelector("#aff-" + a.id + " .stmt-body > p");
    el.context.innerHTML = ctx ? ctx.innerHTML : "";
    var current = state.answers[a.id];
    el.answers.forEach(function (b) {
      var pressed = current && current.v !== null && String(current.v) === b.getAttribute("data-answer");
      b.setAttribute("aria-pressed", pressed ? "true" : "false");
    });
    el.important.checked = !!state.imp[a.id];
    show("question");
    if (focus) el.statement.focus();
  }
  function answer(v) {
    var a = affs[state.index];
    state.answers[a.id] = { v: v };
    next();
  }
  function next() {
    if (state.index < N - 1) {
      state.index += 1;
      save();
      renderQuestion(true);
    } else {
      state.done = true;
      save();
      renderResults(true);
    }
  }

  // Étape 3
  function scores() {
    return data.partis.filter(function (p) { return inRegion(p.slug); }).map(function (p) {
      var pts = 0, max = 0, n = 0;
      affs.forEach(function (a) {
        var ans = state.answers[a.id];
        if (!ans || ans.v === null) return;
        var pos = data.positions[p.slug][a.id];
        if (pos === null || pos === undefined) return;
        var w = state.imp[a.id] ? 2 : 1;
        pts += w * (2 - Math.abs(ans.v - pos));
        max += w * 2;
        n += 1;
      });
      return { parti: p, score: max ? pts / max * 100 : null, n: n };
    }).sort(function (x, y) {
      if (x.score === null) return 1;
      if (y.score === null) return -1;
      return y.score - x.score || x.parti.sigle.localeCompare(y.parti.sigle, "fr");
    });
  }

  function fmt(n) {
    return Math.round(n).toLocaleString("fr-BE");
  }

  function renderResults(focus) {
    var answered = 0, skipped = 0, important = 0;
    affs.forEach(function (a) {
      var ans = state.answers[a.id];
      if (ans && ans.v !== null) {
        answered += 1;
        if (state.imp[a.id]) important += 1;
      } else if (ans) {
        skipped += 1;
      }
    });
    var regionLabel = { wallonie: "partis présents en Wallonie", bruxelles: "partis présents à Bruxelles", flandre: "partis présents en Flandre", tous: "les douze partis" }[state.region];
    el.summary.textContent = answered
      ? "Calculé sur vos " + answered + " réponse" + (answered > 1 ? "s" : "") +
        (skipped ? " (" + skipped + " affirmation" + (skipped > 1 ? "s passées" : " passée") + ")" : "") +
        (important ? ", dont " + important + " sujet" + (important > 1 ? "s" : "") + " important" + (important > 1 ? "s" : "") : "") +
        ". Affichage : " + regionLabel + "."
      : "Vous n'avez répondu à aucune affirmation : aucun score ne peut être calculé.";

    el.bars.innerHTML = "";
    if (answered) {
      scores().forEach(function (r) {
        var li = document.createElement("li");
        li.tabIndex = 0;
        var label = document.createElement("span");
        label.className = "bar-label";
        label.textContent = r.parti.sigle;
        var track = document.createElement("span");
        track.className = "bar-track";
        var fill = document.createElement("span");
        fill.className = "bar-fill";
        var value = document.createElement("span");
        value.className = "bar-value";
        if (r.score === null) {
          fill.style.width = "0";
          value.textContent = "n.d.";
          li.setAttribute("data-tip", r.parti.sigle + " : aucune affirmation comparable");
        } else {
          fill.style.width = r.score.toFixed(2) + "%";
          value.textContent = fmt(r.score) + " %";
          var sub = document.createElement("span");
          sub.className = "bar-sub";
          sub.textContent = " (" + r.n + "/" + answered + ")";
          value.appendChild(sub);
          li.setAttribute("data-tip", r.parti.sigle + " : " + fmt(r.score) + " % d'accord, sur " + r.n + " affirmation" + (r.n > 1 ? "s" : "") + " comparée" + (r.n > 1 ? "s" : ""));
        }
        track.appendChild(fill);
        track.appendChild(value);
        li.appendChild(label);
        li.appendChild(track);
        el.bars.appendChild(li);
      });
    }
    annotate();
    show("results");
    if (focus) el.resultsTitle.focus();
  }

  // Détail : votre réponse et l'écart avec chaque parti
  function annotate() {
    var showAll = state.region === "tous" || state.showAllInDetail;
    document.querySelectorAll(".stmt").forEach(function (li) {
      var id = li.getAttribute("data-stmt");
      var ans = state.answers[id];
      var userEl = li.querySelector(".stmt-user");
      if (userEl) {
        if (ans) {
          userEl.hidden = false;
          userEl.textContent = ans.v === null ? "Vous avez passé cette affirmation"
            : "Votre réponse : " + LABELS[String(ans.v)] + (state.imp[id] ? " (important)" : "");
        } else {
          userEl.hidden = true;
        }
      }
      li.querySelectorAll(".pos").forEach(function (row) {
        var slug = row.getAttribute("data-parti");
        row.hidden = !showAll && !inRegion(slug);
        var m = row.querySelector(".pos-match");
        row.classList.remove("pos--same", "pos--near", "pos--far");
        var p = row.getAttribute("data-pos");
        if (!m) return;
        if (!ans || ans.v === null || p === "nd") {
          m.hidden = true;
          return;
        }
        var d = Math.abs(ans.v - Number(p));
        var cls = ["pos--same", "pos--near", "pos--far"][d];
        row.classList.add(cls);
        m.hidden = false;
        m.textContent = ["Même avis que vous", "Avis proche", "Avis opposé"][d];
      });
    });
    if (el.filterNote) {
      if (state.region !== "tous") {
        el.filterNote.hidden = false;
        el.filterNote.innerHTML = "";
        el.filterNote.appendChild(document.createTextNode(showAll ? "Tous les partis sont affichés. " : "Seuls les partis présents dans votre région sont affichés. "));
        var b = document.createElement("button");
        b.type = "button";
        b.className = "link-btn";
        b.textContent = showAll ? "N'afficher que ceux de ma région" : "Afficher les douze partis";
        b.addEventListener("click", function () {
          state.showAllInDetail = !showAll;
          save();
          annotate();
        });
        el.filterNote.appendChild(b);
      } else {
        el.filterNote.hidden = true;
      }
    }
  }

  function clearAnnotations() {
    document.querySelectorAll(".stmt-user").forEach(function (u) { u.hidden = true; });
    document.querySelectorAll(".pos").forEach(function (row) {
      row.hidden = false;
      row.classList.remove("pos--same", "pos--near", "pos--far");
      var m = row.querySelector(".pos-match");
      if (m) m.hidden = true;
    });
    if (el.filterNote) el.filterNote.hidden = true;
  }

  // Événements
  root.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn || !root.contains(btn)) return;
    var action = btn.getAttribute("data-action");
    var ans = btn.getAttribute("data-answer");
    if (ans !== null) {
      answer(Number(ans));
      return;
    }
    switch (action) {
      case "start":
        readRegion();
        state.answers = {};
        state.imp = {};
        state.index = 0;
        state.done = false;
        state.showAllInDetail = false;
        clearAnnotations();
        save();
        renderQuestion(true);
        break;
      case "resume":
        readRegion();
        save();
        if (state.done) renderResults(true);
        else renderQuestion(true);
        break;
      case "prev":
        if (state.index > 0) {
          state.index -= 1;
          save();
          renderQuestion(true);
        } else {
          renderStart();
        }
        break;
      case "skip":
        state.answers[affs[state.index].id] = { v: null };
        next();
        break;
      case "detail":
        var target = document.getElementById("positions");
        var first = target.querySelector("details");
        if (first) first.open = true;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        break;
      case "edit":
        state.index = 0;
        save();
        renderQuestion(true);
        break;
      case "reset":
        state = fresh();
        try { localStorage.removeItem(KEY); } catch (err) {}
        clearAnnotations();
        renderStart();
        root.querySelector('input[name="region"]:checked').focus();
        break;
    }
  });

  el.important.addEventListener("change", function () {
    var id = affs[state.index].id;
    if (el.important.checked) state.imp[id] = true;
    else delete state.imp[id];
    save();
  });

  root.hidden = false;
  if (state.done && hasProgress()) {
    renderResults(false);
  } else {
    renderStart();
  }
})();
