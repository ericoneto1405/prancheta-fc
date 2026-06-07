const POT_STRENGTH_RULES = {
  A: {
    highlights: 3,
    star: [87, 92],
    starter: [81, 86],
    reserve: [76, 80]
  },
  B: {
    highlights: 2,
    star: [80, 84],
    starter: [75, 79],
    reserve: [70, 74]
  },
  C: {
    highlights: 2,
    star: [75, 79],
    starter: [69, 74],
    reserve: [64, 68]
  },
  D: {
    highlights: 1,
    star: [68, 73],
    starter: [61, 67],
    reserve: [55, 60]
  }
};

const SUPERSTARS = {
  noruega: [
    { pos: "ATA", force: 92 },
    { pos: "MEI", force: 90 }
  ],
  suecia: [
    { pos: "ATA", force: 89 }
  ],
  marrocos: [
    { pos: "DEF", force: 89 },
    { pos: "MEI", force: 88 }
  ],
  colombia: [
    { pos: "ATA", force: 88 }
  ],
  canada: [
    { pos: "DEF", force: 88 }
  ],
  coreiaDoSul: [
    { pos: "DEF", force: 88 }
  ],
  egito: [
    { pos: "ATA", force: 89 }
  ]
};

const FORMATION_REQUIREMENTS = {
  "4-4-2": { GOL: 1, DEF: 4, MEI: 4, ATA: 2 },
  "4-3-3": { GOL: 1, DEF: 4, MEI: 3, ATA: 3 },
  "3-4-3": { GOL: 1, DEF: 3, MEI: 4, ATA: 3 },
  "3-5-2": { GOL: 1, DEF: 3, MEI: 5, ATA: 2 },
  "4-5-1": { GOL: 1, DEF: 4, MEI: 5, ATA: 1 },
  "5-4-1": { GOL: 1, DEF: 5, MEI: 4, ATA: 1 },
  "4-1-4-1": { GOL: 1, DEF: 4, MEI: 5, ATA: 1 },
  "4-2-3-1": { GOL: 1, DEF: 4, MEI: 5, ATA: 1 }
};

const HIGHLIGHT_POSITION_PRIORITY = ["ATA", "MEI", "DEF", "GOL"];

export function getFormationRequirements(formationName = "4-4-2") {
  return FORMATION_REQUIREMENTS[formationName] || FORMATION_REQUIREMENTS["4-4-2"];
}

export function getTeamWithAdjustedForces(teamKey, team, teamPots, formationName = "4-4-2") {
  const pot = teamPots[teamKey]?.pot || "D";
  const rules = POT_STRENGTH_RULES[pot] || POT_STRENGTH_RULES.D;
  const players = team.players.map((player, index) => ({
    ...player,
    originalForce: player.force,
    strengthCategory: "reserve",
    strengthOrder: index
  }));

  const superstarIds = applySuperstars(teamKey, players);
  const highlightIds = pickHighlights(players, rules.highlights, superstarIds);
  const starterIds = pickProjectedStarters(players, formationName);

  players.forEach(player => {
    if (superstarIds.has(player.id)) return;

    if (highlightIds.has(player.id)) {
      player.force = valueFromRange(rules.star, player.strengthOrder);
      player.strengthCategory = "highlight";
      return;
    }

    if (starterIds.has(player.id)) {
      player.force = valueFromRange(rules.starter, player.strengthOrder);
      player.strengthCategory = "starter";
      return;
    }

    player.force = valueFromRange(rules.reserve, player.strengthOrder);
    player.strengthCategory = "reserve";
  });

  return {
    ...team,
    players
  };
}

export function getAdjustedTeamsData(teamsData, teamPots) {
  return Object.fromEntries(
    Object.entries(teamsData).map(([teamKey, team]) => [
      teamKey,
      getTeamWithAdjustedForces(teamKey, team, teamPots)
    ])
  );
}

function applySuperstars(teamKey, players) {
  const superstarIds = new Set();
  const specs = SUPERSTARS[teamKey] || [];

  specs.forEach((spec, index) => {
    const player = players.find(candidate => candidate.pos === spec.pos && !superstarIds.has(candidate.id));
    if (!player) return;

    player.force = spec.force;
    player.strengthCategory = "superstar";
    player.superstarSlot = index + 1;
    superstarIds.add(player.id);
  });

  return superstarIds;
}

function pickHighlights(players, count, blockedIds) {
  const highlights = new Set();

  HIGHLIGHT_POSITION_PRIORITY.forEach(pos => {
    if (highlights.size >= count) return;
    const player = players.find(candidate => candidate.pos === pos && !blockedIds.has(candidate.id) && !highlights.has(candidate.id));
    if (player) highlights.add(player.id);
  });

  players.forEach(player => {
    if (highlights.size >= count) return;
    if (!blockedIds.has(player.id)) highlights.add(player.id);
  });

  return highlights;
}

function pickProjectedStarters(players, formationName) {
  const requirements = getFormationRequirements(formationName);
  const starterIds = new Set();

  Object.entries(requirements).forEach(([pos, amount]) => {
    players
      .filter(player => player.pos === pos)
      .slice(0, amount)
      .forEach(player => starterIds.add(player.id));
  });

  return starterIds;
}

function valueFromRange(range, order) {
  const [min, max] = range;
  const span = max - min + 1;
  return max - (order % span);
}
