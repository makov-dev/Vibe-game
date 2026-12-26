"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("./core.js");

function guardedEncounter(state, side, x, y) {
  const result = C.moveHero(state, side, x, y);
  assert.equal(result.ok, true, result.error);
  assert.ok(result.encounter, "Expected a guarded encounter");
  return result.encounter;
}

test("faction catalog uses original identities and valid unique unit rosters", () => {
  assert.deepEqual(Object.keys(C.FACTIONS), ["concord", "vanguard", "dominion"]);
  assert.deepEqual(Object.values(C.FACTIONS).map(faction => faction.name), ["Concord Union", "Vanguard Directorate", "Iron Dominion"]);
  const roster = new Set();
  Object.values(C.FACTIONS).forEach(faction => {
    assert.equal(faction.units.length, 4);
    assert.equal(faction.heroNames.length, 2);
    faction.units.forEach(unitId => {
      assert.ok(C.UNITS[unitId], "Missing unit " + unitId);
      assert.equal(roster.has(unitId), false, "Duplicate unit " + unitId);
      roster.add(unitId);
    });
  });
  assert.equal(roster.size, 12);
});

test("initial campaign creates a valid map, armies, sites, and separate stockpiles", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  assert.equal(state.status, "playing");
  assert.equal(state.map.tiles.length, 96);
  assert.equal(state.sites.length, 11);
  assert.equal(C.armyCount(state.heroes.player.army), 15);
  assert.equal(C.armyCount(state.heroes.enemy.army), 15);
  assert.equal(state.heroes.player.maxMovement, 9);
  assert.equal(state.heroes.enemy.maxMovement, 8);
  assert.deepEqual(state.resources.player, C.STARTING_RESOURCES);
  assert.deepEqual(state.resources.enemy, C.STARTING_RESOURCES);
  assert.notEqual(state.resources.player, state.resources.enemy);
  assert.equal(state.turn, "player");
});

test("campaign setup rejects duplicate factions and unknown modes", () => {
  assert.throws(() => C.createInitialState("concord", "concord", "ai"), /different factions/);
  assert.throws(() => C.createInitialState("concord", "vanguard", "unknown"), /Unknown game mode/);
  assert.throws(() => C.createInitialState("unknown", "vanguard", "ai"), /Unknown faction/);
});

test("movement spends terrain costs, excludes river tiles, and captures an unguarded site", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const reachable = C.getReachableTiles(state, "player");
  assert.ok(reachable.length > 20);
  assert.equal(reachable.some(tile => C.getTile(state, tile.x, tile.y).terrain === "w"), false);
  const expectedRoute = C.findPath(state, "player", 4, 6);
  const result = C.moveHero(state, "player", 4, 6);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.captured, ["steel-west"]);
  assert.equal(C.getSite(state, "steel-west").owner, "player");
  assert.equal(state.heroes.player.x, 4);
  assert.equal(state.heroes.player.y, 6);
  assert.equal(result.cost, expectedRoute.cost);
  assert.equal(state.heroes.player.movement, state.heroes.player.maxMovement - expectedRoute.cost);
  const hillState = C.createInitialState("concord", "vanguard", "ai");
  assert.equal(C.moveHero(hillState, "player", 2, 6).cost, 2);
  assert.equal(state.stats.player.sitesCaptured, 1);
});

test("a guarded site creates an encounter and remains uncaptured before battle", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const encounter = guardedEncounter(state, "player", 2, 4);
  assert.equal(encounter.targetType, "site");
  assert.equal(encounter.targetId, "fuel-west");
  assert.equal(C.getSite(state, "fuel-west").owner, "neutral");
  assert.ok(C.armyCount(C.getSite(state, "fuel-west").guard) > 0);
});

test("recruitment requires the active turn and a friendly town, then deducts only that side's resources", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  assert.equal(C.recruitUnit(state, "enemy", "vanguardScouts").ok, false);
  const playerResult = C.recruitUnit(state, "player", "pathfinders");
  assert.equal(playerResult.ok, true, playerResult.error);
  assert.equal(state.resources.player.credits, 510);
  assert.equal(state.resources.enemy.credits, 600);
  assert.equal(state.heroes.player.army.find(stack => stack.unit === "pathfinders").count, 4);
  C.advanceTurn(state);
  const enemyResult = C.recruitUnit(state, "enemy", "vanguardScouts");
  assert.equal(enemyResult.ok, true, enemyResult.error);
  assert.equal(state.resources.enemy.credits, 510);
  assert.equal(state.resources.player.credits, 510);
  assert.equal(C.recruitUnit(state, "player", "concordRifles").ok, false);
});

