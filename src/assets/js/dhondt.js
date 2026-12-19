// Simulateur pédagogique de la méthode D'Hondt avec seuil de 5 % par circonscription.
(function () {
  "use strict";
  var form = document.getElementById("dhondt-form");
  var out = document.getElementById("dhondt-result");
  if (!form || !out) return;
  form.hidden = false;
  var noscript = document.getElementById("dhondt-noscript");
  if (noscript) noscript.hidden = true;

  var fmt = new Intl.NumberFormat("fr-BE");
  var fmt1 = new Intl.NumberFormat("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function compute() {
    var seats = Math.max(1, Math.min(40, parseInt(form.elements.sieges.value, 10) || 1));
    var threshold = form.elements.seuil.checked ? 0.05 : 0;
    var lists = [];
    form.querySelectorAll("[data-liste]").forEach(function (row) {
      var name = row.querySelector("input[type=text]").value.trim() || "Liste";
      var votes = Math.max(0, parseInt(row.querySelector("input[type=number]").value, 10) || 0);
      lists.push({ name: name, votes: votes, seats: 0 });
    });
    var total = lists.reduce(function (t, l) { return t + l.votes; }, 0);
    if (!total) { out.innerHTML = "<p>Indiquez des voix pour au moins une liste.</p>"; return; }

    var eligible = lists.filter(function (l) { return l.votes / total >= threshold; });
    var quotients = [];
    eligible.forEach(function (l) {
      for (var d = 1; d <= seats; d++) quotients.push({ list: l, q: l.votes / d, d: d });
    });
    quotients.sort(function (a, b) { return b.q - a.q || b.list.votes - a.list.votes; });
    var winners = quotients.slice(0, seats);
    winners.forEach(function (w) { w.list.seats++; });
    var last = winners[winners.length - 1];

    var html = '<div class="table-wrap"><table><caption>Résultat pour ' + seats + " siège" + (seats > 1 ? "s" : "") +
      '<span class="small">Total : ' + fmt.format(total) + " voix valables" + (threshold ? " · seuil : " + fmt.format(Math.ceil(total * threshold)) + " voix (5 %)" : "") + "</span></caption>" +
      '<thead><tr><th scope="col">Liste</th><th scope="col" class="num">Voix</th><th scope="col" class="num">%</th><th scope="col" class="num">Sièges</th><th scope="col">Répartition</th></tr></thead><tbody>';
    lists.forEach(function (l) {
      var pct = (l.votes / total) * 100;
      var under = threshold && l.votes / total < threshold;
      var dots = "";
      for (var i = 0; i < l.seats; i++) dots += '<span class="seat" aria-hidden="true"></span>';
      html += "<tr><th scope=\"row\">" + escapeHtml(l.name) + (under ? ' <span class="tag tag--warn">sous le seuil</span>' : "") + "</th>" +
        '<td class="num">' + fmt.format(l.votes) + '</td><td class="num">' + fmt1.format(pct) + '</td><td class="num"><strong>' + l.seats + "</strong></td>" +
        '<td><span class="seat-row">' + dots + "</span></td></tr>";
    });
    html += "</tbody></table></div>";
    if (last) {
      html += '<p class="small muted">Le dernier siège est attribué à « ' + escapeHtml(last.list.name) + " » avec un quotient de " +
        fmt.format(Math.round(last.q)) + " (ses voix divisées par " + last.d + ").</p>";
    }
    out.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  form.addEventListener("input", compute);
  form.addEventListener("submit", function (e) { e.preventDefault(); compute(); });
  compute();
})();
