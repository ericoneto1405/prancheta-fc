import { teamsData } from "./teamsData.js";
import { worldCupGroups } from "./worldCupGroups.js";
import { getTeamWithAdjustedForces } from "./strengthRules.js";
import { getDefaultTeamTactic } from "./teamTactics.js";
import {
  applyPostMatchCondition,
  buildConditionedSquad,
  generateAutoConditionEvents
} from "./playerCondition.js";

export const TEAM_POTS = {
  argentyna: { pot: "A", multiplier: 1.0 },
  brazyl: { pot: "A", multiplier: 1.0 },
  "frança": { pot: "A", multiplier: 1.0 },
  hespanha: { pot: "A", multiplier: 1.0 },
  inglaterra: { pot: "A", multiplier: 1.0 },
  portugal: { pot: "A", multiplier: 1.0 },
  paisesBaixos: { pot: "A", multiplier: 1.0 },
  belgica: { pot: "A", multiplier: 1.0 },
  germania: { pot: "A", multiplier: 1.0 },
  uruguay: { pot: "A", multiplier: 1.0 },
  croacia: { pot: "A", multiplier: 1.0 },
  estadosUnidos: { pot: "A", multiplier: 1.0 },
  mexico: { pot: "B", multiplier: 1.3 },
  colombia: { pot: "B", multiplier: 1.3 },
  marrocos: { pot: "B", multiplier: 1.3 },
  japao: { pot: "B", multiplier: 1.3 },
  senegal: { pot: "B", multiplier: 1.3 },
  suica: { pot: "B", multiplier: 1.3 },
  austria: { pot: "B", multiplier: 1.3 },
  suecia: { pot: "B", multiplier: 1.3 },
  coreiaDoSul: { pot: "B", multiplier: 1.3 },
  equador: { pot: "B", multiplier: 1.3 },
  turquia: { pot: "B", multiplier: 1.3 },
  canada: { pot: "B", multiplier: 1.3 },
  tchequia: { pot: "C", multiplier: 1.7 },
  australia: { pot: "C", multiplier: 1.7 },
  ira: { pot: "C", multiplier: 1.7 },
  egito: { pot: "C", multiplier: 1.7 },
  argelia: { pot: "C", multiplier: 1.7 },
  paraguai: { pot: "C", multiplier: 1.7 },
  escocia: { pot: "C", multiplier: 1.7 },
  tunisia: { pot: "C", multiplier: 1.7 },
  costaDoMarfim: { pot: "C", multiplier: 1.7 },
  noruega: { pot: "C", multiplier: 1.7 },
  panama: { pot: "C", multiplier: 1.7 },
  bosniaHerzegovina: { pot: "D", multiplier: 2.5 },
  uzbequistao: { pot: "D", multiplier: 2.5 },
  jordania: { pot: "D", multiplier: 2.5 },
  caboVerde: { pot: "D", multiplier: 2.5 },
  curacao: { pot: "D", multiplier: 2.5 },
  catar: { pot: "D", multiplier: 2.5 },
  arabiaSaudita: { pot: "D", multiplier: 2.5 },
  africaDoSul: { pot: "D", multiplier: 2.5 },
  iraque: { pot: "D", multiplier: 2.5 },
  congo: { pot: "D", multiplier: 2.5 },
  haiti: { pot: "D", multiplier: 2.5 },
  gana: { pot: "D", multiplier: 2.5 },
  novaZelandia: { pot: "D", multiplier: 2.5 }
};

export const STAGE_POINTS = {
  champion: 1000,
  runnerUp: 800,
  thirdPlace: 700,
  fourthPlace: 600,
  quarterFinal: 450,
  roundOf16: 300,
  roundOf32: 150,
  group: 50
};

export const STAGE_LABELS = {
  champion: "Campeao",
  runnerUp: "Vice-campeao",
  thirdPlace: "3º lugar",
  fourthPlace: "4º lugar",
  quarterFinal: "Quartas de final",
  roundOf16: "Oitavas de final",
  roundOf32: "Dezesseis-avos de final",
  group: "Fase de grupos"
};

const GROUP_ROUNDS = [
  [[0, 1], [2, 3]],
  [[0, 2], [1, 3]],
  [[0, 3], [1, 2]]
];

export function getTeamKeyByRealName(realName) {
  return Object.keys(teamsData).find(key => teamsData[key].realName === realName);
}

export function getTeamGroup(teamKey) {
  const team = teamsData[teamKey];
  return worldCupGroups.find(group => group.teams.includes(team.realName));
}

export function createEmptyStats() {
  const stats = {};
  Object.keys(teamsData).forEach(key => {
    stats[key] = { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, gd: 0, points: 0 };
  });
  return stats;
}

export function createPlayerStats() {
  return { goals: {}, assists: {} };
}

