"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("./core.js");

const directory = __dirname;
const html = fs.readFileSync(path.join(directory, "index.html"), "utf8");
const standaloneHtml = fs.readFileSync(path.join(directory, "standalone.html"), "utf8");
const appSource = fs.readFileSync(path.join(directory, "app.js"), "utf8");

class FakeClassList {
  constructor(classes) {
    this.classes = new Set(classes || []);
  }

  add(...classes) {
    classes.forEach(name => this.classes.add(name));
  }

  remove(...classes) {
    classes.forEach(name => this.classes.delete(name));
  }

  contains(name) {
    return this.classes.has(name);
  }

  toggle(name, force) {
    if (force === undefined) {
      if (this.classes.has(name)) this.classes.delete(name);
      else this.classes.add(name);
      return this.classes.has(name);
    }
    if (force) this.classes.add(name);
    else this.classes.delete(name);
    return force;
  }
}

class FakeElement {
  constructor(id, classes) {
    this.id = id;
    this.innerHTML = "";
    this.textContent = "";
    this.disabled = false;
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.classList = new FakeClassList(classes);
    this.style = {
      setProperty: (name, value) => {
        this.style[name] = value;
      }
    };
  }

  addEventListener(type, handler) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  dispatch(type, event) {
    const payload = event || { target: this };
    (this.listeners[type] || []).forEach(handler => handler(payload));
  }
}

function loadApp(options = {}) {
  const sourceHtml = options.standalone ? standaloneHtml : html;
  const elements = {};
  const tagPattern = /<[^>]*id="([^"]+)"[^>]*>/g;
  let match;
  while ((match = tagPattern.exec(sourceHtml))) {
    const tag = match[0];
    const id = match[1];
    const classMatch = tag.match(/class="([^"]*)"/);
    const classes = classMatch ? classMatch[1].split(/\s+/).filter(Boolean) : [];
    elements[id] = new FakeElement(id, classes);
  }
  elements["mode-ai"].dataset.mode = "ai";
  elements["mode-hotseat"].dataset.mode = "hotseat";
  const documentListeners = {};
  const document = {
    getElementById(id) {
      assert.ok(elements[id], "Missing HTML element #" + id);
      return elements[id];
    },
    querySelectorAll(selector) {
      if (selector === ".mode-button") return [elements["mode-ai"], elements["mode-hotseat"]];
      return [];
    },
    addEventListener(type, handler) {
      if (!documentListeners[type]) documentListeners[type] = [];
      documentListeners[type].push(handler);
    }
  };
  const sandbox = { document, console, setTimeout, clearTimeout, Promise, confirm: () => true };
  sandbox.window = options.standalone ? sandbox : { IronCore: C, confirm: sandbox.confirm };
  const context = vm.createContext(sandbox);
  if (options.standalone) {
    const scripts = Array.from(sourceHtml.matchAll(/<script>([\s\S]*?)<\/script>/g));
    assert.equal(scripts.length, 2);
    scripts.forEach((script, index) => new vm.Script(script[1], { filename: "standalone-" + index + ".js" }).runInContext(context));
  } else {
    new vm.Script(appSource, { filename: "app.js" }).runInContext(context);
  }
  return { elements, document, window: context.window };
}

function mapClick(app, x, y) {
  app.elements["adventure-map"].dispatch("click", {
    target: {
      closest: () => ({ dataset: { x: String(x), y: String(y) } })
    }
  });
}

