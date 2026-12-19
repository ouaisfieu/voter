// Vérifie le site généré (_site) : liens internes, ancres et restes de gabarits.
// Usage : npm run check (après npm run build). Respecte PATH_PREFIX s'il est défini.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, posix } from "node:path";

const root = new URL("../_site/", import.meta.url).pathname;
const prefix = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const htmlFiles = walk(root).filter((f) => f.endsWith(".html"));
const idsByFile = new Map();
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  idsByFile.set(f, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

function resolveTarget(fromFile, href) {
  let path = href.split("#")[0].split("?")[0];
  if (!path) return fromFile;
  if (path.startsWith(prefix)) path = "/" + path.slice(prefix.length);
  else if (path.startsWith("/")) return { error: `lien sans le préfixe ${prefix}` };
  else path = posix.join(posix.dirname("/" + fromFile.slice(root.length)), path);
  let target = join(root, path);
  if (path.endsWith("/")) target = join(target, "index.html");
  else if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
  return target;
}

const errors = [];
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  const rel = f.slice(root.length);
  for (const bad of ["undefined", "[object Object]", "NaN %", "{{", "{%"]) {
    // Ignore le contenu des scripts en ligne
    const text = html.replace(/<script[\s\S]*?<\/script>/g, "");
    if (text.includes(bad)) errors.push(`${rel} : contient « ${bad} »`);
  }
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const href = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(href)) continue;
    const target = resolveTarget(f, href);
    if (target && target.error) { errors.push(`${rel} : ${href} (${target.error})`); continue; }
    if (!existsSync(target)) { errors.push(`${rel} : lien cassé ${href}`); continue; }
    const hash = href.includes("#") ? href.split("#")[1] : "";
    if (hash && target.endsWith(".html") && !idsByFile.get(target)?.has(hash)) {
      errors.push(`${rel} : ancre introuvable ${href}`);
    }
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problème(s) :\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${htmlFiles.length} pages vérifiées, aucun lien interne cassé.`);
