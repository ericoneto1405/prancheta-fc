import { teamsData } from "./teamsData.js";
import { getFormationRequirements, getTeamWithAdjustedForces } from "./strengthRules.js";
import { getFatigueAmount, getPlayerPhysicalProfile, getRecoveryAmount, getInjuryRiskMultiplier } from "./physicalRules.js";

const MAX_ENERGY = 100;
const STARTER_FATIGUE = 22;
const SUB_FATIGUE = 14;
const REST_RECOVERY = 18;

export function createCampaignConditions() {
  return Object.fromEntries(
    Object.entries(teamsData).map(([teamKey, team]) => [
      teamKey,
      Object.fromEntries(
        team.players.map(player => [
          player.id,
          {
            energy: MAX_ENERGY,
            injuryGames: 0,
            suspensionGames: 0,
            yellowCards: 0
          }
        ])
      )
    ])
  );
}

export function buildConditionedSquad(teamKey, formationName, teamPots, conditions) {
  const rawTeam = teamsData[teamKey];
  const adjustedTeam = getTeamWithAdjustedForces(teamKey, rawTeam, teamPots, formationName);
  const players = adjustedTeam.players.map(player => applyConditionToPlayer(teamKey, player, conditions));
  const requirements = getFormationRequirements(formationName);
  const selectedIds = new Set();
  const titulars = [];

  Object.entries(requirements).forEach(([pos, amount]) => {
    const available = players
      .filter(player => player.pos === pos && isPlayerAvailable(player) && !selectedIds.has(player.id))
      .sort(sortByEffectiveForce);
    available.slice(0, amount).forEach(player => {
      selectedIds.add(player.id);
      titulars.push(player);
    });
  });

  const missing = 11 - titulars.length;
  if (missing > 0) {
    players
      .filter(player => isPlayerAvailable(player) && !selectedIds.has(player.id))
      .sort(sortByEffectiveForce)
      .slice(0, missing)
      .forEach(player => {
        selectedIds.add(player.id);
        titulars.push(player);
      });
  }

  const reserves = players
    .filter(player => !selectedIds.has(player.id))
    .sort((a, b) => {
      if (isPlayerAvailable(a) !== isPlayerAvailable(b)) return isPlayerAvailable(a) ? -1 : 1;
      return sortByEffectiveForce(a, b);
    });

  return { titulars, reserves, players };
}

export function applyConditionToPlayer(teamKey, player, conditions) {
  const condition = getCondition(teamKey, player.id, conditions);
  const baseForce = player.baseForce || player.force;
  const physical = getPlayerPhysicalProfile({ ...player, baseForce });
  const effectiveForce = calculateEffectiveForce(baseForce, condition.energy);
  return {
    ...player,
    baseForce,
    physical,
    effectiveForce,
    force: effectiveForce,
    condition,
    conditionStatus: getPlayerStatus(condition)
  };
}

export function calculateEffectiveForce(baseForce, energy) {
  let multiplier = 0.65;
  if (energy >= 85) multiplier = 1;
  else if (energy >= 70) multiplier = 0.95;
  else if (energy >= 55) multiplier = 0.88;
  else if (energy >= 40) multiplier = 0.78;
  return Math.max(30, Math.round(baseForce * multiplier));
}

export function getPlayerStatus(condition) {
  if (condition.injuryGames > 0) return { type: "injured", label: `Lesionado (${condition.injuryGames}j)` };
  if (condition.suspensionGames > 0) return { type: "suspended", label: `Suspenso (${condition.suspensionGames}j)` };
  if (condition.energy < 55) return { type: "exhausted", label: "Exausto" };
  if (condition.energy < 70) return { type: "tired", label: "Cansado" };
  return { type: "available", label: "Disponivel" };
}

export function isPlayerAvailable(player) {
  return player.condition.injuryGames <= 0 && player.condition.suspensionGames <= 0;
}

export function isConditionAvailable(condition) {
  return condition.injuryGames <= 0 && condition.suspensionGames <= 0;
}