export function getGroupSchedule(groupData) {
  if (groupData.rounds) {
    return groupData.rounds.map(round => {
      return round.map(([homeName, awayName]) => [
        getTeamKeyByRealName(homeName),
        getTeamKeyByRealName(awayName)
      ]);
    });
  }

  const keys = groupData.teams.map(getTeamKeyByRealName).filter(Boolean);
  return GROUP_ROUNDS.map(round => round.map(([a, b]) => [keys[a], keys[b]]));
}

export function recordMatch(stats, playerStats, result) {
  const home = stats[result.homeKey];
  const away = stats[result.awayKey];
  home.played++;
  away.played++;
  home.gf += result.homeGoals;
  home.ga += result.awayGoals;
  away.gf += result.awayGoals;
  away.ga += result.homeGoals;
  home.gd = home.gf - home.ga;
  away.gd = away.gf - away.ga;

  if (result.homeGoals > result.awayGoals) {
    home.wins++;
    away.losses++;
    home.points += 3;
  } else if (result.awayGoals > result.homeGoals) {
    away.wins++;
    home.losses++;
    away.points += 3;
  } else {
    home.draws++;
    away.draws++;
    home.points++;
    away.points++;
  }

  (result.goals || []).forEach(goal => {
    const goalKey = `${goal.teamKey}:${goal.player}`;
    playerStats.goals[goalKey] = (playerStats.goals[goalKey] || 0) + 1;
    if (goal.assist) {
      const assistKey = `${goal.teamKey}:${goal.assist}`;
      playerStats.assists[assistKey] = (playerStats.assists[assistKey] || 0) + 1;
    }
  });
}

export function sortTeams(teamKeys, stats) {
  return [...teamKeys].sort((a, b) => {
    const sa = stats[a];
    const sb = stats[b];
    return sb.points - sa.points || sb.gd - sa.gd || sb.gf - sa.gf || teamsData[a].realName.localeCompare(teamsData[b].realName);
  });
}

export function getQualifiedTeams(stats) {
  const qualified = [];
  const thirdPlaces = [];

  worldCupGroups.forEach(group => {
    const keys = group.teams.map(getTeamKeyByRealName).filter(Boolean);
    const sorted = sortTeams(keys, stats);
    qualified.push(sorted[0], sorted[1]);
    thirdPlaces.push(sorted[2]);
  });

  qualified.push(...sortTeams(thirdPlaces, stats).slice(0, 8));
  return sortTeams(qualified, stats).slice(0, 32);
}

export function simulateAutoMatch(homeKey, awayKey, knockout = false, conditions = null) {
  const homeSquad = conditions ? buildConditionedSquad(homeKey, getDefaultTeamTactic(homeKey).formation, TEAM_POTS, conditions) : null;
  const awaySquad = conditions ? buildConditionedSquad(awayKey, getDefaultTeamTactic(awayKey).formation, TEAM_POTS, conditions) : null;
  const homeForce = homeSquad ? averageSquadForce(homeSquad) : averageTeamForce(homeKey);
  const awayForce = awaySquad ? averageSquadForce(awaySquad) : averageTeamForce(awayKey);
  let homeGoals = weightedGoals(homeForce, awayForce);
  let awayGoals = weightedGoals(awayForce, homeForce);
  let decidedByPenalties = false;
  let winnerKey = null;
  const homeEvents = homeSquad ? generateAutoConditionEvents(homeKey, homeSquad, conditions) : emptyConditionEvents();
  const awayEvents = awaySquad ? generateAutoConditionEvents(awayKey, awaySquad, conditions) : emptyConditionEvents();

  if (knockout && homeGoals === awayGoals) {
    decidedByPenalties = Math.random() < 0.55;
    winnerKey = Math.random() < homeForce / (homeForce + awayForce) ? homeKey : awayKey;
  } else {
    winnerKey = homeGoals >= awayGoals ? homeKey : awayKey;
  }

  if (conditions) {
    applyPostMatchCondition({
      teamKey: homeKey,
      conditions,
      starters: homeSquad.titulars,
      bench: homeSquad.reserves,
      ...homeEvents
    });
    applyPostMatchCondition({
      teamKey: awayKey,
      conditions,
      starters: awaySquad.titulars,
      bench: awaySquad.reserves,
      ...awayEvents
    });
  }

  return {
    homeKey,
    awayKey,
    homeGoals,
    awayGoals,
    winnerKey,
    decidedByPenalties,
    goals: createGoalEvents(homeKey, homeGoals, homeSquad).concat(createGoalEvents(awayKey, awayGoals, awaySquad)),
    cards: homeEvents.cards.concat(awayEvents.cards),
    injuries: homeEvents.injuries.concat(awayEvents.injuries)
  };
}

function averageTeamForce(teamKey) {
  const team = getTeamWithAdjustedForces(teamKey, teamsData[teamKey], TEAM_POTS);
  const players = team.players || [];
  const total = players.reduce((sum, player) => sum + player.force, 0);
  return total / Math.max(players.length, 1);
}