test("recruitment is rejected away from a friendly town", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  C.moveHero(state, "player", 2, 6);
  const result = C.recruitUnit(state, "player", "pathfinders");
  assert.equal(result.ok, false);
  assert.match(result.error, /friendly town/);
});

test("turn advancement alternates hotseat commanders, resets movement, and pays fair later-turn income", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  C.moveHero(state, "player", 2, 6);
  const firstEnemy = C.advanceTurn(state);
  assert.equal(firstEnemy.side, "enemy");
  assert.equal(firstEnemy.income, null);
  assert.equal(state.day, 1);
  assert.equal(state.resources.enemy.credits, 600);
  assert.equal(state.heroes.enemy.movement, state.heroes.enemy.maxMovement);
  const secondPlayer = C.advanceTurn(state);
  assert.equal(secondPlayer.side, "player");
  assert.equal(state.day, 2);
  assert.equal(secondPlayer.income.credits, 200);
  assert.equal(state.resources.player.credits, 800);
  assert.equal(state.resources.player.steel, 14);
  assert.equal(state.resources.player.fuel, 9);
  assert.equal(state.heroes.player.movement, state.heroes.player.maxMovement);
  const thirdEnemy = C.advanceTurn(state);
  assert.equal(thirdEnemy.income.credits, 200);
  assert.equal(state.resources.enemy.credits, 800);
});

test("hotseat players can move only during their own map turns", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  assert.equal(C.moveHero(state, "enemy", 9, 1).ok, false);
  assert.equal(C.moveHero(state, "player", 2, 6).ok, true);
  C.advanceTurn(state);
  assert.equal(C.moveHero(state, "player", 3, 6).ok, false);
  assert.equal(C.moveHero(state, "enemy", 9, 1).ok, true);
  assert.equal(state.heroes.enemy.x, 9);
});

test("battle creation identifies solo and hotseat control, including AI neutral garrisons", () => {
  const solo = C.createInitialState("concord", "vanguard", "ai");
  const soloEncounter = guardedEncounter(solo, "player", 2, 4);
  const soloBattle = C.createBattle(solo, soloEncounter);
  assert.equal(soloBattle.humanSide, "attacker");
  assert.equal(soloBattle.activeSide, "attacker");
  assert.equal(soloBattle.units.length, 4);

  const hotseat = C.createInitialState("concord", "vanguard", "hotseat");
  const neutralEncounter = guardedEncounter(hotseat, "player", 2, 4);
  const neutralBattle = C.createBattle(hotseat, neutralEncounter);
  assert.equal(neutralBattle.humanSide, "attacker");
  assert.equal(neutralBattle.defenderSide, "neutral");

  const versus = C.createInitialState("concord", "vanguard", "hotseat");
  versus.heroes.player.x = 9;
  versus.heroes.player.y = 1;
  const heroEncounter = guardedEncounter(versus, "player", 10, 1);
  const heroBattle = C.createBattle(versus, heroEncounter);
  assert.equal(heroEncounter.targetType, "hero");
  assert.equal(heroBattle.humanSide, "both");
  assert.equal(heroBattle.defenderSide, "enemy");
});

test("tactical movement is range-limited and can be spent only once", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const battle = C.createBattle(state, guardedEncounter(state, "player", 2, 4));
  const unit = C.livingUnits(battle, "attacker")[0];
  const reachable = C.getBattleReachable(battle, unit.id);
  assert.ok(reachable.length > 0);
  const destination = reachable[0];
  const result = C.moveBattleUnit(battle, unit.id, destination.x, destination.y);
  assert.equal(result.ok, true, result.error);
  assert.equal(unit.x, destination.x);
  assert.equal(unit.y, destination.y);
  assert.equal(unit.moved, true);
  assert.equal(C.moveBattleUnit(battle, unit.id, unit.x, unit.y).ok, false);
});

test("tactical attacks enforce range, damage the target, and consume the stack action", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const battle = C.createBattle(state, guardedEncounter(state, "player", 2, 4));
  const attacker = C.livingUnits(battle, "attacker")[0];
  const defender = C.livingUnits(battle, "defender")[0];
  attacker.x = 2;
  attacker.y = 2;
  defender.x = 6;
  defender.y = 4;
  assert.equal(C.attackBattleUnit(battle, attacker.id, defender.id).ok, false);
  defender.x = 3;
  defender.y = 2;
  const before = defender.totalHp;
  const result = C.attackBattleUnit(battle, attacker.id, defender.id);
  assert.equal(result.ok, true, result.error);
  assert.ok(result.damage > 0);
  assert.ok(defender.totalHp < before);
  assert.equal(attacker.acted, true);
  assert.equal(C.attackBattleUnit(battle, attacker.id, defender.id).ok, false);
});

