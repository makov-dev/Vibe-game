"use strict";

const fs = require("node:fs");
const path = require("node:path");

const directory = __dirname;

function replaceOnce(text, needle, replacement) {
  if (!text.includes(needle)) throw new Error("Standalone source marker not found: " + needle);
  return text.replace(needle, replacement);
}

function buildStandalone() {
  const css = fs.readFileSync(path.join(directory, "styles.css"), "utf8");
  const core = fs.readFileSync(path.join(directory, "core.js"), "utf8");
  const app = fs.readFileSync(path.join(directory, "app.js"), "utf8");
  let html = fs.readFileSync(path.join(directory, "index.html"), "utf8");
  html = replaceOnce(html, '<link rel="stylesheet" href="styles.css">', "<style>\n" + css + "\n</style>");
  html = replaceOnce(html, '<script src="core.js"></script>', "<script>\n" + core + "\n</script>");
  html = replaceOnce(html, '<script src="app.js"></script>', "<script>\n" + app + "\n</script>");
  html = replaceOnce(html, "<title>Iron Meridian — Alternate-History Strategy</title>", "<title>Iron Meridian — Offline Phone Edition</title>");
  return html;
}

if (require.main === module) {
  const output = path.join(directory, "standalone.html");
  const generated = buildStandalone();
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(output) ? fs.readFileSync(output, "utf8") : "";
    if (current !== generated) {
      process.stderr.write("standalone.html is stale; run node iron-meridian/build-standalone.js\n");
      process.exitCode = 1;
    } else {
      process.stdout.write("standalone.html is up to date\n");
    }
  } else {
    fs.writeFileSync(output, generated);
    process.stdout.write("Built " + output + "\n");
  }
}

module.exports = { buildStandalone };
