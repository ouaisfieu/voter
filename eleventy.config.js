import { HtmlBasePlugin } from "@11ty/eleventy";
import markdownIt from "markdown-it";
import { readFileSync } from "node:fs";

const md = markdownIt({ html: true, linkify: false, typographer: false });

// Les sources sont centralisées dans src/_data/sources.json et citées par identifiant.
const sources = JSON.parse(readFileSync(new URL("./src/_data/sources.json", import.meta.url), "utf8"));
const sourcesById = new Map(sources.map((s) => [s.id, s]));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function citeLink(id) {
  const s = sourcesById.get(id);
  if (!s) {
    throw new Error(`Source inconnue : « ${id} ». Ajoutez-la dans src/_data/sources.json.`);
  }
  const label = s.date ? `${s.media}, ${s.date}` : s.media;
  const flag = s.fiabilite ? ` <span class="cite-flag">${escapeHtml(s.fiabilite)}</span>` : "";
  return `<a class="cite-link" href="${escapeHtml(s.url)}" title="${escapeHtml(s.titre)}" rel="noopener">${escapeHtml(label)}</a>${flag}`;
}

function renderCites(ids) {
  const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
  if (!list.length) return "";
  return `<span class="cite">(${list.map(citeLink).join(" ; ")})</span>`;
}

const frNumber = (digits) =>
  new Intl.NumberFormat("fr-BE", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 2) });

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/static": "/" });
  eleventyConfig.addWatchTarget("src/assets/");

  // Markdown dans les données (texte libre des fichiers JSON).
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdi", (s) => (s ? md.renderInline(String(s)) : ""));

  // Citations : {% cite "id1", "id2" %} ou {{ ids | cites | safe }}
  eleventyConfig.addShortcode("cite", (...ids) => renderCites(ids));
  eleventyConfig.addFilter("cites", (ids) => renderCites(ids));
  eleventyConfig.addFilter("source", (id) => sourcesById.get(id));

  // JSON à insérer dans <script type="application/json"> : « < » est échappé
  // pour qu'aucune chaîne ne puisse fermer la balise.
  eleventyConfig.addFilter("jsonScript", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

  eleventyConfig.addFilter("testStats", (test) => {
    const all = Object.values(test.positions).flatMap((byId) => Object.values(byId));
    const inconnues = all.filter((p) => p.pos === null).length;
    return { total: all.length, inconnues, trouvees: all.length - inconnues };
  });

  // Données minimales du test d'affinité pour le script : les textes et les
  // sources des positions sont déjà dans la page (section « Toutes les positions »).
  eleventyConfig.addFilter("testPayload", (test, partis) => ({
    affirmations: test.affirmations.map(({ id, theme, texte }) => ({ id, theme: test.themes[theme], texte })),
    partis: partis.map((p) => ({ slug: p.slug, sigle: p.sigle, groupe: p.groupe })),
    positions: Object.fromEntries(
      Object.entries(test.positions).map(([slug, byId]) => [
        slug,
        Object.fromEntries(Object.entries(byId).map(([id, p]) => [id, p.pos])),
      ])
    ),
  }));

  // Nombres à la belge : 28,1
  eleventyConfig.addFilter("pct", (n, digits = 1) =>
    typeof n === "number" ? frNumber(digits).format(n) : n ?? "n.d."
  );
  eleventyConfig.addFilter("nombre", (n) =>
    typeof n === "number" ? new Intl.NumberFormat("fr-BE").format(n) : n
  );

  eleventyConfig.addFilter("where", (arr, key, val) => (arr || []).filter((x) => x[key] === val));
  eleventyConfig.addFilter("findBy", (arr, key, val) => (arr || []).find((x) => x[key] === val));
  eleventyConfig.addFilter("sortByNum", (arr, key, dir = "desc") =>
    [...(arr || [])].sort((a, b) => (dir === "desc" ? b[key] - a[key] : a[key] - b[key]))
  );
  eleventyConfig.addFilter("maxOf", (arr, key) => Math.max(...(arr || []).map((x) => x[key] || 0)));
  eleventyConfig.addFilter("sumOf", (arr, key) => (arr || []).reduce((t, x) => t + (x[key] || 0), 0));

  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    // Sur GitHub Pages (site de projet), le préfixe est /voter/. En local : /.
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md"],
  };
}