test("every element referenced by the UI exists in the HTML", () => {
  const ids = new Set(Array.from(html.matchAll(/id="([^"]+)"/g)).map(match => match[1]));
  const references = Array.from(appSource.matchAll(/byId\(['"]([^'"]+)['"]\)/g)).map(match => match[1]);
  assert.ok(references.length > 30);
  references.forEach(id => assert.ok(ids.has(id), "UI references missing #" + id));
});

test("solo startup renders the full campaign interface", () => {
  const app = loadApp();
  app.elements["start-button"].dispatch("click");
  assert.equal(app.elements["game-screen"].classList.contains("hidden"), false);
  assert.equal(app.elements["start-screen"].classList.contains("hidden"), true);
  assert.equal((app.elements["adventure-map"].innerHTML.match(/class="map-tile/g) || []).length, 96);
  assert.match(app.elements["hero-panel"].innerHTML, /Concord Union/);
  assert.match(app.elements["resource-bar"].innerHTML, /600/);
  assert.match(app.elements["context-panel"].innerHTML, /Recruitment/);
});

test("hotseat end turn shows a Player 2 handover and switches the active stockpile", () => {
  const app = loadApp();
  app.elements["mode-hotseat"].dispatch("click");
  app.elements["start-button"].dispatch("click");
  assert.match(app.elements["turn-badge"].innerHTML, /Player 1/);
  app.elements["end-turn-button"].dispatch("click");
  assert.equal(app.elements["pass-overlay"].classList.contains("hidden"), false);
  assert.equal(app.elements["pass-title"].textContent, "Player 2, take command");
  assert.match(app.elements["resource-bar"].innerHTML, /Player 2 stockpile/);
  assert.match(app.elements["turn-badge"].innerHTML, /Player 2/);
  app.elements["pass-continue"].dispatch("click");
  assert.equal(app.elements["pass-overlay"].classList.contains("hidden"), true);
});

test("selecting a guarded destination twice opens and renders the tactical battlefield", () => {
  const app = loadApp();
  app.elements["start-button"].dispatch("click");
  mapClick(app, 2, 4);
  assert.match(app.elements["context-panel"].innerHTML, /Confirm move/);
  mapClick(app, 2, 4);
  assert.equal(app.elements["battle-overlay"].classList.contains("hidden"), false);
  assert.equal((app.elements["battlefield"].innerHTML.match(/class="battle-cell/g) || []).length, 35);
  assert.match(app.elements["battle-title"].textContent, /Cmdr\. Eva Shaw/);
  assert.match(app.elements["battle-attacker-panel"].innerHTML, /Concord Rifle Squad/);
  assert.match(app.elements["battle-defender-panel"].innerHTML, /Militia/);
  assert.equal(app.elements["battle-continue"].classList.contains("hidden"), true);
});

test("choosing the opposing faction swaps the two setup sides", () => {
  const app = loadApp();
  app.elements["player-faction-options"].dispatch("click", {
    target: {
      closest: () => ({ dataset: { faction: "vanguard" } })
    }
  });
  assert.equal(app.elements["setup-summary"].textContent, "Vanguard versus Concord // Solo campaign");
});

test("restarting during a battle invalidates the old session before a new campaign", () => {
  const app = loadApp();
  app.elements["start-button"].dispatch("click");
  mapClick(app, 2, 4);
  mapClick(app, 2, 4);
  assert.equal(app.elements["battle-overlay"].classList.contains("hidden"), false);
  app.elements["restart-button"].dispatch("click");
  assert.equal(app.elements["start-screen"].classList.contains("hidden"), false);
  assert.equal(app.elements["battle-overlay"].classList.contains("hidden"), true);
  app.elements["start-button"].dispatch("click");
  mapClick(app, 2, 4);
  mapClick(app, 2, 4);
  assert.equal(app.elements["battle-overlay"].classList.contains("hidden"), false);
  assert.equal((app.elements["battlefield"].innerHTML.match(/class="battle-cell/g) || []).length, 35);
});

test("standalone offline edition launches with its inline scripts", () => {
  const app = loadApp({ standalone: true });
  app.elements["start-button"].dispatch("click");
  assert.equal(app.elements["game-screen"].classList.contains("hidden"), false);
  assert.equal((app.elements["adventure-map"].innerHTML.match(/class="map-tile/g) || []).length, 96);
  assert.match(app.elements["hero-panel"].innerHTML, /Concord Union/);
});
