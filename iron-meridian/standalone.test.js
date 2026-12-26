"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { buildStandalone } = require("./build-standalone.js");

const standalone = fs.readFileSync(path.join(__dirname, "standalone.html"), "utf8");

test("standalone file is reproducible from the current game sources", () => {
  assert.equal(standalone, buildStandalone());
});

test("standalone file has no external scripts, stylesheets, fonts, or imports", () => {
  assert.doesNotMatch(standalone, /<script[^>]+src\s*=/i);
  assert.doesNotMatch(standalone, /<link[^>]+rel=["']stylesheet["']/i);
  assert.doesNotMatch(standalone, /@import/i);
  assert.doesNotMatch(standalone, /url\(\s*["']?https?:/i);
});

test("standalone inline scripts compile", () => {
  const scripts = Array.from(standalone.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length, 2);
  scripts.forEach((script, index) => {
    assert.doesNotThrow(() => new vm.Script(script[1], { filename: "standalone-" + index + ".js" }));
  });
});

test("standalone file includes the touch phone layout", () => {
  assert.match(standalone, /viewport-fit=cover/);
  assert.match(standalone, /class="touch-hint"/);
  assert.match(standalone, /@media \(max-width: 640px\)/);
  assert.match(standalone, /touch-action: manipulation/);
  assert.match(standalone, /Offline Phone Edition/);
});
