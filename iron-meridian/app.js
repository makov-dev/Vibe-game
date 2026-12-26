(function () {
  "use strict";

  const C = window.IronCore;
  const byId = id => document.getElementById(id);
  let state = null;
  let mode = "ai";
  let selectedFactions = { player: "concord", enemy: "vanguard" };
  let selectedTile = null;
  let currentBattle = null;
  let selectedBattleUnit = null;
  let battleCompletion = null;
  let battleBusy = false;
  let aiRunning = false;
  let mapBusy = false;
  let passAction = null;
  let toastTimer = null;
  let sessionVersion = 0;

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      "\"": "&quot;"
    })[character]);
  }

  function delay(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
  }

  function brandSvg() {
    return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="43" stroke="currentColor" stroke-width="2"/><circle cx="50" cy="50" r="31" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5"/><path d="M50 5V95M5 50H95" stroke="currentColor" stroke-width="1"/><path d="M50 17L59 41L83 50L59 59L50 83L41 59L17 50L41 41Z" fill="currentColor"/><circle cx="50" cy="50" r="7" fill="#111714" stroke="currentColor" stroke-width="2"/></svg>';
  }

  function emblemSvg(factionId) {
    if (factionId === "concord") {
      return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="43" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="34" stroke="currentColor" stroke-width="1"/><path d="M50 12L58 39L88 50L58 61L50 88L42 61L12 50L42 39Z" fill="currentColor"/><circle cx="50" cy="50" r="8" fill="#17201b"/></svg>';
    }
    if (factionId === "vanguard") {
      return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="44" stroke="currentColor" stroke-width="2"/><path d="M50 8L61 37L93 38L68 57L77 89L50 70L23 89L32 57L7 38L39 37Z" fill="currentColor"/><path d="M50 27L55 43L72 44L59 55L63 72L50 63L37 72L41 55L28 44L45 43Z" fill="#17201b"/></svg>';
    }
    if (factionId === "dominion") {
      return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 5L95 50L50 95L5 50Z" stroke="currentColor" stroke-width="3"/><path d="M50 20L80 50L50 80L20 50Z" fill="currentColor"/><path d="M50 32L68 50L50 68L32 50Z" fill="#17201b"/><circle cx="50" cy="50" r="6" fill="currentColor"/></svg>';
    }
    return brandSvg();
  }

  function unitSvg(icon) {
    const common = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (icon === "tank") {
      return '<svg ' + common + '><path d="M7 29H41V37H7Z" fill="currentColor" fill-opacity=".18"/><path d="M14 29V22H32V29M32 24H44"/><circle cx="13" cy="38" r="4" fill="#17201b"/><circle cx="25" cy="38" r="4" fill="#17201b"/><circle cx="37" cy="38" r="4" fill="#17201b"/><path d="M19 22V16H28V22"/></svg>';
    }
    if (icon === "artillery") {
      return '<svg ' + common + '><circle cx="15" cy="32" r="9" fill="currentColor" fill-opacity=".12"/><circle cx="15" cy="32" r="3"/><path d="M18 27L40 10M23 29L40 17M20 36L38 42M8 39L3 43"/><path d="M35 8L43 13" stroke-width="4"/></svg>';
    }
    if (icon === "scout") {
      return '<svg ' + common + '><circle cx="14" cy="30" r="8" fill="currentColor" fill-opacity=".12"/><circle cx="34" cy="30" r="8" fill="currentColor" fill-opacity=".12"/><path d="M20 25L24 20L28 25M22 29H26M14 12V18M34 12V18M9 15L14 18L19 15M29 15L34 18L39 15"/></svg>';
    }
    return '<svg ' + common + '><circle cx="22" cy="10" r="5" fill="currentColor" fill-opacity=".18"/><path d="M15 22L22 16L29 22L27 34H17Z" fill="currentColor" fill-opacity=".12"/><path d="M17 34L13 44M27 34L31 44M14 23L7 31M29 22L38 17M31 12L41 36M36 29L41 36"/></svg>';
  }

  function siteSvg(icon) {
    const common = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (icon === "town") {
      return '<svg ' + common + '><path d="M5 41H43M8 41V19H20V41M20 41V9H33V41M33 41V24H41V41" fill="currentColor" fill-opacity=".12"/><path d="M13 25H16M13 31H16M25 15H29M25 22H29M25 29H29M36 30H39"/></svg>';
    }
    if (icon === "credits") {
      return '<svg ' + common + '><circle cx="24" cy="24" r="17" fill="currentColor" fill-opacity=".12"/><circle cx="24" cy="24" r="12"/><path d="M29 17C27 14 19 14 19 20C19 27 30 22 30 29C30 35 21 35 18 31M24 11V37"/></svg>';
    }
    if (icon === "steel") {
      return '<svg ' + common + '><path d="M8 32L13 20H31L36 32Z" fill="currentColor" fill-opacity=".14"/><path d="M14 20L18 10H34L31 20M8 32H36L32 39H12Z"/><path d="M18 25H28"/></svg>';
    }
    return '<svg ' + common + '><path d="M24 5C19 14 11 22 11 31C11 39 17 43 24 43C31 43 37 39 37 31C37 22 29 14 24 5Z" fill="currentColor" fill-opacity=".14"/><path d="M18 32C18 36 21 38 25 38"/></svg>';
  }

  function toast(message) {
    const element = byId("toast");
    element.textContent = message;
    element.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.add("hidden"), 3200);
  }

  function factionStyle(factionId) {
    const faction = C.FACTIONS[factionId];
    return faction ? '--faction-color:' + faction.color : '';
  }

  function sideColor(side) {
    if (!state) return "#b7b49f";
    const faction = C.getFactionForSide(state, side);
    return faction ? faction.color : "#b7b49f";
  }

  function ownerName(owner) {
    if (owner === "neutral") return "Neutral";
    if (!state) return owner;
    const faction = C.getFactionForSide(state, owner);
    return faction ? faction.name : owner;
  }

  function controllerName(side) {
    if (!state) return side;
    return C.getSideLabel(state, side);
  }

  function canControlMapSide(side) {
    if (!state || state.status !== "playing" || aiRunning || mapBusy || currentBattle) return false;
    return state.turn === side && (state.mode === "hotseat" || side === "player");
  }

  function canAfford(resources, cost) {
    return resources.credits >= cost.credits && resources.steel >= cost.steel && resources.fuel >= cost.fuel;
  }

  function formatCost(cost) {
    const parts = [];
    if (cost.credits) parts.push(cost.credits + " cr");
    if (cost.steel) parts.push(cost.steel + " steel");
    if (cost.fuel) parts.push(cost.fuel + " fuel");
    return parts.join(" · ") || "Free";
  }

  function formatIncome(income) {
    const parts = [];
    if (income.credits) parts.push("+" + income.credits + " credits");
    if (income.steel) parts.push("+" + income.steel + " steel");
    if (income.fuel) parts.push("+" + income.fuel + " fuel");
    return parts.join(" · ");
  }

  function renderFactionOptions(side) {
    const container = byId(side === "player" ? "player-faction-options" : "enemy-faction-options");
    container.innerHTML = Object.values(C.FACTIONS).map(faction => {
      const selected = selectedFactions[side] === faction.id;
      return '<button type="button" class="faction-card' + (selected ? ' selected' : '') + '" data-side="' + side + '" data-faction="' + faction.id + '" style="--faction-color:' + faction.color + '" aria-pressed="' + selected + '">' +
        '<span class="faction-emblem">' + emblemSvg(faction.id) + '</span>' +
        '<span><strong>' + escapeHtml(faction.name) + '</strong><small>' + escapeHtml(faction.description) + '</small></span>' +
        '<span class="faction-bonus">' + escapeHtml(faction.bonus) + '</span>' +
        '</button>';
    }).join("");
  }

  function renderStartOptions() {
    document.querySelectorAll(".mode-button").forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    byId("player-faction-label").textContent = mode === "ai" ? "Your faction" : "Player 1 faction";
    byId("enemy-faction-label").textContent = mode === "ai" ? "AI opponent" : "Player 2 faction";
    renderFactionOptions("player");
    renderFactionOptions("enemy");
    const player = C.FACTIONS[selectedFactions.player];
    const enemy = C.FACTIONS[selectedFactions.enemy];
    byId("setup-summary").textContent = player.short + " versus " + enemy.short + " // " + (mode === "ai" ? "Solo campaign" : "Two-command hotseat");
    byId("start-button").innerHTML = (mode === "ai" ? "Begin operation" : "Begin hotseat") + ' <span>→</span>';
  }

  function setMode(nextMode) {
    mode = nextMode;
    if (selectedFactions.player === selectedFactions.enemy) {
      selectedFactions.enemy = Object.keys(C.FACTIONS).find(id => id !== selectedFactions.player);
    }
    renderStartOptions();
  }

  function selectFaction(side, factionId) {
    if (!C.FACTIONS[factionId]) return;
    const other = side === "player" ? "enemy" : "player";
    const previous = selectedFactions[side];
    if (selectedFactions[other] === factionId) selectedFactions[other] = previous;
    selectedFactions[side] = factionId;
    renderStartOptions();
  }

  function startGame() {
    sessionVersion += 1;
    state = C.createInitialState(selectedFactions.player, selectedFactions.enemy, mode);
    selectedTile = { x: state.heroes.player.x, y: state.heroes.player.y };
    currentBattle = null;
    selectedBattleUnit = null;
    battleCompletion = null;
    aiRunning = false;
    mapBusy = false;
    battleBusy = false;
    passAction = null;
    byId("start-screen").classList.add("hidden");
    byId("end-overlay").classList.add("hidden");
    byId("pass-overlay").classList.add("hidden");
    byId("battle-overlay").classList.add("hidden");
    byId("game-header").classList.remove("hidden");
    byId("game-screen").classList.remove("hidden");
    byId("header-emblem").innerHTML = brandSvg();
    renderAll();
  }

  function showStartScreen() {
    sessionVersion += 1;
    const completion = battleCompletion;
    state = null;
    currentBattle = null;
    battleCompletion = null;
    aiRunning = false;
    mapBusy = false;
    battleBusy = false;
    passAction = null;
    byId("game-header").classList.add("hidden");
    byId("game-screen").classList.add("hidden");
    byId("battle-overlay").classList.add("hidden");
    byId("pass-overlay").classList.add("hidden");
    byId("end-overlay").classList.add("hidden");
    byId("help-overlay").classList.add("hidden");
    byId("start-screen").classList.remove("hidden");
    renderStartOptions();
    if (completion) completion();
  }

  function renderHeader() {
    const activeSide = state.turn;
    const faction = C.getFactionForSide(state, activeSide);
    const resources = state.resources[activeSide];
    const ownerLabel = state.mode === "hotseat" ? controllerName(activeSide) + " stockpile" : activeSide === "player" ? "Your stockpile" : "AI stockpile";
    byId("resource-bar").innerHTML = '<span class="resource-owner" style="color:' + faction.color + '">' + escapeHtml(ownerLabel) + '</span>' +
      [["credits", "Credits", resources.credits], ["steel", "Steel", resources.steel], ["fuel", "Fuel", resources.fuel]].map(resource => {
        return '<div class="resource-item">' + siteSvg(resource[0]) + '<div><span>' + resource[1] + '</span><strong>' + resource[2] + '</strong></div></div>';
      }).join("");
    const endButton = byId("end-turn-button");
    endButton.disabled = !canControlMapSide(activeSide);
    endButton.innerHTML = aiRunning ? 'AI moving <span>···</span>' : state.mode === "hotseat" ? 'End ' + controllerName(activeSide) + ' turn <span>→</span>' : 'End turn <span>→</span>';
  }

  function armyListHtml(army, factionId) {
    if (!army.length) return '<p class="empty-note">No surviving stacks.</p>';
    return '<div class="army-list">' + army.map(stack => {
      const unit = C.UNITS[stack.unit];
      return '<div class="army-stack" style="' + factionStyle(factionId) + '">' +
        '<span class="unit-icon">' + unitSvg(unit.icon) + '</span>' +
        '<span><strong>' + escapeHtml(unit.name) + '</strong><small>' + escapeHtml(unit.role.trim()) + ' · ' + unit.attack + '/' + unit.defense + '</small></span>' +
        '<span class="stack-count">' + stack.count + '<small>UNITS</small></span>' +
        '</div>';
    }).join("") + '</div>';
  }

  function renderHeroPanel() {
    const side = state.turn;
    const hero = state.heroes[side];
    const faction = C.getFactionForSide(state, side);
    const stats = state.stats[side];
    const movementPercent = Math.max(0, hero.movement / hero.maxMovement * 100);
    byId("hero-panel").innerHTML =
      '<section class="commander-card" style="' + factionStyle(faction.id) + '">' +
        '<div class="commander-line"><span class="commander-emblem">' + emblemSvg(faction.id) + '</span><div><h2>' + escapeHtml(faction.name) + '</h2><p>' + escapeHtml(controllerName(side)) + ' // Field command</p></div></div>' +
        '<h3 class="commander-name">' + escapeHtml(hero.name) + '</h3><span class="commander-subtitle">' + escapeHtml(faction.motto) + '</span>' +
        '<div class="movement-block"><div class="movement-label"><span>Movement</span><strong>' + hero.movement + ' / ' + hero.maxMovement + ' MP</strong></div><div class="movement-track"><div class="movement-fill" style="width:' + movementPercent + '%"></div></div></div>' +
        '<div class="faction-bonus-box"><strong>Faction doctrine</strong>' + escapeHtml(faction.bonus) + '</div>' +
      '</section>' +
      '<section class="army-section"><div class="panel-label"><span>Field army</span><span>' + C.armyCount(hero.army) + ' units</span></div>' + armyListHtml(hero.army, faction.id) + '</section>' +
      '<section class="army-section"><div class="panel-label"><span>Campaign record</span><span>Day ' + state.day + '</span></div><div class="stat-grid">' +
        '<div class="stat-box"><span>Battles won</span><strong>' + stats.battlesWon + '</strong></div>' +
        '<div class="stat-box"><span>Sites taken</span><strong>' + stats.sitesCaptured + '</strong></div>' +
        '<div class="stat-box"><span>Units lost</span><strong>' + stats.unitsLost + '</strong></div>' +
        '<div class="stat-box"><span>Army power</span><strong>' + Math.round(C.armyPower(hero.army)) + '</strong></div>' +
      '</div></section>';
  }

  function tileDescription(tile, site, hero) {
    const terrain = C.TERRAIN[tile.terrain];
    let label = String.fromCharCode(65 + tile.x) + (tile.y + 1) + ', ' + terrain.name;
    if (site) label += ', ' + site.name + ', ' + ownerName(site.owner);
    if (hero) label += ', ' + hero.name;
    return label;
  }

  function renderMap() {
    const activeSide = state.turn;
    const faction = C.getFactionForSide(state, activeSide);
    const reachable = canControlMapSide(activeSide) ? C.getReachableTiles(state, activeSide) : [];
    const reachableKeys = new Set(reachable.map(tile => tile.x + ',' + tile.y));
    byId("map-kicker").textContent = 'DAY ' + state.day + ' // ' + (state.mode === "hotseat" ? "HOTSEAT THEATER" : "SOLO THEATER");
    byId("map-title").textContent = faction.short + ' operation map';
    byId("turn-badge").style.setProperty('--faction-color', faction.color);
    byId("turn-badge").innerHTML = '<span class="active-dot"></span>' + escapeHtml(controllerName(activeSide)) + ' turn';
    byId("map-instruction").textContent = aiRunning ? 'Enemy command is issuing orders…' : canControlMapSide(activeSide) ? 'Select a highlighted destination, then confirm in Orders or select it again.' : 'Please wait for the active commander.';
    byId("adventure-map").innerHTML = state.map.tiles.map(tile => {
      const terrain = C.TERRAIN[tile.terrain];
      const site = C.getSiteAt(state, tile.x, tile.y);
      const hero = C.getHeroAt(state, tile.x, tile.y);
      const key = tile.x + ',' + tile.y;
      const isReachable = reachableKeys.has(key);
      const selected = selectedTile && selectedTile.x === tile.x && selectedTile.y === tile.y;
      const encounter = isReachable && ((site && site.owner !== activeSide) || (hero && hero.side !== activeSide));
      const classes = ['map-tile', 'terrain-' + terrain.id, isReachable ? 'reachable' : '', selected ? 'selected' : '', encounter ? 'encounter-tile' : ''].filter(Boolean).join(' ');
      let content = '';
      if (site) {
        content += '<span class="site-marker owner-' + site.owner + '" title="' + escapeHtml(site.name) + '">' + siteSvg(C.SITE_TYPES[site.type].icon) + (C.armyCount(site.guard) ? '<i class="site-guard-dot"></i>' : '') + '</span>';
      }
      if (hero) {
        const heroFaction = C.getFactionForSide(state, hero.side);
        const markerLabel = state.mode === "hotseat" ? (hero.side === "player" ? '1' : '2') : (hero.side === "player" ? 'Y' : 'A');
        content += '<span class="hero-marker ' + hero.side + '" style="--hero-color:' + heroFaction.color + '" title="' + escapeHtml(hero.name) + '"><span>' + markerLabel + '</span></span>';
      }
      content += '<span class="tile-coordinates">' + String.fromCharCode(65 + tile.x) + (tile.y + 1) + '</span>';
      return '<button type="button" class="' + classes + '" data-x="' + tile.x + '" data-y="' + tile.y + '" role="gridcell" aria-label="' + escapeHtml(tileDescription(tile, site, hero)) + '">' + content + '</button>';
    }).join('');
    byId("log-day").textContent = 'DAY ' + state.day;
  }

  function renderLog() {
    const entries = state.log.slice(-7).reverse();
    byId("event-log").innerHTML = entries.map(entry => {
      return '<div class="dispatch ' + entry.type + '"><span class="dispatch-day">D' + entry.day + '</span><span>' + escapeHtml(entry.text) + '</span></div>';
    }).join('');
  }

  function guardHtml(site) {
    if (!C.armyCount(site.guard)) return '<p class="empty-note">No garrison. An entering hero can capture this site.</p>';
    return '<ul class="guard-list">' + site.guard.map(stack => '<li>' + stack.count + ' × ' + escapeHtml(C.UNITS[stack.unit].name) + '</li>').join('') + '</ul>';
  }

  function renderContext() {
    const activeSide = state.turn;
    const hero = state.heroes[activeSide];
    const faction = C.getFactionForSide(state, activeSide);
    const reachable = canControlMapSide(activeSide) ? C.getReachableTiles(state, activeSide) : [];
    if (!selectedTile) selectedTile = { x: hero.x, y: hero.y };
    const tile = C.getTile(state, selectedTile.x, selectedTile.y);
    const site = C.getSiteAt(state, selectedTile.x, selectedTile.y);
    const visibleHero = C.getHeroAt(state, selectedTile.x, selectedTile.y);
    const route = reachable.find(option => option.x === selectedTile.x && option.y === selectedTile.y);
    const terrain = C.TERRAIN[tile.terrain];
    const sections = [];
    let title = terrain.name;
    let subtitle = Number.isFinite(terrain.cost) ? 'Movement cost: ' + terrain.cost + ' MP per tile.' : 'Impassable without a road bridge.';
    if (site) {
      title = site.name;
      subtitle = C.SITE_TYPES[site.type].name + ' // ' + String.fromCharCode(65 + site.x) + (site.y + 1);
    } else if (visibleHero) {
      title = visibleHero.name;
      subtitle = C.getFactionForSide(state, visibleHero.side).name + ' field hero';
    }
    let ownerLine = '';
    if (site) {
      ownerLine = '<div class="site-owner-line" style="--owner-color:' + (site.owner === 'neutral' ? '#b7b49f' : sideColor(site.owner)) + '"><span class="owner-dot"></span>' + escapeHtml(ownerName(site.owner)) + (site.hq ? ' // Original command' : '') + '</div>';
    }
    sections.push('<section class="context-section"><span class="eyebrow">Tile ' + String.fromCharCode(65 + tile.x) + (tile.y + 1) + ' // ' + terrain.name + '</span><h3 class="context-title">' + escapeHtml(title) + '</h3><p class="context-subtitle">' + escapeHtml(subtitle) + '</p>' + ownerLine +
      '<div class="stat-grid"><div class="stat-box"><span>Move cost</span><strong>' + (Number.isFinite(terrain.cost) ? terrain.cost + ' MP' : 'Blocked') + '</strong></div><div class="stat-box"><span>Army power</span><strong>' + (visibleHero ? Math.round(C.armyPower(visibleHero.army)) : site ? Math.round(C.armyPower(site.guard)) : '—') + '</strong></div></div>' +
      (site ? '<p class="income-line">' + escapeHtml(formatIncome(C.SITE_TYPES[site.type].income)) + ' / turn</p>' : '') +
      '</section>');

    if (site && C.armyCount(site.guard) && site.owner !== activeSide) {
      sections.push('<section class="context-section"><div class="panel-label"><span>Defending garrison</span><span>' + C.armyCount(site.guard) + ' units</span></div>' + guardHtml(site) + '</section>');
    }
    if (visibleHero && visibleHero.side !== activeSide) {
      sections.push('<section class="context-section"><div class="panel-label"><span>Opposing field army</span><span>' + C.armyCount(visibleHero.army) + ' units</span></div>' + armyListHtml(visibleHero.army, visibleHero.faction) + '</section>');
    }

    sections.push('<section class="context-section"><div class="panel-label"><span>Orders</span><span>' + hero.movement + ' MP available</span></div>' +
      (route ? '<button type="button" class="order-button" data-action="move">Confirm move to ' + String.fromCharCode(65 + route.x) + (route.y + 1) + ' // ' + route.cost + ' MP</button><p class="empty-note">Select the destination again or use this order to confirm.</p>' : '<p class="empty-note">' + (canControlMapSide(activeSide) ? 'Choose a highlighted map tile. Hover or select any tile to inspect its garrison and income.' : 'Orders are locked until this commander’s turn.') + '</p>') +
      '</section>');

    const currentSite = C.getSiteAt(state, hero.x, hero.y);
    if (currentSite && currentSite.type === 'town' && currentSite.owner === activeSide) {
      const resources = state.resources[activeSide];
      sections.push('<section class="context-section"><div class="panel-label"><span>Recruitment // ' + escapeHtml(currentSite.name) + '</span><span>' + hero.army.length + '/5 stacks</span></div><div class="recruit-list">' + faction.units.map(unitId => {
        const unit = C.UNITS[unitId];
        const affordable = canAfford(resources, unit.cost);
        const disabled = !canControlMapSide(activeSide) || !affordable;
        return '<div class="recruit-item" style="' + factionStyle(faction.id) + '"><span class="unit-icon">' + unitSvg(unit.icon) + '</span><div class="recruit-info"><strong>' + escapeHtml(unit.name) + ' +' + unit.packSize + '</strong><small>' + escapeHtml(unit.role.trim()) + ' · RNG ' + unit.range + ' · MOV ' + unit.movement + '</small></div><div class="recruit-buy"><span class="cost-line">' + escapeHtml(formatCost(unit.cost)) + '</span><button type="button" class="small-button" data-recruit="' + unitId + '"' + (disabled ? ' disabled' : '') + '>Recruit</button></div></div>';
      }).join('') + '</div></section>');
    } else {
      sections.push('<section class="context-section"><div class="panel-label"><span>Recruitment</span><span>Town required</span></div><p class="empty-note">Move ' + escapeHtml(hero.name) + ' onto a friendly command town to recruit reinforcements.</p></section>');
    }
    byId("context-panel").innerHTML = sections.join('');
  }

  function showEndScreen() {
    if (!state || state.status !== 'finished' || currentBattle) return;
    const winner = state.winner;
    const faction = C.getFactionForSide(state, winner);
    const stats = state.stats[winner];
    byId('end-title').textContent = state.mode === 'ai' ? (winner === 'player' ? 'Victory' : 'Defeat') : controllerName(winner) + ' victory';
    byId('end-text').textContent = faction.name + ' controls the meridian after ' + state.day + ' days. ' + (state.mode === 'ai' && winner === 'enemy' ? 'The AI command has broken your operation.' : 'The opposing command can no longer contest the theater.');
    byId('end-emblem').innerHTML = emblemSvg(faction.id);
    byId('end-emblem').style.color = faction.color;
    byId('end-stats').innerHTML = '<div class="end-stat"><strong>' + stats.battlesWon + '</strong><span>Battles won</span></div><div class="end-stat"><strong>' + stats.sitesCaptured + '</strong><span>Sites captured</span></div><div class="end-stat"><strong>' + stats.unitsLost + '</strong><span>Units lost</span></div>';
    byId('end-overlay').classList.remove('hidden');
  }

  function renderAll() {
    if (!state) return;
    renderHeader();
    renderHeroPanel();
    renderMap();
    renderContext();
    renderLog();
    showEndScreen();
  }

  function handleMapSelection(x, y) {
    if (!canControlMapSide(state.turn)) {
      if (state.status === 'playing') toast(aiRunning ? 'The AI is currently moving.' : 'Wait for the active commander.');
      return;
    }
    const reachable = C.getReachableTiles(state, state.turn);
    const route = reachable.find(tile => tile.x === x && tile.y === y);
    if (route && selectedTile && selectedTile.x === x && selectedTile.y === y) {
      confirmMove();
      return;
    }
    selectedTile = { x, y };
    renderMap();
    renderContext();
  }

  async function confirmMove() {
    if (!state || !canControlMapSide(state.turn) || !selectedTile) return;
    const version = sessionVersion;
    const side = state.turn;
    const result = C.moveHero(state, side, selectedTile.x, selectedTile.y);
    if (!result.ok) {
      toast(result.error);
      return;
    }
    mapBusy = true;
    selectedTile = { x: state.heroes[side].x, y: state.heroes[side].y };
    renderAll();
    if (result.captured.length) toast('Site captured: ' + result.captured.map(id => C.getSite(state, id).name).join(', '));
    if (result.encounter) await resolveEncounter(result.encounter);
    if (version !== sessionVersion) return;
    mapBusy = false;
    renderAll();
  }

  function recruit(unitId) {
    if (!canControlMapSide(state.turn)) return;
    const result = C.recruitUnit(state, state.turn, unitId);
    if (!result.ok) {
      toast(result.error);
      return;
    }
    toast('Recruited ' + result.count + ' × ' + C.UNITS[unitId].name + '.');
    renderAll();
  }

  function endTurn() {
    if (!canControlMapSide(state.turn)) return;
    const result = C.advanceTurn(state);
    if (!result.ok) return;
    selectedTile = { x: state.heroes[state.turn].x, y: state.heroes[state.turn].y };
    renderAll();
    if (state.mode === 'ai' && state.turn === 'enemy') {
      runAiTurn();
    } else if (state.mode === 'hotseat') {
      showCampaignPass();
    }
  }

  function showCampaignPass() {
    const side = state.turn;
    const faction = C.getFactionForSide(state, side);
    byId('pass-title').textContent = controllerName(side) + ', take command';
    byId('pass-text').textContent = 'Pass the device to ' + controllerName(side) + ' (' + faction.name + '). The operation map is ready for day ' + state.day + '.';
    byId('pass-emblem').innerHTML = emblemSvg(faction.id);
    byId('pass-emblem').style.color = faction.color;
    passAction = () => {
      selectedTile = { x: state.heroes[side].x, y: state.heroes[side].y };
      renderAll();
    };
    byId('pass-overlay').classList.remove('hidden');
  }

  async function runAiTurn() {
    if (aiRunning || !state || state.mode !== 'ai') return;
    const version = sessionVersion;
    aiRunning = true;
    renderAll();
    await delay(450);
    if (version !== sessionVersion) return;
    let actions = 0;
    while (version === sessionVersion && state && state.status === 'playing' && state.turn === 'enemy' && actions < 6) {
      const target = C.chooseAiTarget(state, 'enemy');
      if (!target) break;
      const result = C.moveHero(state, 'enemy', target.x, target.y);
      if (!result.ok) break;
      actions += 1;
      selectedTile = { x: state.heroes.enemy.x, y: state.heroes.enemy.y };
      renderAll();
      await delay(360);
      if (version !== sessionVersion) return;
      if (result.encounter) {
        await resolveEncounter(result.encounter);
        if (version !== sessionVersion) return;
        break;
      }
      if (state.status !== 'playing' || state.heroes.enemy.movement <= 0) break;
    }
    await delay(250);
    if (version !== sessionVersion) return;
    if (state && state.status === 'playing' && state.turn === 'enemy') C.advanceTurn(state);
    aiRunning = false;
    if (state) {
      selectedTile = { x: state.heroes[state.turn].x, y: state.heroes[state.turn].y };
      renderAll();
    }
  }

  function battleCampaignSide(battleSide) {
    if (!currentBattle) return null;
    return battleSide === 'attacker' ? currentBattle.attackerSide : currentBattle.defenderSide;
  }

  function battleSideColor(battleSide) {
    const campaignSide = battleCampaignSide(battleSide);
    return campaignSide === 'neutral' ? '#b7b49f' : sideColor(campaignSide);
  }

  function battleSideName(battleSide) {
    return battleSide === 'attacker' ? currentBattle.attackerName : currentBattle.defenderName;
  }

  function battleControllerName(battleSide) {
    const campaignSide = battleCampaignSide(battleSide);
    if (campaignSide === 'neutral') return 'Neutral garrison';
    if (currentBattle.mode === 'hotseat') return controllerName(campaignSide);
    return currentBattle.humanSide === battleSide ? 'Your command' : 'AI command';
  }

  function canControlBattleSide(battleSide) {
    if (!currentBattle || currentBattle.status !== 'active' || battleBusy) return false;
    if (currentBattle.activeSide !== battleSide) return false;
    return currentBattle.humanSide === 'both' || currentBattle.humanSide === battleSide;
  }

  function resolveEncounter(encounter) {
    const version = sessionVersion;
    const battle = C.createBattle(state, encounter);
    if (!battle.humanSide) {
      return new Promise(resolve => {
        setTimeout(() => {
          if (state && version === sessionVersion) {
            C.autoResolveBattle(battle);
            C.applyBattleResult(state, battle);
            renderAll();
          }
          resolve();
        }, 420);
      });
    }
    return new Promise(resolve => {
      currentBattle = battle;
      selectedBattleUnit = null;
      battleBusy = false;
      battleCompletion = resolve;
      byId('battle-overlay').classList.remove('hidden');
      renderBattle();
      runAiBattleIfNeeded();
    });
  }

  function renderBattleSidePanel(battleSide) {
    const units = currentBattle.units.filter(unit => unit.side === battleSide);
    const color = battleSideColor(battleSide);
    const active = currentBattle.activeSide === battleSide && currentBattle.status === 'active';
    return '<div class="battle-side-heading" style="--side-color:' + color + '"><span>' + escapeHtml(battleControllerName(battleSide)) + ' // ' + battleSide + '</span><strong>' + escapeHtml(battleSideName(battleSide)) + '</strong></div>' +
      '<div class="battle-stack-list">' + units.map(unit => {
        const stats = C.UNITS[unit.unit];
        return '<div class="battle-stack' + (unit.totalHp <= 0 ? ' destroyed' : '') + '" style="--faction-color:' + color + '"><span class="unit-icon">' + unitSvg(stats.icon) + '</span><span><strong>' + escapeHtml(unit.name) + '</strong><small>' + Math.max(0, unit.totalHp) + '/' + unit.maxTotalHp + ' HP · RNG ' + stats.range + '</small></span><span class="stack-count">' + unit.count + '</span></div>';
      }).join('') + '</div>';
  }

  function renderBattle() {
    if (!currentBattle) return;
    const battle = currentBattle;
    byId('battle-title').textContent = battle.attackerName + ' vs ' + battle.defenderName;
    byId('battle-round').textContent = battle.round;
    const activeCampaignSide = battleCampaignSide(battle.activeSide);
    const phaseColor = battleSideColor(battle.activeSide);
    byId('battle-phase').style.setProperty('--phase-color', phaseColor);
    byId('battle-phase').textContent = (battle.mode === 'hotseat' && activeCampaignSide !== 'neutral' ? controllerName(activeCampaignSide) + ' // ' : battle.humanSide === battle.activeSide ? 'Your command // ' : 'AI command // ') + battle.activeSide + ' phase';
    const attackerPanel = byId('battle-attacker-panel');
    const defenderPanel = byId('battle-defender-panel');
    attackerPanel.style.setProperty('--side-color', battleSideColor('attacker'));
    defenderPanel.style.setProperty('--side-color', battleSideColor('defender'));
    attackerPanel.classList.toggle('active-side', battle.activeSide === 'attacker' && battle.status === 'active');
    defenderPanel.classList.toggle('active-side', battle.activeSide === 'defender' && battle.status === 'active');
    attackerPanel.innerHTML = renderBattleSidePanel('attacker');
    defenderPanel.innerHTML = renderBattleSidePanel('defender');

    const selected = selectedBattleUnit ? C.getBattleUnit(battle, selectedBattleUnit) : null;
    const reachable = selected && canControlBattleSide(selected.side) ? C.getBattleReachable(battle, selected.id) : [];
    const targets = selected && canControlBattleSide(selected.side) ? C.getAttackableTargets(battle, selected.id) : [];
    const reachableKeys = new Set(reachable.map(tile => tile.x + ',' + tile.y));
    const targetKeys = new Set(targets.map(unit => unit.x + ',' + unit.y));
    const cells = [];
    for (let y = 0; y < battle.rows; y += 1) {
      for (let x = 0; x < battle.cols; x += 1) {
        const unit = C.getBattleUnitAt(battle, x, y);
        const obstacle = battle.obstacles.some(cell => cell.x === x && cell.y === y);
        const key = x + ',' + y;
        const classes = ['battle-cell', obstacle ? 'obstacle' : '', reachableKeys.has(key) ? 'reachable' : '', targetKeys.has(key) ? 'targetable' : ''].filter(Boolean).join(' ');
        let content = '';
        let label = String.fromCharCode(65 + x) + (y + 1);
        if (unit) {
          const stats = C.UNITS[unit.unit];
          const color = battleSideColor(unit.side);
          const unitClasses = ['battle-unit', unit.side, selectedBattleUnit === unit.id ? 'selected' : '', unit.acted ? 'acted' : ''].filter(Boolean).join(' ');
          content = '<span class="' + unitClasses + '" style="--unit-color:' + color + '">' + unitSvg(stats.icon) + '<span class="battle-unit-count">' + unit.count + '</span><span class="hp-track"><span class="hp-fill" style="display:block;width:' + Math.max(0, unit.totalHp / unit.maxTotalHp * 100) + '%"></span></span></span>';
          label += ', ' + unit.name + ', ' + unit.count + ' units, ' + unit.totalHp + ' HP';
        }
        cells.push('<button type="button" class="' + classes + '" data-x="' + x + '" data-y="' + y + '"' + (unit ? ' data-unit-id="' + unit.id + '"' : '') + ' role="gridcell" aria-label="' + escapeHtml(label) + '">' + content + '</button>');
      }
    }
    byId('battlefield').innerHTML = cells.join('');

    let message = 'Select a stack for the active phase. Blue tiles are movement; red stacks are valid targets.';
    if (battle.status === 'finished') message = (battle.winner === 'attacker' ? battle.attackerName : battle.defenderName) + ' controls the field. Return to the campaign to apply casualties and capture orders.';
    else if (battleBusy || (battle.humanSide !== 'both' && battle.humanSide !== battle.activeSide)) message = 'AI command is calculating its battle phase…';
    else if (selected) message = selected.name + ' // ' + selected.count + ' units // ' + selected.totalHp + ' HP. ' + (selected.moved ? 'Movement spent; choose a target or hold position.' : 'Move to a blue tile, attack a red stack, or hold position.');
    byId('battle-message').textContent = message;
    byId('battle-log').innerHTML = battle.log.slice(-7).reverse().map(entry => '<div><strong>R' + entry.round + ':</strong> ' + escapeHtml(entry.text) + '</div>').join('');

    const finished = battle.status === 'finished';
    byId('battle-continue').classList.toggle('hidden', !finished);
    byId('battle-wait').classList.toggle('hidden', finished);
    byId('battle-end-phase').classList.toggle('hidden', finished);
    byId('battle-wait').disabled = !selected || !canControlBattleSide(selected.side) || selected.acted;
    byId('battle-end-phase').disabled = !canControlBattleSide(battle.activeSide);
    byId('battle-end-phase').innerHTML = (battle.mode === 'hotseat' ? 'End ' + battle.activeSide + ' phase' : 'End phase') + ' <span>→</span>';
  }

  function handleBattleCell(x, y) {
    const battle = currentBattle;
    if (!battle || battle.status !== 'active' || battleBusy || !canControlBattleSide(battle.activeSide)) return;
    const unit = C.getBattleUnitAt(battle, x, y);
    const selected = selectedBattleUnit ? C.getBattleUnit(battle, selectedBattleUnit) : null;
    if (unit && unit.side === battle.activeSide) {
      selectedBattleUnit = unit.id;
      renderBattle();
      return;
    }
    if (!selected) {
      toast(unit ? 'Select one of your active stacks first.' : 'Select an active stack first.');
      return;
    }
    if (unit && unit.side !== selected.side) {
      const result = C.attackBattleUnit(battle, selected.id, unit.id);
      if (!result.ok) toast(result.error);
      selectedBattleUnit = null;
      renderBattle();
      return;
    }
    if (!unit) {
      const result = C.moveBattleUnit(battle, selected.id, x, y);
      if (!result.ok) toast(result.error);
      renderBattle();
    }
  }

  function holdBattleUnit() {
    if (!currentBattle || !selectedBattleUnit) return;
    const result = C.waitBattleUnit(currentBattle, selectedBattleUnit);
    if (!result.ok) toast(result.error);
    selectedBattleUnit = null;
    renderBattle();
  }

  function endBattlePhase() {
    const battle = currentBattle;
    if (!battle || !canControlBattleSide(battle.activeSide)) return;
    selectedBattleUnit = null;
    C.completeBattlePhase(battle);
    renderBattle();
    if (battle.status !== 'active') return;
    if (battle.mode === 'hotseat' && battle.humanSide === 'both') showBattlePass();
    else runAiBattleIfNeeded();
  }

  function showBattlePass() {
    const battle = currentBattle;
    const battleSide = battle.activeSide;
    const campaignSide = battleCampaignSide(battleSide);
    const faction = C.getFactionForSide(state, campaignSide);
    byId('pass-title').textContent = controllerName(campaignSide) + ', take the battle';
    byId('pass-text').textContent = 'Pass the device for the ' + battleSide + ' phase in round ' + battle.round + '. ' + battleSideName(battleSide) + ' is ready for orders.';
    byId('pass-emblem').innerHTML = faction ? emblemSvg(faction.id) : brandSvg();
    byId('pass-emblem').style.color = battleSideColor(battleSide);
    passAction = () => renderBattle();
    byId('pass-overlay').classList.remove('hidden');
  }

  function runAiBattleIfNeeded() {
    const battle = currentBattle;
    if (!battle || battle.status !== 'active' || battle.humanSide === 'both' || battle.humanSide === battle.activeSide || battleBusy) return;
    const version = sessionVersion;
    battleBusy = true;
    renderBattle();
    setTimeout(() => {
      if (version !== sessionVersion) return;
      if (currentBattle !== battle) {
        if (!currentBattle) battleBusy = false;
        return;
      }
      if (battle.status !== 'active') return;
      C.runBattleAiPhase(battle, battle.activeSide);
      if (battle.status === 'active') C.completeBattlePhase(battle);
      battleBusy = false;
      renderBattle();
    }, 520);
  }

  function continueAfterBattle() {
    const battle = currentBattle;
    if (!battle || battle.status !== 'finished') return;
    C.applyBattleResult(state, battle);
    currentBattle = null;
    selectedBattleUnit = null;
    battleBusy = false;
    byId('battle-overlay').classList.add('hidden');
    const completion = battleCompletion;
    battleCompletion = null;
    renderAll();
    if (completion) completion();
  }

  function openHelp() {
    byId('help-overlay').classList.remove('hidden');
  }

  function closeHelp() {
    byId('help-overlay').classList.add('hidden');
  }

  function bindEvents() {
    document.querySelectorAll('.mode-button').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
    byId('player-faction-options').addEventListener('click', event => {
      const button = event.target.closest('[data-faction]');
      if (button) selectFaction('player', button.dataset.faction);
    });
    byId('enemy-faction-options').addEventListener('click', event => {
      const button = event.target.closest('[data-faction]');
      if (button) selectFaction('enemy', button.dataset.faction);
    });
    byId('start-button').addEventListener('click', startGame);
    byId('how-to-start').addEventListener('click', openHelp);
    byId('help-button').addEventListener('click', openHelp);
    byId('help-close').addEventListener('click', closeHelp);
    byId('help-done').addEventListener('click', closeHelp);
    byId('help-overlay').addEventListener('click', event => {
      if (event.target === byId('help-overlay')) closeHelp();
    });
    byId('restart-button').addEventListener('click', () => {
      if (window.confirm('Restart and return to faction selection?')) showStartScreen();
    });
    byId('end-restart').addEventListener('click', showStartScreen);
    byId('end-turn-button').addEventListener('click', endTurn);
    byId('adventure-map').addEventListener('click', event => {
      const tile = event.target.closest('[data-x][data-y]');
      if (tile) handleMapSelection(Number(tile.dataset.x), Number(tile.dataset.y));
    });
    byId('context-panel').addEventListener('click', event => {
      const move = event.target.closest('[data-action="move"]');
      if (move) confirmMove();
      const recruitButton = event.target.closest('[data-recruit]');
      if (recruitButton) recruit(recruitButton.dataset.recruit);
    });
    byId('battlefield').addEventListener('click', event => {
      const cell = event.target.closest('[data-x][data-y]');
      if (cell) handleBattleCell(Number(cell.dataset.x), Number(cell.dataset.y));
    });
    byId('battle-wait').addEventListener('click', holdBattleUnit);
    byId('battle-end-phase').addEventListener('click', endBattlePhase);
    byId('battle-continue').addEventListener('click', continueAfterBattle);
    byId('pass-continue').addEventListener('click', () => {
      byId('pass-overlay').classList.add('hidden');
      const action = passAction;
      passAction = null;
      if (action) action();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !byId('help-overlay').classList.contains('hidden')) closeHelp();
    });
  }

  function init() {
    byId('start-emblem').innerHTML = brandSvg();
    bindEvents();
    renderStartOptions();
  }

  init();
})();