test("battle phases alternate and a new round resets movement and actions", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  const battle = C.createBattle(state, guardedEncounter(state, "player", 2, 4));
  const attacker = C.livingUnits(battle, "attacker")[0];
  attacker.acted = true;
  attacker.moved = true;
  const defenderPhase = C.completeBattlePhase(battle);
  assert.equal(defenderPhase.activeSide, "defender");
  assert.equal(battle.round, 1);
  assert.equal(attacker.acted, true);
  const nextRound = C.completeBattlePhase(battle);
  assert.equal(nextRound.activeSide, "attacker");
  assert.equal(battle.round, 2);
  assert.equal(attacker.acted, false);
  assert.equal(attacker.moved, false);
  assert.equal(attacker.counteracted, false);
});

test("auto-resolution finishes a battle and applies survivors and capture to the campaign", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const battle = C.createBattle(state, guardedEncounter(state, "player", 2, 4));
  const initialPlayerArmy = C.armyCount(state.heroes.player.army);
  C.autoResolveBattle(battle);
  assert.equal(battle.status, "finished");
  assert.ok(["attacker", "defender"].includes(battle.winner));
  C.applyBattleResult(state, battle);
  assert.equal(battle.applied, true);
  assert.equal(state.stats.player.battlesWon, battle.winner === "attacker" ? 1 : 0);
  assert.ok(C.armyCount(state.heroes.player.army) <= initialPlayerArmy);
  if (battle.winner === "attacker") {
    assert.equal(C.getSite(state, "fuel-west").owner, "player");
    assert.equal(C.armyCount(C.getSite(state, "fuel-west").guard), 0);
  } else {
    assert.equal(state.status, "finished");
    assert.equal(state.winner, "enemy");
  }
});

test("capturing the original enemy command wins immediately", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  state.heroes.player.x = 9;
  state.heroes.player.y = 1;
  state.heroes.enemy.x = 0;
  state.heroes.enemy.y = 0;
  C.getSite(state, "hq-enemy").guard = [];
  const result = C.moveHero(state, "player", 10, 1);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.captured, ["hq-enemy"]);
  assert.equal(state.status, "finished");
  assert.equal(state.winner, "player");
});

test("destroying the opposing field hero applies the campaign result", () => {
  const state = C.createInitialState("concord", "vanguard", "hotseat");
  state.heroes.player.x = 9;
  state.heroes.player.y = 1;
  const battle = C.createBattle(state, guardedEncounter(state, "player", 10, 1));
  C.livingUnits(battle, "defender").forEach(unit => {
    unit.totalHp = 0;
    unit.count = 0;
  });
  battle.status = "finished";
  battle.winner = "attacker";
  C.applyBattleResult(state, battle);
  assert.equal(state.heroes.enemy.alive, false);
  assert.equal(C.armyCount(state.heroes.enemy.army), 0);
  assert.equal(state.status, "finished");
  assert.equal(state.winner, "player");
  assert.equal(state.stats.player.battlesWon, 1);
});

test("AI chooses a legal campaign destination and can resolve a neutral encounter without a human side", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  C.advanceTurn(state);
  const target = C.chooseAiTarget(state, "enemy");
  assert.ok(target);
  const result = C.moveHero(state, "enemy", target.x, target.y);
  assert.equal(result.ok, true, result.error);
  if (result.encounter) {
    const battle = C.createBattle(state, result.encounter);
    assert.equal(battle.humanSide, null);
    C.autoResolveBattle(battle);
    C.applyBattleResult(state, battle);
    assert.equal(battle.applied, true);
  }
});

test("the round limit decides a stalled battle by surviving strength", () => {
  const state = C.createInitialState("concord", "vanguard", "ai");
  const battle = C.createBattle(state, guardedEncounter(state, "player", 2, 4));
  battle.round = battle.maxRounds;
  battle.activeSide = "defender";
  const result = C.completeBattlePhase(battle);
  assert.equal(battle.status, "finished");
  assert.ok(result.winner);
  assert.equal(C.livingUnits(battle, C.otherBattleSide(result.winner)).length, 0);
  assert.match(battle.log[battle.log.length - 1].text, /round limit/);
});