export function applyPostMatchCondition({
  teamKey,
  conditions,
  starters = [],
  bench = [],
  usedSubIds = [],
  managedStarterIds = [],
  cards = [],
  injuries = []
}) {
  const teamConditions = conditions[teamKey];
  if (!teamConditions) return;

  const starterIds = new Set(starters.map(player => player.id));
  const usedSubIdSet = new Set(usedSubIds);
  const managedStarterIdSet = new Set(managedStarterIds);
  const newlyUnavailable = new Set();
  const matchPlayersById = new Map([...starters, ...bench].map(player => [player.id, player]));
  const getMatchPhysicalProfile = playerId =>
    matchPlayersById.get(playerId)?.physical || getStoredPhysicalProfile(teamKey, playerId);

  Object.entries(teamConditions).forEach(([playerId, condition]) => {
    const wasUnavailable = !isConditionAvailable(condition);
    if (wasUnavailable) {
      condition.injuryGames = Math.max(0, condition.injuryGames - 1);
      condition.suspensionGames = Math.max(0, condition.suspensionGames - 1);
      condition.energy = clampEnergy(condition.energy + getRecoveryAmount(getMatchPhysicalProfile(playerId), REST_RECOVERY));
    }
  });

  [...starterIds].forEach(playerId => {
    const condition = teamConditions[playerId];
    if (condition) {
      const profile = getMatchPhysicalProfile(playerId);
      const baseFatigue = managedStarterIdSet.has(playerId) ? SUB_FATIGUE : STARTER_FATIGUE;
      const fatigue = getFatigueAmount(profile, baseFatigue);
      condition.energy = clampEnergy(condition.energy - fatigue);
    }
  });

  [...usedSubIdSet].forEach(playerId => {
    const condition = teamConditions[playerId];
    if (condition) condition.energy = clampEnergy(condition.energy - getFatigueAmount(getMatchPhysicalProfile(playerId), SUB_FATIGUE));
  });

  const playedIds = new Set([...starterIds, ...usedSubIdSet]);
  const benchIds = new Set(bench.map(player => player.id));
  Object.entries(teamConditions).forEach(([playerId, condition]) => {
    if (!playedIds.has(playerId) && benchIds.has(playerId) && isConditionAvailable(condition)) {
      condition.energy = clampEnergy(condition.energy + getRecoveryAmount(getMatchPhysicalProfile(playerId), REST_RECOVERY));
    }
  });

  cards.forEach(card => {
    const condition = teamConditions[card.playerId];
    if (!condition) return;
    if (card.card === "red") {
      condition.suspensionGames = Math.max(condition.suspensionGames, 1);
      condition.yellowCards = 0;
      newlyUnavailable.add(card.playerId);
      return;
    }

    condition.yellowCards++;
    if (condition.yellowCards >= 2) {
      condition.yellowCards = 0;
      condition.suspensionGames = Math.max(condition.suspensionGames, 1);
      newlyUnavailable.add(card.playerId);
    }
  });

  injuries.forEach(injury => {
    const condition = teamConditions[injury.playerId];
    if (!condition) return;
    const duration = injury.duration || randomInjuryDuration();
    if (!canAddInjury(teamKey, conditions, injury.playerId, newlyUnavailable)) return;
    condition.injuryGames = Math.max(condition.injuryGames, duration);
    newlyUnavailable.add(injury.playerId);
  });
}

export function generateAutoConditionEvents(teamKey, squad, conditions) {
  const fieldPlayers = squad.titulars.filter(player => player.pos !== "GOL");
  const allStarters = squad.titulars;
  const cards = [];
  const injuries = [];
  const averageEnergy = allStarters.length
    ? allStarters.reduce((sum, player) => sum + player.condition.energy, 0) / allStarters.length
    : MAX_ENERGY;

  if (fieldPlayers.length && Math.random() < 0.75) cards.push(createCardEvent(teamKey, fieldPlayers, "yellow"));
  if (fieldPlayers.length && Math.random() < 0.28) cards.push(createCardEvent(teamKey, fieldPlayers, "yellow"));
  if (fieldPlayers.length && Math.random() < 0.07) cards.push(createCardEvent(teamKey, fieldPlayers, "red"));

  const averageRisk = allStarters.length
    ? allStarters.reduce((sum, player) => sum + getInjuryRiskMultiplier(player.physical), 0) / allStarters.length
    : 1;
  const injuryChance = (averageEnergy < 55 ? 0.18 : averageEnergy < 70 ? 0.12 : 0.07) * averageRisk;
  if (allStarters.length && Math.random() < injuryChance) {
    const sortedRisk = [...allStarters].sort((a, b) => {
      const riskA = (100 - a.condition.energy) * getInjuryRiskMultiplier(a.physical);
      const riskB = (100 - b.condition.energy) * getInjuryRiskMultiplier(b.physical);
      return riskB - riskA;
    });
    const injured = sortedRisk[Math.floor(Math.random() * Math.min(5, sortedRisk.length))];
    if (canAddInjury(teamKey, conditions, injured.id)) {
      injuries.push({
        teamKey,
        playerId: injured.id,
        player: injured.name,
        duration: randomInjuryDuration()
      });
    }
  }

  return { cards, injuries, usedSubIds: [] };
}