function averageSquadForce(squad) {
  const players = squad.titulars.length ? squad.titulars : squad.players;
  const total = players.reduce((sum, player) => sum + player.force, 0);
  return total / Math.max(players.length, 1);
}

function weightedGoals(attackForce, defenseForce) {
  const base = 0.55 + (attackForce / Math.max(defenseForce, 1)) * 0.85;
  const roll = Math.random() * base + Math.random() * 1.5;
  return Math.max(0, Math.min(6, Math.floor(roll)));
}

function createGoalEvents(teamKey, count, squad = null) {
  const team = squad || getTeamWithAdjustedForces(teamKey, teamsData[teamKey], TEAM_POTS);
  const basePlayers = squad ? squad.titulars : team.players;
  const players = basePlayers.filter(player => player.pos !== "GOL");
  const attackers = players.filter(player => player.pos === "ATA");
  const creators = players.filter(player => player.pos === "MEI" || player.pos === "ATA");
  const events = [];

  for (let i = 0; i < count; i++) {
    const scorerPool = attackers.length ? attackers : players;
    const scorer = scorerPool[Math.floor(Math.random() * scorerPool.length)];
    const assistPool = creators.filter(player => player.id !== scorer.id);
    const assist = assistPool.length ? assistPool[Math.floor(Math.random() * assistPool.length)].name : null;
    events.push({ teamKey, player: scorer.name, assist });
  }

  return events;
}

function emptyConditionEvents() {
  return { cards: [], injuries: [], usedSubIds: [] };
}

export function createManualResult(homeKey, awayKey, results, knockout = false) {
  let winnerKey = null;
  let decidedByPenalties = false;

  if (results.scoreA > results.scoreB) winnerKey = homeKey;
  if (results.scoreB > results.scoreA) winnerKey = awayKey;

  if (knockout && !winnerKey) {
    decidedByPenalties = true;
    winnerKey = Math.random() < 0.5 ? homeKey : awayKey;
  }

  return {
    homeKey,
    awayKey,
    homeGoals: results.scoreA,
    awayGoals: results.scoreB,
    winnerKey,
    decidedByPenalties,
    goals: (results.goals || []).map(goal => ({
      teamKey: goal.team === "A" ? homeKey : awayKey,
      player: goal.player,
      assist: goal.assist || null
    })),
    cards: (results.cards || []).map(card => ({
      ...card,
      teamKey: card.team === "A" ? homeKey : awayKey
    })),
    injuries: (results.injuries || []).map(injury => ({
      ...injury,
      teamKey: injury.team === "A" ? homeKey : awayKey
    }))
  };
}

export function calculateCampaignScore(campaign) {
  const teamKey = campaign.teamKey;
  const stageReached = campaign.stageReached;
  const basePoints = STAGE_POINTS[stageReached] || 0;
  const multiplier = TEAM_POTS[teamKey]?.multiplier || 1;
  const teamStats = campaign.stats[teamKey];
  const allStats = Object.values(campaign.stats).filter(stat => stat.played > 0);
  const bonusItems = [];

  if (!campaign.results.some(result => result.involvesPlayer && result.playerLostInRegularTime)) {
    bonusItems.push({ label: "Invicto", points: 150 });
  }

  const bestAttack = Math.max(...allStats.map(stat => stat.gf));
  if (teamStats.gf === bestAttack) bonusItems.push({ label: "Melhor ataque", points: 100 });

  const bestDefense = Math.min(...allStats.map(stat => stat.ga));
  if (teamStats.ga === bestDefense) bonusItems.push({ label: "Melhor defesa", points: 100 });

  if (hasLeaderInTeam(campaign.playerStats.goals, teamKey)) bonusItems.push({ label: "Artilheiro no seu time", points: 50 });
  if (hasLeaderInTeam(campaign.playerStats.assists, teamKey)) bonusItems.push({ label: "Lider de assistencias no seu time", points: 50 });

  const blowouts = campaign.results.filter(result => result.involvesPlayer && result.playerGoalDiff >= 4).length;
  if (blowouts > 0) bonusItems.push({ label: `Goleadas (${blowouts})`, points: blowouts * 20 });

  if (campaign.penaltyWins > 0) bonusItems.push({ label: `Vitorias nos penaltis (${campaign.penaltyWins})`, points: campaign.penaltyWins * 10 });

  const bonusPoints = bonusItems.reduce((sum, item) => sum + item.points, 0);
  const finalScore = Math.round(basePoints * multiplier + bonusPoints);

  return {
    stageReached,
    stageLabel: STAGE_LABELS[stageReached],
    basePoints,
    multiplier,
    bonusPoints,
    bonusItems,
    finalScore
  };
}

function hasLeaderInTeam(map, teamKey) {
  const entries = Object.entries(map);
  if (!entries.length) return false;
  const max = Math.max(...entries.map(([, value]) => value));
  return entries.some(([key, value]) => value === max && key.startsWith(`${teamKey}:`));
}
