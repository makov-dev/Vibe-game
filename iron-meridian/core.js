(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IronCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FACTIONS = {
    concord: {
      id: "concord",
      name: "Concord Union",
      short: "Concord",
      color: "#69a9d8",
      dark: "#244d68",
      motto: "Hold the line. Open the road.",
      description: "Balanced combined-arms forces with exceptional strategic mobility.",
      bonus: "Field Logistics: +1 movement each turn.",
      heroNames: ["Cmdr. Eva Shaw", "Gen. Marcus Hale"],
      units: ["concordRifles", "chargerTank", "longbowGun", "pathfinders"]
    },
    vanguard: {
      id: "vanguard",
      name: "Vanguard Directorate",
      short: "Vanguard",
      color: "#d36b62",
      dark: "#682f2d",
      motto: "Break their line. Hold the breach.",
      description: "Hard-hitting infantry and armor built for relentless offensives.",
      bonus: "Relentless Offensive: +15% damage dealt in battle.",
      heroNames: ["Director Anya Voss", "Marshal Darian Krell"],
      units: ["vanguardRifles", "vanguardTank", "salvoBattery", "vanguardScouts"]
    },
    dominion: {
      id: "dominion",
      name: "Iron Dominion",
      short: "Dominion",
      color: "#c5a55a",
      dark: "#5c4c25",
      motto: "Steel endures.",
      description: "Durable professionals and advanced weapons built to hold ground.",
      bonus: "Armored Doctrine: takes 15% less damage in battle.",
      heroNames: ["Warden Lena Kade", "Marshal Dain Rokar"],
      units: ["dominionSentinels", "bastionTank", "aegisBattery", "dominionOutriders"]
    }
  };

  const UNITS = {
    concordRifles: { name: "Concord Rifle Squad", role: "Line infantry", hp: 10, attack: 5, defense: 5, damage: 3, range: 1, movement: 3, packSize: 5, cost: { credits: 100, steel: 0, fuel: 0 }, icon: "infantry" },
    chargerTank: { name: "Concord Charger Tank", role: "Medium armor", hp: 30, attack: 8, defense: 8, damage: 7, range: 1, movement: 4, packSize: 2, cost: { credits: 240, steel: 3, fuel: 1 }, icon: "tank" },
    longbowGun: { name: "Longbow Field Gun", role: "Artillery", hp: 12, attack: 7, defense: 3, damage: 6, range: 3, movement: 2, packSize: 2, cost: { credits: 200, steel: 2, fuel: 1 }, icon: "artillery" },
    pathfinders: { name: "Pathfinder Team", role: "Reconnaissance", hp: 8, attack: 6, defense: 3, damage: 2, range: 1, movement: 5, packSize: 4, cost: { credits: 90, steel: 0, fuel: 0 }, icon: "scout" },
    vanguardRifles: { name: "Vanguard Rifle Squad", role: "Line infantry", hp: 10, attack: 5, defense: 5, damage: 3, range: 1, movement: 3, packSize: 5, cost: { credits: 100, steel: 0, fuel: 0 }, icon: "infantry" },
    vanguardTank: { name: "Vanguard Medium Tank", role: "Medium armor", hp: 30, attack: 9, defense: 7, damage: 7, range: 1, movement: 4, packSize: 2, cost: { credits: 240, steel: 3, fuel: 1 }, icon: "tank" },
    salvoBattery: { name: "Salvo Rocket Battery", role: "Rocket artillery", hp: 12, attack: 8, defense: 3, damage: 5, range: 4, movement: 2, packSize: 2, cost: { credits: 220, steel: 2, fuel: 1 }, icon: "artillery" },
    vanguardScouts: { name: "Vanguard Recon Patrol", role: "Reconnaissance", hp: 8, attack: 6, defense: 3, damage: 2, range: 1, movement: 5, packSize: 4, cost: { credits: 90, steel: 0, fuel: 0 }, icon: "scout" },
    dominionSentinels: { name: "Dominion Sentinel Squad", role: "Line infantry", hp: 12, attack: 5, defense: 6, damage: 3, range: 1, movement: 3, packSize: 5, cost: { credits: 110, steel: 0, fuel: 0 }, icon: "infantry" },
    bastionTank: { name: "Bastion Heavy Tank", role: "Heavy armor", hp: 34, attack: 8, defense: 9, damage: 7, range: 1, movement: 4, packSize: 2, cost: { credits: 250, steel: 3, fuel: 1 }, icon: "tank" },
    aegisBattery: { name: "Aegis Gun Battery", role: "Dual-purpose gun", hp: 14, attack: 7, defense: 5, damage: 5, range: 2, movement: 2, packSize: 2, cost: { credits: 210, steel: 2, fuel: 1 }, icon: "artillery" },
    dominionOutriders: { name: "Dominion Outrider Team", role: "Reconnaissance", hp: 9, attack: 6, defense: 4, damage: 2, range: 1, movement: 5, packSize: 4, cost: { credits: 90, steel: 0, fuel: 0 }, icon: "scout" },
    militia: { name: "Militia", role: "Garrison infantry", hp: 10, attack: 4, defense: 4, damage: 3, range: 1, movement: 3, packSize: 5, cost: { credits: 0, steel: 0, fuel: 0 }, icon: "infantry" },
    armoredCar: { name: "Armored Car", role: "Garrison armor", hp: 20, attack: 6, defense: 6, damage: 5, range: 1, movement: 4, packSize: 2, cost: { credits: 0, steel: 0, fuel: 0 }, icon: "tank" },
    neutralGun: { name: "Field Artillery", role: "Garrison artillery", hp: 12, attack: 6, defense: 3, damage: 5, range: 3, movement: 2, packSize: 2, cost: { credits: 0, steel: 0, fuel: 0 }, icon: "artillery" }
  };

  const MAP_ROWS = [
    "ppfphwwppfpp",
    "pffppwwpppfp",
    "pfpprrrrppfp",
    "pphfpwwpfppp",
    "fppphwwpppfp",
    "ppfprrrrpfpp",
    "pphppwwppppf",
    "fppfpwwpfppp"
  ];

  const TERRAIN = {
    p: { id: "plains", name: "Plains", cost: 1 },
    f: { id: "forest", name: "Forest", cost: 2 },
    h: { id: "hills", name: "Hills", cost: 2 },
    r: { id: "road", name: "Road", cost: 1 },
    w: { id: "water", name: "River", cost: Infinity }
  };

  const SITE_TYPES = {
    town: { name: "Command town", income: { credits: 150, steel: 2, fuel: 1 }, icon: "town" },
    credits: { name: "Credit depot", income: { credits: 100, steel: 0, fuel: 0 }, icon: "credits" },
    steel: { name: "Steel works", income: { credits: 0, steel: 3, fuel: 0 }, icon: "steel" },
    fuel: { name: "Fuel refinery", income: { credits: 0, steel: 0, fuel: 2 }, icon: "fuel" }
  };

  const STARTING_RESOURCES = { credits: 600, steel: 12, fuel: 8 };
  const MAX_ARMY_STACKS = 5;
  const BATTLE_COLS = 7;
  const BATTLE_ROWS = 5;

  function otherSide(side) {
    return side === "player" ? "enemy" : "player";
  }

  function otherBattleSide(side) {
    return side === "attacker" ? "defender" : "attacker";
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function hashString(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function copyResources(resources) {
    return { credits: resources.credits, steel: resources.steel, fuel: resources.fuel };
  }

  function cloneArmy(army) {
    return army.filter(stack => stack.count > 0).map(stack => ({ unit: stack.unit, count: stack.count }));
  }

  function armyCount(army) {
    return (army || []).reduce((total, stack) => total + Math.max(0, stack.count), 0);
  }

  function armyPower(army) {
    return (army || []).reduce((total, stack) => {
      const unit = UNITS[stack.unit];
      if (!unit) return total;
      return total + stack.count * (unit.attack + unit.defense + unit.damage * 2 + unit.hp / 5);
    }, 0);
  }

  function makeArmy(specs) {
    const army = [];
    specs.forEach(spec => {
      const unitId = Array.isArray(spec) ? spec[0] : spec.unit;
      const count = Array.isArray(spec) ? spec[1] : spec.count;
      if (!UNITS[unitId] || count <= 0) throw new Error("Invalid army stack: " + unitId);
      const existing = army.find(stack => stack.unit === unitId);
      if (existing) existing.count += count;
      else army.push({ unit: unitId, count });
    });
    return army;
  }

  function startingArmy(factionId) {
    const units = FACTIONS[factionId].units;
    return makeArmy([[units[0], 10], [units[1], 3], [units[2], 2]]);
  }

  function garrisonArmy(factionId) {
    const units = FACTIONS[factionId].units;
    return makeArmy([[units[0], 6], [units[1], 2]]);
  }

  function createHero(side, factionId, x, y, nameIndex) {
    const maxMovement = 8 + (factionId === "concord" ? 1 : 0);
    return {
      side,
      faction: factionId,
      name: FACTIONS[factionId].heroNames[nameIndex],
      x,
      y,
      movement: maxMovement,
      maxMovement,
      alive: true,
      army: startingArmy(factionId)
    };
  }

  function createSite(id, type, name, x, y, owner, guard, extra) {
    return Object.assign({
      id,
      type,
      name,
      x,
      y,
      owner,
      originalOwner: owner,
      guard: cloneArmy(guard || []),
      hq: false
    }, extra || {});
  }

  function createInitialState(playerFaction, enemyFaction, mode) {
    if (!FACTIONS[playerFaction] || !FACTIONS[enemyFaction]) throw new Error("Unknown faction");
    if (playerFaction === enemyFaction) throw new Error("Choose two different factions");
    const gameMode = mode || "ai";
    if (!["ai", "hotseat"].includes(gameMode)) throw new Error("Unknown game mode");
    const tiles = [];
    MAP_ROWS.forEach((row, y) => {
      row.split("").forEach((terrain, x) => {
        if (!TERRAIN[terrain]) throw new Error("Unknown terrain");
        tiles.push({ x, y, terrain });
      });
    });
    const sites = [
      createSite("hq-player", "town", "Western Command", 1, 6, "player", garrisonArmy(playerFaction), { hq: true }),
      createSite("hq-enemy", "town", "Eastern Command", 10, 1, "enemy", garrisonArmy(enemyFaction), { hq: true }),
      createSite("town-crossing", "town", "Iron Crossing", 6, 5, "neutral", makeArmy([["militia", 6], ["armoredCar", 2]])),
      createSite("town-west", "town", "Free Port", 3, 3, "neutral", makeArmy([["militia", 8]])),
      createSite("town-east", "town", "Eastwatch", 8, 4, "neutral", makeArmy([["militia", 6], ["neutralGun", 2]])),
      createSite("credits-west", "credits", "West Credit Depot", 2, 1, "neutral", makeArmy([["militia", 4]])),
      createSite("steel-west", "steel", "Western Steel Works", 4, 6, "neutral", []),
      createSite("fuel-west", "fuel", "Western Refinery", 2, 4, "neutral", makeArmy([["militia", 4]])),
      createSite("credits-east", "credits", "East Credit Depot", 9, 2, "neutral", makeArmy([["militia", 4]])),
      createSite("steel-east", "steel", "Eastern Steel Works", 8, 6, "neutral", []),
      createSite("fuel-east", "fuel", "Eastern Refinery", 9, 4, "neutral", makeArmy([["armoredCar", 2]]))
    ];
    const state = {
      version: 1,
      mode: gameMode,
      status: "playing",
      winner: null,
      day: 1,
      turn: "player",
      turns: { player: 1, enemy: 0 },
      playerFaction,
      enemyFaction,
      resources: {
        player: copyResources(STARTING_RESOURCES),
        enemy: copyResources(STARTING_RESOURCES)
      },
      map: { width: 12, height: 8, tiles },
      sites,
      heroes: {
        player: createHero("player", playerFaction, 1, 6, 0),
        enemy: createHero("enemy", enemyFaction, 10, 1, 1)
      },
      stats: {
        player: { battlesWon: 0, sitesCaptured: 0, unitsLost: 0 },
        enemy: { battlesWon: 0, sitesCaptured: 0, unitsLost: 0 }
      },
      rngState: hashString(playerFaction + ":" + enemyFaction + ":" + gameMode),
      log: []
    };
    addLog(state, "Operation Iron Meridian begins. Capture the enemy command or destroy their field hero.", "turn", "player");
    return state;
  }

  function addLog(state, text, type, side) {
    state.log.push({ day: state.day, text, type: type || "info", side: side || state.turn });
    if (state.log.length > 100) state.log.splice(0, state.log.length - 100);
  }

  function getTile(state, x, y) {
    if (x < 0 || y < 0 || x >= state.map.width || y >= state.map.height) return null;
    return state.map.tiles[y * state.map.width + x];
  }

  function getSiteAt(state, x, y) {
    return state.sites.find(site => site.x === x && site.y === y) || null;
  }

  function getSite(state, siteId) {
    return state.sites.find(site => site.id === siteId) || null;
  }

  function getHeroAt(state, x, y, exceptSide) {
    return ["player", "enemy"].map(side => state.heroes[side]).find(hero => {
      return hero.alive && armyCount(hero.army) > 0 && hero.x === x && hero.y === y && hero.side !== exceptSide;
    }) || null;
  }

  function getFactionForSide(state, side) {
    if (side === "player") return FACTIONS[state.playerFaction];
    if (side === "enemy") return FACTIONS[state.enemyFaction];
    return null;
  }

  function getSideLabel(state, side) {
    if (state.mode === "hotseat") return side === "player" ? "Player 1" : "Player 2";
    return side === "player" ? "You" : "AI";
  }

  function terrainCost(terrain) {
    return TERRAIN[terrain] ? TERRAIN[terrain].cost : Infinity;
  }

  function tileIndex(state, x, y) {
    return y * state.map.width + x;
  }

  function isEndpoint(state, side, x, y) {
    const hero = getHeroAt(state, x, y, side);
    if (hero) return true;
    const site = getSiteAt(state, x, y);
    return Boolean(site && site.owner !== side);
  }

  function computeReachable(state, side) {
    const hero = state.heroes[side];
    const size = state.map.width * state.map.height;
    const distances = new Array(size).fill(Infinity);
    const paths = new Array(size).fill(null);
    const queue = [];
    const startIndex = tileIndex(state, hero.x, hero.y);
    distances[startIndex] = 0;
    paths[startIndex] = [{ x: hero.x, y: hero.y }];
    queue.push({ x: hero.x, y: hero.y, cost: 0 });
    const directions = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
    while (queue.length) {
      queue.sort((a, b) => a.cost - b.cost);
      const current = queue.shift();
      const currentIndex = tileIndex(state, current.x, current.y);
      if (current.cost !== distances[currentIndex]) continue;
      directions.forEach(direction => {
        const x = current.x + direction[0];
        const y = current.y + direction[1];
        const tile = getTile(state, x, y);
        if (!tile) return;
        const stepCost = terrainCost(tile.terrain);
        if (!Number.isFinite(stepCost)) return;
        if (direction[0] !== 0 && direction[1] !== 0) {
          const horizontal = getTile(state, current.x + direction[0], current.y);
          const vertical = getTile(state, current.x, current.y + direction[1]);
          if (!horizontal || !vertical || !Number.isFinite(terrainCost(horizontal.terrain)) || !Number.isFinite(terrainCost(vertical.terrain))) return;
        }
        const nextCost = current.cost + stepCost;
        if (nextCost > hero.movement) return;
        const index = tileIndex(state, x, y);
        if (nextCost >= distances[index]) return;
        distances[index] = nextCost;
        paths[index] = paths[currentIndex].concat([{ x, y }]);
        if (!isEndpoint(state, side, x, y)) queue.push({ x, y, cost: nextCost });
      });
    }
    return { distances, paths };
  }

  function getReachableTiles(state, side) {
    const hero = state.heroes[side];
    if (!hero || !hero.alive || state.status !== "playing") return [];
    const reachable = computeReachable(state, side);
    const tiles = [];
    for (let y = 0; y < state.map.height; y += 1) {
      for (let x = 0; x < state.map.width; x += 1) {
        const index = tileIndex(state, x, y);
        if (reachable.distances[index] > 0 && Number.isFinite(reachable.distances[index])) {
          tiles.push({ x, y, cost: reachable.distances[index], path: reachable.paths[index].slice(1) });
        }
      }
    }
    return tiles;
  }

  function findPath(state, side, targetX, targetY) {
    const reachable = computeReachable(state, side);
    const index = tileIndex(state, targetX, targetY);
    if (!Number.isFinite(reachable.distances[index]) || reachable.distances[index] <= 0) return null;
    return { cost: reachable.distances[index], path: reachable.paths[index].slice(1) };
  }

  function finishCampaign(state, winner) {
    if (state.status !== "playing") return;
    state.status = "finished";
    state.winner = winner;
    addLog(state, getSideLabel(state, winner) + " wins the campaign.", "victory", winner);
  }

  function checkCampaignEnd(state) {
    if (state.status !== "playing") return;
    if (!state.heroes.player.alive || armyCount(state.heroes.player.army) === 0) finishCampaign(state, "enemy");
    else if (!state.heroes.enemy.alive || armyCount(state.heroes.enemy.army) === 0) finishCampaign(state, "player");
  }

  function captureSite(state, site, side) {
    const previousOwner = site.owner;
    if (previousOwner === side) return;
    site.owner = side;
    site.guard = [];
    if (state.stats[side]) state.stats[side].sitesCaptured += 1;
    addLog(state, getSideLabel(state, side) + " captured " + site.name + ".", "capture", side);
    if (site.hq && site.originalOwner !== side && site.originalOwner !== "neutral") finishCampaign(state, side);
  }

  function moveHero(state, side, targetX, targetY) {
    if (state.status !== "playing") return { ok: false, error: "The campaign is over." };
    if (state.turn !== side) return { ok: false, error: "It is not this commander's turn." };
    const hero = state.heroes[side];
    if (!hero.alive) return { ok: false, error: "This hero has been defeated." };
    const route = findPath(state, side, targetX, targetY);
    if (!route) return { ok: false, error: "That tile is beyond this hero's remaining movement." };
    const result = { ok: true, side, path: route.path, cost: 0, encounter: null, captured: [] };
    for (const step of route.path) {
      const tile = getTile(state, step.x, step.y);
      const stepCost = terrainCost(tile.terrain);
      if (hero.movement < stepCost) break;
      hero.movement -= stepCost;
      hero.x = step.x;
      hero.y = step.y;
      result.cost += stepCost;
      const defender = getHeroAt(state, step.x, step.y, side);
      if (defender) {
        result.encounter = { attackerSide: side, targetType: "hero", targetId: defender.side, x: step.x, y: step.y };
        break;
      }
      const site = getSiteAt(state, step.x, step.y);
      if (site && site.owner !== side) {
        if (armyCount(site.guard) > 0) {
          result.encounter = { attackerSide: side, targetType: "site", targetId: site.id, x: step.x, y: step.y };
        } else {
          captureSite(state, site, side);
          result.captured.push(site.id);
        }
        break;
      }
      if (state.status !== "playing") break;
    }
    return result;
  }

  function collectIncome(state, side) {
    const total = { credits: 50, steel: 0, fuel: 0 };
    state.sites.filter(site => site.owner === side).forEach(site => {
      const income = SITE_TYPES[site.type].income;
      total.credits += income.credits;
      total.steel += income.steel;
      total.fuel += income.fuel;
    });
    state.resources[side].credits += total.credits;
    state.resources[side].steel += total.steel;
    state.resources[side].fuel += total.fuel;
    return total;
  }

  function advanceTurn(state) {
    if (state.status !== "playing") return { ok: false, error: "The campaign is over." };
    const next = otherSide(state.turn);
    state.turn = next;
    if (next === "player") state.day += 1;
    const hero = state.heroes[next];
    hero.movement = hero.maxMovement;
    let income = null;
    if (state.turns[next] > 0) {
      income = collectIncome(state, next);
      addLog(state, getSideLabel(state, next) + " received " + income.credits + " credits, " + income.steel + " steel, and " + income.fuel + " fuel.", "income", next);
    }
    state.turns[next] += 1;
    addLog(state, getSideLabel(state, next) + " begins a turn on day " + state.day + ".", "turn", next);
    return { ok: true, side: next, income, day: state.day };
  }

  function recruitUnit(state, side, unitId) {
    if (state.status !== "playing") return { ok: false, error: "The campaign is over." };
    if (state.turn !== side) return { ok: false, error: "It is not this commander's turn." };
    const faction = getFactionForSide(state, side);
    if (!faction.units.includes(unitId)) return { ok: false, error: "This faction cannot recruit that unit." };
    const hero = state.heroes[side];
    const town = getSiteAt(state, hero.x, hero.y);
    if (!town || town.type !== "town" || town.owner !== side) return { ok: false, error: "Move the hero onto a friendly town to recruit." };
    const unit = UNITS[unitId];
    const existing = hero.army.find(stack => stack.unit === unitId);
    if (!existing && hero.army.length >= MAX_ARMY_STACKS) return { ok: false, error: "The army already has five stacks." };
    const resources = state.resources[side];
    const cost = unit.cost;
    if (resources.credits < cost.credits || resources.steel < cost.steel || resources.fuel < cost.fuel) {
      return { ok: false, error: "Not enough resources for " + unit.name + "." };
    }
    resources.credits -= cost.credits;
    resources.steel -= cost.steel;
    resources.fuel -= cost.fuel;
    if (existing) existing.count += unit.packSize;
    else hero.army.push({ unit: unitId, count: unit.packSize });
    addLog(state, getSideLabel(state, side) + " recruited " + unit.packSize + " " + unit.name + " at " + town.name + ".", "recruit", side);
    return { ok: true, unitId, count: unit.packSize, cost: copyResources(cost) };
  }

  function nextRandom(battle) {
    battle.rngState = (Math.imul(battle.rngState, 1664525) + 1013904223) >>> 0;
    return battle.rngState / 4294967296;
  }

  function createBattleUnits(army, side) {
    const attackerPositions = [[0, 1], [0, 3], [1, 0], [1, 2], [1, 4]];
    const defenderPositions = [[6, 1], [6, 3], [5, 0], [5, 2], [5, 4]];
    const positions = side === "attacker" ? attackerPositions : defenderPositions;
    return army.filter(stack => stack.count > 0).map((stack, index) => {
      const stats = UNITS[stack.unit];
      const position = positions[index % positions.length];
      return {
        id: side + "-" + index,
        side,
        unit: stack.unit,
        name: stats.name,
        count: stack.count,
        initialCount: stack.count,
        totalHp: stack.count * stats.hp,
        maxTotalHp: stack.count * stats.hp,
        x: position[0],
        y: position[1],
        acted: false,
        moved: false,
        counteracted: false
      };
    });
  }

  function createBattle(state, encounter) {
    const attackerSide = encounter.attackerSide;
    const attacker = state.heroes[attackerSide];
    let defenderSide;
    let defenderArmy;
    let defenderName;
    let defenderFaction;
    if (encounter.targetType === "hero") {
      defenderSide = encounter.targetId;
      const defender = state.heroes[defenderSide];
      defenderArmy = cloneArmy(defender.army);
      defenderName = defender.name;
      defenderFaction = defender.faction;
    } else {
      const site = getSite(state, encounter.targetId);
      if (!site) throw new Error("Unknown battle site");
      defenderSide = site.owner;
      defenderArmy = cloneArmy(site.guard);
      defenderName = site.name;
      defenderFaction = site.owner === "neutral" ? "neutral" : getFactionForSide(state, site.owner).id;
    }
    let humanSide = null;
    if (state.mode === "hotseat") {
      if (attackerSide !== "neutral" && defenderSide !== "neutral") humanSide = "both";
      else if (attackerSide !== "neutral") humanSide = "attacker";
      else if (defenderSide !== "neutral") humanSide = "defender";
    } else if (attackerSide === "player") humanSide = "attacker";
    else if (defenderSide === "player") humanSide = "defender";
    const battle = {
      mode: state.mode,
      status: "active",
      winner: null,
      round: 1,
      maxRounds: 20,
      activeSide: "attacker",
      humanSide,
      cols: BATTLE_COLS,
      rows: BATTLE_ROWS,
      obstacles: [{ x: 3, y: 0 }, { x: 3, y: 4 }],
      attackerSide,
      defenderSide,
      attackerName: attacker.name,
      defenderName,
      attackerFaction: attacker.faction,
      defenderFaction,
      units: createBattleUnits(attacker.army, "attacker").concat(createBattleUnits(defenderArmy, "defender")),
      context: Object.assign({}, encounter, { defenderSide }),
      rngState: state.rngState,
      log: [],
      applied: false
    };
    battle.log.push({ round: 1, side: "attacker", text: attacker.name + " engages " + defenderName + "." });
    return battle;
  }

  function livingUnits(battle, side) {
    return battle.units.filter(unit => unit.totalHp > 0 && (!side || unit.side === side));
  }

  function getBattleUnit(battle, unitId) {
    return battle.units.find(unit => unit.id === unitId && unit.totalHp > 0) || null;
  }

  function getBattleUnitAt(battle, x, y) {
    return battle.units.find(unit => unit.totalHp > 0 && unit.x === x && unit.y === y) || null;
  }

  function isObstacle(battle, x, y) {
    return battle.obstacles.some(obstacle => obstacle.x === x && obstacle.y === y);
  }

  function battleDistance(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function refreshUnitCount(unit) {
    const stats = UNITS[unit.unit];
    unit.count = unit.totalHp > 0 ? Math.ceil(unit.totalHp / stats.hp) : 0;
    return unit.count;
  }

  function getBattleReachable(battle, unitId) {
    const unit = getBattleUnit(battle, unitId);
    if (!unit || unit.acted || unit.moved || battle.status !== "active") return [];
    const stats = UNITS[unit.unit];
    const distances = new Map();
    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    distances.set(unit.x + "," + unit.y, 0);
    const directions = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    while (queue.length) {
      queue.sort((a, b) => a.cost - b.cost);
      const current = queue.shift();
      if (current.cost !== distances.get(current.x + "," + current.y)) continue;
      directions.forEach(direction => {
        const x = current.x + direction[0];
        const y = current.y + direction[1];
        if (x < 0 || y < 0 || x >= battle.cols || y >= battle.rows) return;
        if (isObstacle(battle, x, y) || getBattleUnitAt(battle, x, y)) return;
        const cost = current.cost + 1;
        if (cost > stats.movement) return;
        const key = x + "," + y;
        if (distances.has(key) && distances.get(key) <= cost) return;
        distances.set(key, cost);
        queue.push({ x, y, cost });
      });
    }
    return Array.from(distances.entries()).filter(entry => entry[1] > 0).map(entry => {
      const parts = entry[0].split(",").map(Number);
      return { x: parts[0], y: parts[1], cost: entry[1] };
    });
  }

  function moveBattleUnit(battle, unitId, x, y) {
    if (battle.status !== "active") return { ok: false, error: "The battle is over." };
    const unit = getBattleUnit(battle, unitId);
    if (!unit) return { ok: false, error: "That stack has been destroyed." };
    if (unit.side !== battle.activeSide) return { ok: false, error: "It is not this stack's phase." };
    if (unit.acted || unit.moved) return { ok: false, error: "This stack has already moved or acted." };
    const reachable = getBattleReachable(battle, unitId);
    if (!reachable.some(tile => tile.x === x && tile.y === y)) return { ok: false, error: "That battlefield tile is not reachable." };
    unit.x = x;
    unit.y = y;
    unit.moved = true;
    battle.log.push({ round: battle.round, side: unit.side, text: unit.name + " repositions to " + String.fromCharCode(65 + x) + (y + 1) + "." });
    return { ok: true };
  }

  function getAttackableTargets(battle, unitId) {
    const unit = getBattleUnit(battle, unitId);
    if (!unit || unit.acted || battle.status !== "active" || unit.side !== battle.activeSide) return [];
    const stats = UNITS[unit.unit];
    return livingUnits(battle, otherBattleSide(unit.side)).filter(target => battleDistance(unit, target) <= stats.range);
  }

  function calculateDamage(battle, attacker, defender, isCounter) {
    const attack = UNITS[attacker.unit];
    const defense = UNITS[defender.unit];
    refreshUnitCount(attacker);
    const attackFactor = clamp(1 + 0.05 * (attack.attack - defense.defense), 0.6, 1.6);
    const variance = 0.9 + nextRandom(battle) * 0.2;
    const attackerFaction = attacker.side === "attacker" ? battle.attackerFaction : battle.defenderFaction;
    const defenderFaction = defender.side === "attacker" ? battle.attackerFaction : battle.defenderFaction;
    let factionModifier = 1;
    if (attackerFaction === "vanguard") factionModifier *= 1.15;
    if (defenderFaction === "dominion") factionModifier *= 0.85;
    if (isCounter) factionModifier *= 0.5;
    return Math.max(1, Math.round(attacker.count * attack.damage * attackFactor * variance * factionModifier));
  }

  function applyDamage(unit, damage) {
    const before = unit.count;
    unit.totalHp = Math.max(0, unit.totalHp - damage);
    refreshUnitCount(unit);
    return { before, after: unit.count, casualties: Math.max(0, before - unit.count) };
  }

  function checkBattleWinner(battle) {
    if (battle.status !== "active") return battle.winner;
    const attackers = livingUnits(battle, "attacker").length;
    const defenders = livingUnits(battle, "defender").length;
    if (attackers && defenders) return null;
    battle.winner = attackers ? "attacker" : "defender";
    if (!attackers && !defenders) battle.winner = "defender";
    battle.status = "finished";
    battle.log.push({ round: battle.round, side: battle.winner, text: (battle.winner === "attacker" ? battle.attackerName : battle.defenderName) + " wins the battle." });
    return battle.winner;
  }

  function attackBattleUnit(battle, attackerId, targetId) {
    if (battle.status !== "active") return { ok: false, error: "The battle is over." };
    const attacker = getBattleUnit(battle, attackerId);
    const target = getBattleUnit(battle, targetId);
    if (!attacker || !target) return { ok: false, error: "That stack is no longer available." };
    if (attacker.side !== battle.activeSide) return { ok: false, error: "It is not this stack's phase." };
    if (attacker.acted) return { ok: false, error: "This stack has already acted." };
    if (attacker.side === target.side) return { ok: false, error: "Choose an opposing stack." };
    const stats = UNITS[attacker.unit];
    if (battleDistance(attacker, target) > stats.range) return { ok: false, error: "The target is out of range." };
    const damage = calculateDamage(battle, attacker, target, false);
    const result = applyDamage(target, damage);
    attacker.acted = true;
    attacker.moved = true;
    battle.log.push({ round: battle.round, side: attacker.side, text: attacker.name + " deals " + damage + " damage to " + target.name + " (" + result.casualties + " lost)." });
    let counterDamage = 0;
    checkBattleWinner(battle);
    const defenderStats = UNITS[target.unit];
    if (battle.status === "active" && target.totalHp > 0 && !target.counteracted && battleDistance(attacker, target) <= defenderStats.range) {
      target.counteracted = true;
      counterDamage = calculateDamage(battle, target, attacker, true);
      const counterResult = applyDamage(attacker, counterDamage);
      battle.log.push({ round: battle.round, side: target.side, text: target.name + " counterattacks for " + counterDamage + " damage (" + counterResult.casualties + " lost)." });
      checkBattleWinner(battle);
    }
    return { ok: true, damage, casualties: result.casualties, counterDamage, winner: battle.winner };
  }

  function waitBattleUnit(battle, unitId) {
    const unit = getBattleUnit(battle, unitId);
    if (!unit || unit.side !== battle.activeSide || battle.status !== "active") return { ok: false, error: "This stack cannot wait." };
    unit.acted = true;
    unit.moved = true;
    battle.log.push({ round: battle.round, side: unit.side, text: unit.name + " holds position." });
    return { ok: true };
  }

  function battleSidePower(battle, side) {
    return livingUnits(battle, side).reduce((total, unit) => total + unit.totalHp + armyPower([{ unit: unit.unit, count: unit.count }]), 0);
  }

  function completeBattlePhase(battle) {
    if (battle.status !== "active") return { ok: false, winner: battle.winner };
    if (battle.activeSide === "attacker") {
      battle.activeSide = "defender";
      return { ok: true, activeSide: "defender", round: battle.round };
    }
    if (battle.round >= battle.maxRounds) {
      const attackerPower = battleSidePower(battle, "attacker");
      const defenderPower = battleSidePower(battle, "defender");
      battle.winner = attackerPower === defenderPower ? "defender" : (attackerPower > defenderPower ? "attacker" : "defender");
      battle.status = "finished";
      livingUnits(battle, otherBattleSide(battle.winner)).forEach(unit => {
        unit.totalHp = 0;
        unit.count = 0;
      });
      battle.log.push({ round: battle.round, side: battle.winner, text: "The battle reaches its round limit; surviving strength decides the field and the losing stacks are overrun." });
      return { ok: true, winner: battle.winner };
    }
    battle.round += 1;
    battle.activeSide = "attacker";
    livingUnits(battle).forEach(unit => {
      unit.acted = false;
      unit.moved = false;
      unit.counteracted = false;
    });
    battle.log.push({ round: battle.round, side: "attacker", text: "Round " + battle.round + " begins." });
    return { ok: true, activeSide: "attacker", round: battle.round };
  }

  function runBattleAiPhase(battle, side) {
    if (battle.status !== "active" || battle.activeSide !== side) return { ok: false, error: "Invalid AI battle phase" };
    const units = livingUnits(battle, side);
    units.forEach(unit => {
      if (battle.status !== "active" || unit.totalHp <= 0 || unit.acted) return;
      let targets = livingUnits(battle, otherBattleSide(side));
      if (!targets.length) {
        checkBattleWinner(battle);
        return;
      }
      targets.sort((a, b) => battleDistance(unit, a) - battleDistance(unit, b) || a.totalHp - b.totalHp);
      let target = targets[0];
      const stats = UNITS[unit.unit];
      if (battleDistance(unit, target) > stats.range) {
        const currentDistance = battleDistance(unit, target);
        const choices = getBattleReachable(battle, unit.id).map(tile => {
          const distance = Math.abs(tile.x - target.x) + Math.abs(tile.y - target.y);
          return { x: tile.x, y: tile.y, cost: tile.cost, distance, canAttack: distance <= stats.range };
        });
        choices.push({ x: unit.x, y: unit.y, cost: 0, distance: currentDistance, canAttack: currentDistance <= stats.range });
        choices.sort((a, b) => Number(b.canAttack) - Number(a.canAttack) || a.distance - b.distance || a.cost - b.cost);
        const best = choices[0];
        if (best && (best.x !== unit.x || best.y !== unit.y)) moveBattleUnit(battle, unit.id, best.x, best.y);
      }
      targets = livingUnits(battle, otherBattleSide(side));
      targets.sort((a, b) => battleDistance(unit, a) - battleDistance(unit, b) || a.totalHp - b.totalHp);
      target = targets[0];
      if (target && battleDistance(unit, target) <= stats.range) attackBattleUnit(battle, unit.id, target.id);
      else if (unit.totalHp > 0) waitBattleUnit(battle, unit.id);
    });
    checkBattleWinner(battle);
    return { ok: true, winner: battle.winner };
  }

  function autoResolveBattle(battle) {
    let safety = 0;
    while (battle.status === "active" && safety < 100) {
      runBattleAiPhase(battle, battle.activeSide);
      if (battle.status === "active") completeBattlePhase(battle);
      safety += 1;
    }
    if (battle.status === "active") checkBattleWinner(battle);
    return battle;
  }

  function syncArmyFromUnits(battle, side) {
    return livingUnits(battle, side).map(unit => {
      refreshUnitCount(unit);
      return { unit: unit.unit, count: unit.count };
    });
  }

  function recordLosses(state, side, battleSide, battle) {
    if (!state.stats[side]) return;
    const losses = battle.units.filter(unit => unit.side === battleSide).reduce((total, unit) => total + Math.max(0, unit.initialCount - unit.count), 0);
    state.stats[side].unitsLost += losses;
  }

  function applyBattleResult(state, battle) {
    if (battle.applied) return state;
    if (battle.status !== "finished" || !battle.winner) throw new Error("Battle is not finished");
    battle.applied = true;
    state.rngState = battle.rngState;
    const context = battle.context;
    const attacker = state.heroes[context.attackerSide];
    const attackerArmy = syncArmyFromUnits(battle, "attacker");
    const defenderArmy = syncArmyFromUnits(battle, "defender");
    recordLosses(state, context.attackerSide, "attacker", battle);
    attacker.army = attackerArmy;
    attacker.alive = armyCount(attackerArmy) > 0;
    if (context.targetType === "hero") {
      const defender = state.heroes[context.targetId];
      recordLosses(state, context.targetId, "defender", battle);
      defender.army = defenderArmy;
      defender.alive = armyCount(defenderArmy) > 0;
    } else {
      const site = getSite(state, context.targetId);
      site.guard = defenderArmy;
      if (context.defenderSide === "player" || context.defenderSide === "enemy") recordLosses(state, context.defenderSide, "defender", battle);
    }
    const winningSide = battle.winner === "attacker" ? context.attackerSide : context.defenderSide;
    if (winningSide === "player" || winningSide === "enemy") state.stats[winningSide].battlesWon += 1;
    addLog(state, (battle.winner === "attacker" ? battle.attackerName : battle.defenderName) + " wins at " + String.fromCharCode(65 + context.x) + (context.y + 1) + ".", "battle", winningSide === "neutral" ? state.turn : winningSide);
    if (battle.winner === "attacker" && context.targetType === "site") {
      captureSite(state, getSite(state, context.targetId), context.attackerSide);
    }
    checkCampaignEnd(state);
    return state;
  }

  function chooseAiTarget(state, side) {
    const aiSide = side || "enemy";
    const hero = state.heroes[aiSide];
    const foeSide = otherSide(aiSide);
    const foe = state.heroes[foeSide];
    const reachable = getReachableTiles(state, aiSide);
    if (!reachable.length) return null;
    const foeTile = reachable.find(tile => tile.x === foe.x && tile.y === foe.y);
    if (foeTile && armyPower(hero.army) >= armyPower(foe.army) * 0.8) return { x: foe.x, y: foe.y, reason: "hero" };
    const siteChoices = reachable.map(tile => {
      const site = getSiteAt(state, tile.x, tile.y);
      if (!site || site.owner === aiSide) return null;
      const guardPower = armyPower(site.guard);
      const ownPower = armyPower(hero.army);
      const score = tile.cost + (site.type === "town" ? -3 : 0) + (site.owner === foeSide ? -2 : 0) + guardPower / Math.max(50, ownPower) * 4;
      return { x: tile.x, y: tile.y, score, reason: "site" };
    }).filter(Boolean).sort((a, b) => a.score - b.score);
    if (siteChoices.length) return siteChoices[0];
    const targets = state.sites.filter(site => site.owner !== aiSide).map(site => ({ x: site.x, y: site.y }));
    targets.push({ x: foe.x, y: foe.y });
    if (!targets.length) return null;
    targets.sort((a, b) => {
      const distanceA = Math.abs(hero.x - a.x) + Math.abs(hero.y - a.y);
      const distanceB = Math.abs(hero.x - b.x) + Math.abs(hero.y - b.y);
      return distanceA - distanceB;
    });
    const target = targets[0];
    const steps = reachable.slice().sort((a, b) => {
      const distanceA = Math.abs(a.x - target.x) + Math.abs(a.y - target.y);
      const distanceB = Math.abs(b.x - target.x) + Math.abs(b.y - target.y);
      return distanceA - distanceB || a.cost - b.cost;
    });
    return steps.length ? { x: steps[0].x, y: steps[0].y, reason: "advance" } : null;
  }

  return {
    FACTIONS,
    UNITS,
    TERRAIN,
    SITE_TYPES,
    STARTING_RESOURCES,
    MAX_ARMY_STACKS,
    BATTLE_COLS,
    BATTLE_ROWS,
    otherSide,
    otherBattleSide,
    clamp,
    cloneArmy,
    armyCount,
    armyPower,
    makeArmy,
    createInitialState,
    addLog,
    getTile,
    getSiteAt,
    getSite,
    getHeroAt,
    getFactionForSide,
    getSideLabel,
    terrainCost,
    getReachableTiles,
    findPath,
    moveHero,
    collectIncome,
    advanceTurn,
    recruitUnit,
    createBattle,
    livingUnits,
    getBattleUnit,
    getBattleUnitAt,
    battleDistance,
    getBattleReachable,
    moveBattleUnit,
    getAttackableTargets,
    attackBattleUnit,
    waitBattleUnit,
    completeBattlePhase,
    runBattleAiPhase,
    autoResolveBattle,
    applyBattleResult,
    chooseAiTarget,
    checkCampaignEnd
  };
});
