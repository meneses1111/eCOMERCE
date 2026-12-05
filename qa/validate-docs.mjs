import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const docs = join(root, "docs");
const summary = join(docs, "SUMMARY.md");
const links = (file) => [...readFileSync(file, "utf8").matchAll(/\]\(([^\s)]+)\)/g)].map((match) => match[1]);
const pages = readdirSync(docs).filter((name) => name.endsWith(".md"));
const entries = links(summary);
assert.equal(new Set(entries).size, entries.length, "Enlaces duplicados en SUMMARY.md");
assert.deepEqual([...entries, "SUMMARY.md"].sort(), pages.sort(), "El índice debe incluir todas las páginas");
for (const name of pages) {
  const current = join(docs, name);
  for (const link of links(current).filter((value) => !/^(?:[a-z]+:|#)/i.test(value))) {
    const file = resolve(dirname(current), decodeURIComponent(link.split("#")[0]));
    assert(!relative(docs, file).startsWith(".."), `Enlace fuera de GitBook en ${name}: ${link}`);
    assert(existsSync(file), `Enlace roto en ${name}: ${link}`);
  }
}
assert.match(readFileSync(join(root, ".gitbook.yaml"), "utf8"), /root: \.\/docs\//);
console.log(`GitBook: ${entries.length} páginas indexadas y enlaces locales comprobados.`);
