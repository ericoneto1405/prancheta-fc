const POSITION_BASE = {
  GOL: { stamina: 70, recovery: 84, injuryRisk: 34 },
  DEF: { stamina: 76, recovery: 74, injuryRisk: 48 },
  MEI: { stamina: 84, recovery: 76, injuryRisk: 52 },
  ATA: { stamina: 74, recovery: 72, injuryRisk: 58 }
};

export function getPlayerPhysicalProfile(player) {
  const base = POSITION_BASE[player.pos] || POSITION_BASE.MEI;
  const force = player.baseForce || player.force || 75;
  const order = player.strengthOrder || 0;
  const qualityBonus = Math.max(-6, Math.min(8, Math.round((force - 75) / 2)));
  const variation = deterministicVariation(player.id || player.name || String(order));
  const categoryBonus = getCategoryBonus(player.strengthCategory);

  return {
    stamina: clamp(base.stamina + qualityBonus + categoryBonus.stamina + variation.stamina),
    recovery: clamp(base.recovery + Math.round(qualityBonus / 2) + categoryBonus.recovery + variation.recovery),
    injuryRisk: clamp(base.injuryRisk - Math.round(qualityBonus / 2) + categoryBonus.injuryRisk + variation.injuryRisk)
  };
}

export function getRecoveryAmount(profile, baseAmount) {
  return Math.max(8, Math.round(baseAmount * (0.75 + profile.recovery / 200)));
}

export function getFatigueAmount(profile, baseAmount) {
  return Math.max(4, Math.round(baseAmount * (1.25 - profile.stamina / 200)));
}

export function getMinuteDrain(profile, baseDrain) {
  return Math.max(0.2, Math.round(baseDrain * (1.22 - profile.stamina / 210) * 100) / 100);
}

export function getInjuryRiskMultiplier(profile) {
  return 0.65 + profile.injuryRisk / 100;
}

function getCategoryBonus(category) {
  if (category === "superstar") return { stamina: 6, recovery: 5, injuryRisk: -4 };
  if (category === "highlight") return { stamina: 3, recovery: 2, injuryRisk: -2 };
  if (category === "starter") return { stamina: 1, recovery: 1, injuryRisk: 0 };
  return { stamina: -1, recovery: 0, injuryRisk: 2 };
}

function deterministicVariation(seed) {
  const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    stamina: (hash % 9) - 4,
    recovery: (Math.floor(hash / 3) % 9) - 4,
    injuryRisk: (Math.floor(hash / 7) % 11) - 5
  };
}

function clamp(value) {
  return Math.max(30, Math.min(95, Math.round(value)));
}