export function resetYellowsAfterQuarterFinal(conditions) {
  Object.values(conditions).forEach(teamConditions => {
    Object.values(teamConditions).forEach(condition => {
      condition.yellowCards = 0;
    });
  });
}

export function getTeamConditionSummary(teamKey, conditions) {
  const teamConditions = conditions?.[teamKey] || {};
  const values = Object.values(teamConditions);
  const injured = values.filter(condition => condition.injuryGames > 0).length;
  const suspended = values.filter(condition => condition.suspensionGames > 0).length;
  const tired = values.filter(condition => condition.energy < 70 && isConditionAvailable(condition)).length;
  const averageEnergy = values.length
    ? Math.round(values.reduce((sum, condition) => sum + condition.energy, 0) / values.length)
    : MAX_ENERGY;
  return { injured, suspended, tired, averageEnergy };
}

export function getConditionAlerts(teamKey, conditions) {
  const summary = getTeamConditionSummary(teamKey, conditions);
  const alerts = [];
  if (summary.injured) alerts.push(`${summary.injured} lesionado${summary.injured > 1 ? "s" : ""}`);
  if (summary.suspended) alerts.push(`${summary.suspended} suspenso${summary.suspended > 1 ? "s" : ""}`);
  if (summary.averageEnergy < 72 || summary.tired >= 4) alerts.push("elenco cansado");
  if (!alerts.length) alerts.push("sem baixas");
  return alerts;
}

export function clearYellowsForTeam(teamKey, conditions) {
  Object.values(conditions[teamKey] || {}).forEach(condition => {
    condition.yellowCards = 0;
  });
}

function createCardEvent(teamKey, players, card) {
  const player = players[Math.floor(Math.random() * players.length)];
  return { teamKey, playerId: player.id, player: player.name, card };
}

function getStoredPhysicalProfile(teamKey, playerId) {
  const player = teamsData[teamKey]?.players.find(candidate => candidate.id === playerId);
  return getPlayerPhysicalProfile(player || { id: playerId, pos: "MEI", force: 75 });
}

function getCondition(teamKey, playerId, conditions) {
  return conditions?.[teamKey]?.[playerId] || {
    energy: MAX_ENERGY,
    injuryGames: 0,
    suspensionGames: 0,
    yellowCards: 0
  };
}

function canAddInjury(teamKey, conditions, playerId, additionalUnavailable = new Set()) {
  const players = teamsData[teamKey]?.players || [];
  const availableAfter = players.filter(player => {
    if (player.id === playerId || additionalUnavailable.has(player.id)) return false;
    const condition = conditions[teamKey]?.[player.id];
    return condition ? isConditionAvailable(condition) : true;
  });
  return availableAfter.length >= 11 && availableAfter.some(player => player.pos === "GOL");
}

function randomInjuryDuration() {
  const roll = Math.random();
  if (roll < 0.58) return 1;
  if (roll < 0.86) return 2;
  return 3 + Math.floor(Math.random() * 3);
}

function clampEnergy(value) {
  return Math.max(0, Math.min(MAX_ENERGY, Math.round(value)));
}

function sortByEffectiveForce(a, b) {
  return b.force - a.force || a.strengthOrder - b.strengthOrder;
}
