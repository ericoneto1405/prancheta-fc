import { teamsData } from "./src/teamsData.js";
import { worldCupGroups } from "./src/worldCupGroups.js";
import { MatchSimulation } from "./src/simulation.js";
import { MatchView } from "./src/matchView.js";
import { getFormationRequirements, getTeamWithAdjustedForces } from "./src/strengthRules.js";
import { getDefaultTeamTactic } from "./src/teamTactics.js";
import {
  applyPostMatchCondition,
  buildConditionedSquad,
  createCampaignConditions,
  getConditionAlerts,
  isPlayerAvailable,
  resetYellowsAfterQuarterFinal
} from "./src/playerCondition.js";
import {
  TEAM_POTS,
  STAGE_LABELS,
  calculateCampaignScore,
  createEmptyStats,
  createManualResult,
  createPlayerStats,
  getGroupSchedule,
  getQualifiedTeams,
  getTeamGroup,
  getTeamKeyByRealName,
  recordMatch,
  simulateAutoMatch,
  sortTeams
} from "./src/tournament.js";

const API_URL = "http://localhost:3011/api";
const ROUND_ORDER = ["roundOf32", "roundOf16", "quarterFinal", "semiFinal", "final"];
const ROUND_NAMES = {
  group: "Fase de grupos",
  roundOf32: "Dezesseis-avos",
  roundOf16: "Oitavas de final",
  quarterFinal: "Quartas de final",
  semiFinal: "Semifinal",
  final: "Final",
  thirdPlace: "Disputa de 3º lugar"
};

document.addEventListener("DOMContentLoaded", () => {
  const screenRules = document.getElementById("screen-rules");
  const screenMenu = document.getElementById("screen-menu");
  const screenSetup = document.getElementById("screen-setup");
  const screenMatch = document.getElementById("screen-match");
  const screenPost = document.getElementById("screen-post");

  const authPanel = document.getElementById("auth-panel");
  const authMessage = document.getElementById("auth-message");
  const authName = document.getElementById("auth-name");
  const authEmail = document.getElementById("auth-email");
  const authPassword = document.getElementById("auth-password");
  const btnLogin = document.getElementById("btn-login");
  const btnRegister = document.getElementById("btn-register");
  const userPanel = document.getElementById("user-panel");
  const userGreeting = document.getElementById("user-greeting");
  const btnLogout = document.getElementById("btn-logout");
  const rankingList = document.getElementById("ranking-list");

  const btnStartNew = document.getElementById("btn-start-new");
  const btnRulesContinue = document.getElementById("btn-rules-continue");
  const btnBackMenu = document.getElementById("btn-back-menu");
  const btnEnterPitch = document.getElementById("btn-enter-pitch");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const campaignSetupInfo = document.getElementById("campaign-setup-info");
  const groupCalendar = document.getElementById("group-calendar");
  const selectedTeamSummary = document.getElementById("selected-team-summary");
  const teamPreviewPanel = document.getElementById("team-preview-panel");
  const teamPreviewTitle = document.getElementById("team-preview-title");
  const teamPreviewMeta = document.getElementById("team-preview-meta");
  const previewTitularsList = document.getElementById("preview-titulars-list");
  const previewReservesList = document.getElementById("preview-reserves-list");

  const selectTeamA = document.getElementById("select-team-a");
  const selectTeamB = document.getElementById("select-team-b");
  const selectFormationA = document.getElementById("select-formation-a");
  const coachTeamList = document.getElementById("coach-team-list");

  const barForceDef = document.getElementById("force-def-bar");
  const valForceDef = document.getElementById("force-def-val");
  const barForceMei = document.getElementById("force-mei-bar");
  const valForceMei = document.getElementById("force-mei-val");
  const barForceAta = document.getElementById("force-ata-bar");
  const valForceAta = document.getElementById("force-ata-val");
  const listTitulars = document.getElementById("titulars-list");
  const listReserves = document.getElementById("reserves-list");
  const countTitulars = document.getElementById("titulars-count");
  const countReserves = document.getElementById("reserves-count");

  const hudNameA = document.getElementById("hud-name-a");
  const hudBadgeA = document.getElementById("hud-badge-a");
  const hudScoreA = document.getElementById("hud-score-a");
  const hudNameB = document.getElementById("hud-name-b");
  const hudBadgeB = document.getElementById("hud-badge-b");
  const hudScoreB = document.getElementById("hud-score-b");
  const hudTimer = document.getElementById("hud-timer");
  const logsFeed = document.getElementById("match-logs-feed");
  const golOverlay = document.getElementById("gol-overlay");
  const golAuthor = document.getElementById("gol-author");
  const golTeamBadge = document.getElementById("gol-team-badge");
  const btnPauseMatch = document.getElementById("btn-pause-match");
  const btnPauseText = document.getElementById("btn-pause-text");
  const btnPauseIcon = document.getElementById("btn-pause-icon");
  const liveSubCount = document.getElementById("live-sub-count");
  const liveStartersList = document.getElementById("live-starters-list");
  const liveBenchList = document.getElementById("live-bench-list");
  const btnConfirmSub = document.getElementById("btn-confirm-sub");

  const postSubtitle = document.getElementById("post-subtitle");
  const postNameA = document.getElementById("post-name-a");
  const postBadgeA = document.getElementById("post-badge-a");
  const postScoreA = document.getElementById("post-score-a");
  const postNameB = document.getElementById("post-name-b");
  const postBadgeB = document.getElementById("post-badge-b");
  const postScoreB = document.getElementById("post-score-b");
  const postGoalsTimeline = document.getElementById("post-goals-timeline");
  const campaignScorePanel = document.getElementById("campaign-score-panel");

  const statValAPossession = document.getElementById("stat-val-a-possession");
  const statValBPossession = document.getElementById("stat-val-b-possession");
  const statBarAPossession = document.getElementById("stat-bar-a-possession");
  const statBarBPossession = document.getElementById("stat-bar-b-possession");
  const statValAShots = document.getElementById("stat-val-a-shots");
  const statValBShots = document.getElementById("stat-val-b-shots");
  const statBarAShots = document.getElementById("stat-bar-a-shots");
  const statBarBShots = document.getElementById("stat-bar-b-shots");
  const statValACorners = document.getElementById("stat-val-a-corners");
  const statValBCorners = document.getElementById("stat-val-b-corners");
  const statBarACorners = document.getElementById("stat-bar-a-corners");
  const statBarBCorners = document.getElementById("stat-bar-b-corners");
  const statValAFouls = document.getElementById("stat-val-a-fouls");
  const statValBFouls = document.getElementById("stat-val-b-fouls");
  const statBarAFouls = document.getElementById("stat-bar-a-fouls");
  const statBarBFouls = document.getElementById("stat-bar-b-fouls");

  let authToken = localStorage.getItem("prancheta_token") || "";
  let currentUser = null;
  let selectedTeamAKey = null;
  let selectedTeamBKey = "marrocos";
  let formationAKey = "4-4-2";
  let postureAKey = "equilibrada";
  let selectedTitularId = null;
  let currentSimulation = null;
  let currentMatchView = null;
  let currentCampaign = null;
  let currentSquadA = { titulars: [], reserves: [], lineup: { GOL: [], DEF: [], MEI: [], ATA: [] } };
  let liveSubOutId = null;
  let liveSubInId = null;
  let liveTeamAConfig = null;
  let liveTeamBConfig = null;

  init();

  async function init() {
    populateTeamSelectors();
    await loadCurrentUser();
    await loadRanking();
    updateAuthUi();
    syncCoachTeamCards();
  }

  function changeScreen(targetScreen) {
    [screenRules, screenMenu, screenSetup, screenMatch, screenPost].forEach(screen => screen.classList.remove("active"));
    targetScreen.classList.add("active");
  }

  async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const response = await fetch(`${API_URL}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Erro de comunicacao com o servidor.");
    return data;
  }

  async function loadCurrentUser() {
    if (!authToken) return;
    try {
      const data = await api("/auth/me");
      currentUser = data.user;
    } catch {
      authToken = "";
      localStorage.removeItem("prancheta_token");
    }
  }

  async function loadRanking() {
    try {
      const data = await api("/ranking");
      renderRanking(data.ranking || []);
    } catch {
      rankingList.innerHTML = '<div class="form-message">Ranking indisponivel. Inicie o servidor.</div>';
    }
  }

  function renderRanking(items) {
    if (!items.length) {
      rankingList.innerHTML = '<div class="form-message">Nenhuma campanha registrada.</div>';
      return;
    }

    rankingList.innerHTML = "";
    items.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "ranking-item";
      row.innerHTML = `
        <strong>${index + 1}</strong>
        <span>${item.playerName}<small>${item.teamName} - ${item.stageReached}</small></span>
        <strong>${item.finalScore}</strong>
      `;
      rankingList.appendChild(row);
    });
  }

  function updateAuthUi() {
    const isLogged = Boolean(currentUser);
    authPanel.classList.toggle("hidden", isLogged);
    userPanel.classList.toggle("hidden", !isLogged);
    btnStartNew.disabled = !isLogged || !selectedTeamAKey;
    if (!isLogged) {
      btnStartNew.textContent = "Entre para jogar";
    } else if (!selectedTeamAKey) {
      btnStartNew.textContent = "Escolha uma seleção";
    } else {
      btnStartNew.textContent = "Assumir Seleção";
    }
    if (isLogged) userGreeting.textContent = `Treinador: ${currentUser.name}`;
  }

  async function submitAuth(mode) {
    authMessage.textContent = "";
    try {
      const body = {
        name: authName.value,
        email: authEmail.value,
        password: authPassword.value
      };
      const data = await api(mode === "register" ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(body)
      });
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem("prancheta_token", authToken);
      authPassword.value = "";
      updateAuthUi();
      await loadRanking();
    } catch (error) {
      authMessage.textContent = error.message;
    }
  }

  function populateTeamSelectors() {
    selectTeamA.innerHTML = "";
    selectTeamB.innerHTML = "";
    const groupedTeamKeys = new Set();

    worldCupGroups.forEach(groupData => {
      const playableTeams = getPlayableTeamsByGroup(groupData);
      if (!playableTeams.length) return;
      appendGroupedTeamOption(selectTeamA, groupData, playableTeams);
      appendGroupedTeamOption(selectTeamB, groupData, playableTeams);
      playableTeams.forEach(([key]) => groupedTeamKeys.add(key));
    });

    Object.entries(teamsData).forEach(([key, team]) => {
      if (groupedTeamKeys.has(key)) return;
      appendTeamOption(selectTeamA, key, team);
      appendTeamOption(selectTeamB, key, team);
    });

    renderCoachTeamList();
  }

  function getPlayableTeamsByGroup(groupData) {
    return Object.entries(teamsData)
      .filter(([, team]) => groupData.teams.includes(team.realName))
      .sort(([, a], [, b]) => groupData.teams.indexOf(a.realName) - groupData.teams.indexOf(b.realName));
  }

  function appendTeamOption(select, key, team) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = `${team.badgeEmoji} ${team.name}`;
    select.appendChild(option);
  }

  function appendGroupedTeamOption(select, groupData, playableTeams) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = `Grupo ${groupData.group}`;
    playableTeams.forEach(([key, team]) => appendTeamOption(optgroup, key, team));
    select.appendChild(optgroup);
  }

  function renderCoachTeamList() {
    coachTeamList.innerHTML = "";
    worldCupGroups.forEach(groupData => {
      const playableTeams = getPlayableTeamsByGroup(groupData);
      if (!playableTeams.length) return;

      const groupBlock = document.createElement("div");
      groupBlock.className = "coach-team-group";
      groupBlock.innerHTML = `<div class="coach-team-group-title">Grupo ${groupData.group}</div>`;
      const cardsGrid = document.createElement("div");
      cardsGrid.className = "coach-team-grid";

      playableTeams.forEach(([key, team]) => {
        const pot = TEAM_POTS[key] || { multiplier: 1 };
        const teamForce = calculateTeamAverageForce(key);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "coach-team-card";
        card.dataset.teamKey = key;
        card.style.setProperty("--team-primary", team.primaryColor || "#0f172a");
        card.style.setProperty("--team-secondary", team.secondaryColor || "#00e5ff");
        card.style.setProperty("--team-text", team.textColor || "#ffffff");
        card.innerHTML = `
          <span class="coach-team-shine"></span>
          <span class="coach-team-badge">${team.badgeEmoji}</span>
          <span class="coach-team-name">${team.name}</span>
          <span class="coach-team-real">${team.realName}</span>
          <span class="coach-team-stats">
            <span><small>Multiplicador</small><strong>x${pot.multiplier}</strong></span>
            <span><small>Força do time</small><strong>${teamForce}</strong></span>
          </span>
        `;
        card.addEventListener("click", () => selectCoachTeam(key));
        cardsGrid.appendChild(card);
      });

      groupBlock.appendChild(cardsGrid);
      coachTeamList.appendChild(groupBlock);
    });
    syncCoachTeamCards();
  }

  function syncCoachTeamCards() {
    document.querySelectorAll(".coach-team-card").forEach(card => {
      card.classList.toggle("active", card.dataset.teamKey === selectedTeamAKey);
    });
    renderSelectedTeamSummary();
  }

  function calculateTeamAverageForce(teamKey) {
    const adjustedTeam = getTeamWithAdjustedForces(teamKey, teamsData[teamKey], TEAM_POTS);
    const total = adjustedTeam.players.reduce((sum, player) => sum + player.force, 0);
    return Math.round(total / adjustedTeam.players.length);
  }

  function selectCoachTeam(teamKey) {
    selectedTeamAKey = teamKey;
    selectTeamA.value = teamKey;
    applyDefaultTactic(teamKey);
    currentCampaign = createCampaign(teamKey);
    selectedTeamBKey = currentCampaign.currentMatch.opponentKey;
    selectTeamB.value = selectedTeamBKey;
    autoLineupTeam(selectedTeamAKey, formationAKey);
    renderCampaignSetupInfo();
    syncCoachTeamCards();
    updateAuthUi();
  }

  function applyDefaultTactic(teamKey) {
    const tactic = getDefaultTeamTactic(teamKey);
    formationAKey = tactic.formation;
    postureAKey = tactic.posture;
    selectFormationA.value = formationAKey;
    syncSetupPostureButtons();
  }

  function syncSetupPostureButtons() {
    document.querySelectorAll("#screen-setup .btn-posture").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.posture === postureAKey);
    });
  }

  function createCampaign(teamKey) {
    const stats = createEmptyStats();
    const playerStats = createPlayerStats();
    const results = [];
    const conditions = createCampaignConditions();
    const playerGroup = getTeamGroup(teamKey);
    const groupSchedule = getGroupSchedule(playerGroup);

    worldCupGroups.forEach(group => {
      if (group.group === playerGroup.group) return;
      getGroupSchedule(group).flat().forEach(([homeKey, awayKey]) => {
        const result = simulateAutoMatch(homeKey, awayKey, false, conditions);
        recordMatch(stats, playerStats, result);
        results.push({ ...result, involvesPlayer: false, round: "group" });
      });
    });

    const campaign = {
      teamKey,
      conditions,
      stats,
      playerStats,
      results,
      stage: "group",
      stageReached: "group",
      groupSchedule,
      groupRoundIndex: 0,
      currentMatch: null,
      currentRound: null,
      currentRoundTeams: [],
      roundWinners: [],
      remainingPairs: [],
      semifinalLosers: [],
      penaltyWins: 0,
      ended: false,
      score: null
    };

    campaign.currentMatch = getNextGroupMatch(campaign);
    return campaign;
  }

  function getNextGroupMatch(campaign) {
    const round = campaign.groupSchedule[campaign.groupRoundIndex];
    const pair = round.find(([a, b]) => a === campaign.teamKey || b === campaign.teamKey);
    const opponentKey = pair[0] === campaign.teamKey ? pair[1] : pair[0];
    return { round: "group", opponentKey };
  }

  function renderCampaignSetupInfo() {
    if (!currentCampaign) {
      campaignSetupInfo.textContent = "Escolha uma selecao para iniciar a campanha.";
      return;
    }

    const team = teamsData[currentCampaign.teamKey];
    const opponent = teamsData[currentCampaign.currentMatch.opponentKey];
    const tactic = getDefaultTeamTactic(currentCampaign.teamKey);
    const alerts = getConditionAlerts(currentCampaign.teamKey, currentCampaign.conditions);
    campaignSetupInfo.innerHTML = `
      Seleção assumida: <strong>${team.badgeEmoji} ${team.realName}</strong><br>
      Próximo jogo: <strong>${ROUND_NAMES[currentCampaign.currentMatch.round]}</strong> contra ${opponent.badgeEmoji} ${opponent.realName}<br>
      Tática padrão: ${tactic.formation} / ${labelPosture(tactic.posture)}<br>
      Condição: ${alerts.map(alert => `<strong>${alert}</strong>`).join(" · ")}
    `;
    renderGroupCalendar();
  }

  function renderSelectedTeamSummary() {
    if (!selectedTeamAKey) {
      selectedTeamSummary.textContent = "Nenhuma seleção escolhida";
      renderTeamPreview();
      return;
    }

    const team = teamsData[selectedTeamAKey];
    selectedTeamSummary.textContent = `${team.badgeEmoji} ${team.realName}`;
    renderTeamPreview();
  }

  function renderTeamPreview() {
    if (!teamPreviewPanel) return;
    if (!selectedTeamAKey) {
      teamPreviewPanel.classList.add("hidden");
      return;
    }

    const team = teamsData[selectedTeamAKey];
    const tactic = getDefaultTeamTactic(selectedTeamAKey);
    const previewSquad = buildAutoLineup(selectedTeamAKey, tactic.formation, false);

    teamPreviewTitle.textContent = `${team.badgeEmoji} ${team.realName} (${team.name})`;
    teamPreviewMeta.textContent = `Tática padrão: ${tactic.formation} / ${labelPosture(tactic.posture)}`;
    renderPreviewPlayerList(previewTitularsList, previewSquad.titulars);
    renderPreviewPlayerList(previewReservesList, previewSquad.reserves);
    teamPreviewPanel.classList.remove("hidden");
  }

  function renderPreviewPlayerList(container, players) {
    container.innerHTML = "";
    players.forEach(player => {
      const row = document.createElement("div");
      row.className = "preview-player-row";
      row.innerHTML = `
        <span class="player-pos-badge ${player.pos}">${player.pos}</span>
        <span>${player.name}</span>
        <strong>${player.force}</strong>
      `;
      container.appendChild(row);
    });
  }

  function labelPosture(posture) {
    if (posture === "ofensiva") return "Ofensiva";
    if (posture === "defensiva") return "Defensiva";
    return "Equilibrada";
  }

  function renderGroupCalendar() {
    if (!currentCampaign || !groupCalendar) return;

    const group = getTeamGroup(currentCampaign.teamKey);
    const schedule = getGroupSchedule(group);
    groupCalendar.innerHTML = `<h4>Calendário do Grupo ${group.group}</h4>`;

    schedule.forEach((round, roundIndex) => {
      const roundBlock = document.createElement("div");
      roundBlock.className = "calendar-round";
      roundBlock.innerHTML = `<strong>Rodada ${roundIndex + 1}</strong>`;

      round.forEach(([homeKey, awayKey]) => {
        const home = teamsData[homeKey];
        const away = teamsData[awayKey];
        const result = findGroupResult(homeKey, awayKey);
        const isCurrent = currentCampaign.currentMatch?.round === "group"
          && currentCampaign.groupRoundIndex === roundIndex
          && [homeKey, awayKey].includes(currentCampaign.teamKey);
        const isUserMatch = [homeKey, awayKey].includes(currentCampaign.teamKey);
        const game = document.createElement("div");
        game.className = `calendar-game${isCurrent ? " current" : ""}${isUserMatch ? " user-team" : ""}`;
        game.innerHTML = `
          <span>${home.badgeEmoji} ${home.realName}</span>
          <strong>${result ? `${result.homeGoals} x ${result.awayGoals}` : "x"}</strong>
          <span>${away.realName} ${away.badgeEmoji}</span>
        `;
        roundBlock.appendChild(game);
      });

      groupCalendar.appendChild(roundBlock);
    });
  }

  function findGroupResult(homeKey, awayKey) {
    const direct = currentCampaign.results.find(result => {
      return result.round === "group" && result.homeKey === homeKey && result.awayKey === awayKey;
    });
    if (direct) return direct;

    const reverse = currentCampaign.results.find(result => {
      return result.round === "group" && result.homeKey === awayKey && result.awayKey === homeKey;
    });
    if (!reverse) return null;

    return {
      ...reverse,
      homeKey,
      awayKey,
      homeGoals: reverse.awayGoals,
      awayGoals: reverse.homeGoals
    };
  }

  function autoLineupTeam(teamKey, formationName) {
    const squad = buildAutoLineup(teamKey, formationName);
    currentSquadA.titulars = squad.titulars;
    currentSquadA.reserves = squad.reserves;
    organizeTitularsBySector();
  }

  function buildAutoLineup(teamKey, formationName, useConditions = true) {
    if (useConditions && currentCampaign?.conditions) {
      return buildConditionedSquad(teamKey, formationName, TEAM_POTS, currentCampaign.conditions);
    }

    const rawTeam = teamsData[teamKey];
    const team = JSON.parse(JSON.stringify(getTeamWithAdjustedForces(teamKey, rawTeam, TEAM_POTS, formationName)));
    const requirements = getFormationRequirements(formationName);

    const byPos = pos => team.players.filter(p => p.pos === pos).sort((a, b) => b.force - a.force);
    const gols = byPos("GOL");
    const defs = byPos("DEF");
    const meis = byPos("MEI");
    const atas = byPos("ATA");

    const titulars = [
      ...gols.splice(0, requirements.GOL),
      ...defs.splice(0, requirements.DEF),
      ...meis.splice(0, requirements.MEI),
      ...atas.splice(0, requirements.ATA)
    ];
    const reserves = [...gols, ...defs, ...meis, ...atas];
    return { titulars, reserves };
  }

  function organizeTitularsBySector() {
    currentSquadA.lineup = { GOL: [], DEF: [], MEI: [], ATA: [] };
    currentSquadA.titulars.forEach(player => {
      currentSquadA.lineup[player.pos]?.push(player);
    });
    updateForcesDisplay();
    renderLineupLists();
  }

  function updateForcesDisplay() {
    const avg = players => !players?.length ? 30 : players.reduce((sum, p) => sum + p.force, 0) / players.length;
    let def = avg(currentSquadA.lineup.DEF);
    let mei = avg(currentSquadA.lineup.MEI);
    let ata = avg(currentSquadA.lineup.ATA);

    if (postureAKey === "ofensiva") {
      ata *= 1.15; mei *= 1.05; def *= 0.9;
    } else if (postureAKey === "defensiva") {
      def *= 1.15; mei *= 0.95; ata *= 0.85;
    }

    const d = Math.round(def);
    const m = Math.round(mei);
    const a = Math.round(ata);
    barForceDef.style.width = `${d}%`;
    valForceDef.textContent = d;
    barForceMei.style.width = `${m}%`;
    valForceMei.textContent = m;
    barForceAta.style.width = `${a}%`;
    valForceAta.textContent = a;
  }

  function renderLineupLists() {
    listTitulars.innerHTML = "";
    listReserves.innerHTML = "";
    countTitulars.textContent = currentSquadA.titulars.length;
    countReserves.textContent = currentSquadA.reserves.length;
    currentSquadA.titulars.forEach(player => listTitulars.appendChild(createPlayerCard(player, true)));
    currentSquadA.reserves.forEach(player => listReserves.appendChild(createPlayerCard(player, false)));
    validateLineup();
  }

  function createPlayerCard(player, isTitular) {
    const card = document.createElement("div");
    const available = !player.condition || isPlayerAvailable(player);
    card.className = `player-card condition-${player.conditionStatus?.type || "available"}${available ? "" : " unavailable"}`;
    if (selectedTitularId === player.id) card.classList.add("selected-for-swap");
    const condition = player.condition;
    const status = player.conditionStatus?.label || "Disponivel";
    const yellowCards = condition?.yellowCards || 0;
    const physical = player.physical || { stamina: 75, recovery: 75, injuryRisk: 50 };
    const forceInfo = player.baseForce ? `${player.baseForce} → ${player.effectiveForce}` : player.force;
    card.innerHTML = `
      <div class="card-left-info">
        <span class="player-pos-badge ${player.pos}">${player.pos}</span>
        <span class="player-card-name">${player.name}</span>
        <span class="player-card-status">${status} · Energia ${condition?.energy ?? 100}% · RES ${physical.stamina} · REC ${physical.recovery} · Risco ${physical.injuryRisk} · CA ${yellowCards}/2</span>
      </div>
      <span class="player-card-force">${forceInfo}</span>
    `;
    card.addEventListener("click", () => {
      if (!available) return;
      if (isTitular) {
        selectedTitularId = selectedTitularId === player.id ? null : player.id;
        renderLineupLists();
      } else if (selectedTitularId) {
        swapPlayers(selectedTitularId, player.id);
        selectedTitularId = null;
      }
    });
    return card;
  }

  function swapPlayers(titularId, reserveId) {
    const titularIndex = currentSquadA.titulars.findIndex(p => p.id === titularId);
    const reserveIndex = currentSquadA.reserves.findIndex(p => p.id === reserveId);
    if (titularIndex === -1 || reserveIndex === -1) return;
    if (currentSquadA.reserves[reserveIndex].condition && !isPlayerAvailable(currentSquadA.reserves[reserveIndex])) return;
    const temp = currentSquadA.titulars[titularIndex];
    currentSquadA.titulars[titularIndex] = currentSquadA.reserves[reserveIndex];
    currentSquadA.reserves[reserveIndex] = temp;
    organizeTitularsBySector();
  }

  function validateLineup() {
    const hasInvalid = currentSquadA.titulars.some(player => player.condition && !isPlayerAvailable(player));
    const hasEnoughPlayers = currentSquadA.titulars.length === 11;
    btnEnterPitch.disabled = hasInvalid || !hasEnoughPlayers;
    btnEnterPitch.textContent = hasInvalid || !hasEnoughPlayers
      ? "AJUSTE A ESCALAÇÃO"
      : "ENTRAR EM CAMPO 🏟️";
  }

  function autoEscalaAdversario(teamKey) {
    const oldSquad = JSON.parse(JSON.stringify(currentSquadA));
    const tactic = getDefaultTeamTactic(teamKey);
    autoLineupTeam(teamKey, tactic.formation);
    const team = teamsData[teamKey];
    const config = {
      name: team.name,
      badgeEmoji: team.badgeEmoji,
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      textColor: team.textColor,
      teamKey,
      formation: tactic.formation,
      lineup: currentSquadA.lineup,
      bench: currentSquadA.reserves,
      starters: currentSquadA.titulars,
      posture: tactic.posture
    };
    currentSquadA = oldSquad;
    renderLineupLists();
    updateForcesDisplay();
    return config;
  }

  function initSimulation() {
    if (!currentCampaign) selectCoachTeam(selectedTeamAKey);

    selectedTeamBKey = currentCampaign.currentMatch.opponentKey;
    const dataTeamA = teamsData[selectedTeamAKey];
    const teamAConfig = {
      name: dataTeamA.name,
      badgeEmoji: dataTeamA.badgeEmoji,
      primaryColor: dataTeamA.primaryColor,
      secondaryColor: dataTeamA.secondaryColor,
      textColor: dataTeamA.textColor,
      teamKey: selectedTeamAKey,
      formation: formationAKey,
      lineup: currentSquadA.lineup,
      bench: currentSquadA.reserves,
      starters: currentSquadA.titulars,
      posture: postureAKey
    };
    const teamBConfig = autoEscalaAdversario(selectedTeamBKey);
    liveTeamAConfig = teamAConfig;
    liveTeamBConfig = teamBConfig;
    liveSubOutId = null;
    liveSubInId = null;

    hudNameA.textContent = teamAConfig.name;
    hudBadgeA.textContent = teamAConfig.badgeEmoji;
    hudScoreA.textContent = "0";
    hudNameB.textContent = teamBConfig.name;
    hudBadgeB.textContent = teamBConfig.badgeEmoji;
    hudScoreB.textContent = "0";
    hudTimer.textContent = "00'";
    logsFeed.innerHTML = "";
    btnPauseText.textContent = "Pausar";
    btnPauseIcon.textContent = "⏸️";

    document.querySelectorAll(".btn-posture-live").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.posture === postureAKey);
    });

    const soccerPitch = document.getElementById("soccer-pitch");
    if (currentMatchView) currentMatchView.destroy();
    currentMatchView = new MatchView(soccerPitch);
    currentMatchView.initMatch(teamAConfig.lineup, teamAConfig.formation, teamBConfig.lineup, teamBConfig.formation, teamAConfig, teamBConfig);
    currentMatchView.setSpeed(400);
    currentMatchView.setPaused(false);
    const isKnockoutMatch = currentCampaign.currentMatch.round !== "group";
    currentSimulation = new MatchSimulation(teamAConfig, teamBConfig, { speed: 400, knockout: isKnockoutMatch });
    renderLiveSubstitutionPanel();

    currentSimulation.start({
      onMinuteChange: minute => hudTimer.textContent = `${String(minute).padStart(2, "0")}'`,
      onGoal: (team, player, minute, scoreA, scoreB) => {
        hudScoreA.textContent = scoreA;
        hudScoreB.textContent = scoreB;
        currentMatchView.updateBallAndPlayers(currentSimulation.possession, "goal", team);
        showGolOverlay(player, team === "A" ? teamAConfig : teamBConfig);
      },
      onPossessionChange: possession => currentMatchView.updateBallAndPlayers(possession, "possession"),
      onShot: (attackingTeam, type, player) => currentMatchView.updateBallAndPlayers(currentSimulation.possession, type, attackingTeam, player),
      onEvent: appendLogItem,
      onLineupChange: () => renderLiveSubstitutionPanel(),
      onBreak: event => {
        if (currentMatchView) currentMatchView.setPaused(true);
        btnPauseText.textContent = event.label;
        btnPauseIcon.textContent = "▶️";
      },
      onInjurySubRequired: event => {
        liveSubOutId = event.player.id;
        liveSubInId = null;
        if (currentMatchView) currentMatchView.setPaused(true);
        btnPauseText.textContent = "Aguardando troca";
        btnPauseIcon.textContent = "⛑️";
        renderLiveSubstitutionPanel();
      },
      onFinish: results => {
        currentMatchView.setPaused(true);
        setTimeout(() => finishCampaignMatch(results, teamAConfig, teamBConfig), 1200);
      }
    });
  }

  function finishCampaignMatch(results, teamAConfig, teamBConfig) {
    const knockout = currentCampaign.currentMatch.round !== "group";
    const manualResult = createManualResult(currentCampaign.teamKey, currentCampaign.currentMatch.opponentKey, results, knockout);
    const playerWon = manualResult.winnerKey === currentCampaign.teamKey || (!knockout && manualResult.homeGoals >= manualResult.awayGoals);
    const playerGoalDiff = manualResult.homeGoals - manualResult.awayGoals;

    if (manualResult.decidedByPenalties && manualResult.winnerKey === currentCampaign.teamKey) {
      currentCampaign.penaltyWins++;
    }

    applyManualConditionUpdates(results, teamAConfig, teamBConfig);
    recordMatch(currentCampaign.stats, currentCampaign.playerStats, manualResult);
    currentCampaign.results.push({
      ...manualResult,
      round: currentCampaign.currentMatch.round,
      involvesPlayer: true,
      playerGoalDiff,
      playerLostInRegularTime: manualResult.homeGoals < manualResult.awayGoals
    });

    advanceCampaignAfterMatch(playerWon);
    showPostMatchSummary(results, teamAConfig, teamBConfig, manualResult);
  }

  function applyManualConditionUpdates(results, teamAConfig, teamBConfig) {
    const byTeam = team => ({
      cards: (results.cards || []).filter(card => card.team === team),
      injuries: (results.injuries || []).filter(injury => injury.team === team),
      usedSubIds: results.usedSubIds?.[team] || [],
      managedStarterIds: results.managedStarterIds?.[team] || []
    });

    applyPostMatchCondition({
      teamKey: teamAConfig.teamKey,
      conditions: currentCampaign.conditions,
      starters: teamAConfig.starters,
      bench: teamAConfig.bench,
      ...byTeam("A")
    });
    applyPostMatchCondition({
      teamKey: teamBConfig.teamKey,
      conditions: currentCampaign.conditions,
      starters: teamBConfig.starters,
      bench: teamBConfig.bench,
      ...byTeam("B")
    });
  }

  function advanceCampaignAfterMatch(playerWon) {
    if (currentCampaign.stage === "group") {
      simulateOtherGroupMatchOfRound();
      currentCampaign.groupRoundIndex++;

      if (currentCampaign.groupRoundIndex < 3) {
        currentCampaign.currentMatch = getNextGroupMatch(currentCampaign);
        return;
      }

      const qualified = getQualifiedTeams(currentCampaign.stats);
      if (!qualified.includes(currentCampaign.teamKey)) {
        endCampaign("group");
        return;
      }

      currentCampaign.currentRoundTeams = qualified;
      prepareKnockoutRound("roundOf32");
      return;
    }

    const round = currentCampaign.currentMatch.round;
    if (round === "thirdPlace") {
      endCampaign(playerWon ? "thirdPlace" : "fourthPlace");
      return;
    }

    if (round === "final") {
      endCampaign(playerWon ? "champion" : "runnerUp");
      return;
    }

    if (!playerWon && round !== "semiFinal") {
      endCampaign(round);
      return;
    }

    currentCampaign.remainingPairs.forEach(pair => simulateKnockoutPair(pair));

    if (!playerWon && round === "semiFinal") {
      currentCampaign.semifinalLosers.push(currentCampaign.teamKey);
      const opponent = currentCampaign.semifinalLosers.find(key => key !== currentCampaign.teamKey);
      currentCampaign.currentMatch = { round: "thirdPlace", opponentKey: opponent };
      currentCampaign.stage = "thirdPlace";
      return;
    }

    currentCampaign.roundWinners.push(currentCampaign.teamKey);
    const nextRound = ROUND_ORDER[ROUND_ORDER.indexOf(round) + 1];
    if (round === "quarterFinal") resetYellowsAfterQuarterFinal(currentCampaign.conditions);
    currentCampaign.currentRoundTeams = currentCampaign.roundWinners;
    prepareKnockoutRound(nextRound);
  }

  function simulateOtherGroupMatchOfRound() {
    const round = currentCampaign.groupSchedule[currentCampaign.groupRoundIndex];
    const pair = round.find(([a, b]) => a !== currentCampaign.teamKey && b !== currentCampaign.teamKey);
    if (!pair) return;
    const result = simulateAutoMatch(pair[0], pair[1], false, currentCampaign.conditions);
    recordMatch(currentCampaign.stats, currentCampaign.playerStats, result);
    currentCampaign.results.push({ ...result, involvesPlayer: false, round: "group" });
  }

  function prepareKnockoutRound(round) {
    currentCampaign.stage = round;
    currentCampaign.currentRound = round;
    currentCampaign.roundWinners = [];
    currentCampaign.remainingPairs = [];
    const teams = currentCampaign.currentRoundTeams;

    for (let i = 0; i < teams.length; i += 2) {
      const pair = [teams[i], teams[i + 1]];
      if (pair.includes(currentCampaign.teamKey)) {
        currentCampaign.currentMatch = { round, opponentKey: pair[0] === currentCampaign.teamKey ? pair[1] : pair[0] };
        currentCampaign.remainingPairs = pairsFromIndex(teams, i + 2);
        return;
      }
      simulateKnockoutPair(pair);
    }
  }

  function pairsFromIndex(teams, start) {
    const pairs = [];
    for (let i = start; i < teams.length; i += 2) pairs.push([teams[i], teams[i + 1]]);
    return pairs;
  }

  function simulateKnockoutPair(pair) {
    if (!pair[0] || !pair[1]) return;
    const result = simulateAutoMatch(pair[0], pair[1], true, currentCampaign.conditions);
    recordMatch(currentCampaign.stats, currentCampaign.playerStats, result);
    currentCampaign.results.push({ ...result, involvesPlayer: false, round: currentCampaign.currentRound });
    currentCampaign.roundWinners.push(result.winnerKey);
    if (currentCampaign.currentRound === "semiFinal") {
      currentCampaign.semifinalLosers.push(result.winnerKey === pair[0] ? pair[1] : pair[0]);
    }
  }

  async function endCampaign(stageReached) {
    currentCampaign.stageReached = stageReached;
    currentCampaign.ended = true;
    currentCampaign.score = calculateCampaignScore(currentCampaign);

    try {
      await api("/campaigns", {
        method: "POST",
        body: JSON.stringify({
          teamKey: currentCampaign.teamKey,
          teamName: teamsData[currentCampaign.teamKey].realName,
          stageReached: currentCampaign.score.stageLabel,
          basePoints: currentCampaign.score.basePoints,
          multiplier: currentCampaign.score.multiplier,
          bonusPoints: currentCampaign.score.bonusPoints,
          finalScore: currentCampaign.score.finalScore,
          details: currentCampaign.score
        })
      });
      await loadRanking();
    } catch (error) {
      currentCampaign.submitError = error.message;
    }
  }

  function showPostMatchSummary(results, teamA, teamB, manualResult) {
    changeScreen(screenPost);
    postSubtitle.textContent = `${ROUND_NAMES[currentCampaign.currentMatch.round]} da Copa`;
    postNameA.textContent = teamA.name;
    postBadgeA.textContent = teamA.badgeEmoji;
    postScoreA.textContent = results.scoreA;
    postNameB.textContent = teamB.name;
    postBadgeB.textContent = teamB.badgeEmoji;
    postScoreB.textContent = results.scoreB;

    postGoalsTimeline.innerHTML = "";
    if (!results.goals.length) {
      postGoalsTimeline.innerHTML = '<div style="text-align:center;color:var(--text-muted);font-size:0.9rem;">Partida sem gols.</div>';
    } else {
      results.goals.forEach(goal => {
        const item = document.createElement("div");
        item.className = `timeline-item ${goal.team === "A" ? "home-goal" : "away-goal"}`;
        item.innerHTML = `<strong>⚽ ${goal.player}</strong> (${goal.minute}')${goal.assist ? ` - assistencia: ${goal.assist}` : ""}`;
        postGoalsTimeline.appendChild(item);
      });
    }

    if (manualResult.decidedByPenalties) {
      const item = document.createElement("div");
      item.className = "timeline-item home-goal";
      item.innerHTML = `<strong>Penaltis:</strong> ${teamsData[manualResult.winnerKey].realName} venceu a disputa.`;
      postGoalsTimeline.appendChild(item);
    }

    (results.injuries || []).forEach(injury => {
      const item = document.createElement("div");
      item.className = "timeline-item";
      item.innerHTML = `<strong>Lesão:</strong> ${injury.player} (${injury.team === "A" ? teamA.name : teamB.name})`;
      postGoalsTimeline.appendChild(item);
    });

    (results.cards || []).forEach(card => {
      const item = document.createElement("div");
      item.className = "timeline-item";
      item.innerHTML = `<strong>${card.card === "red" ? "Vermelho" : "Amarelo"}:</strong> ${card.player} (${card.team === "A" ? teamA.name : teamB.name})`;
      postGoalsTimeline.appendChild(item);
    });

    renderStats(results.stats);
    renderCampaignScorePanel();
  }

  function renderLiveSubstitutionPanel() {
    if (!currentSimulation || !liveStartersList || !liveBenchList) return;
    const state = currentSimulation.getLiveState();
    const starters = ["GOL", "DEF", "MEI", "ATA"].flatMap(pos => state.lineupA[pos] || []);
    const bench = state.benchA || [];
    const pendingInjury = state.pendingInjury;

    liveSubCount.textContent = state.freeSubstitutionMoment
      ? `${state.subsMade.A}/${state.maxSubs} · intervalo livre`
      : `${state.subsMade.A}/${state.maxSubs} · ${state.subOpportunitiesUsed.A}/${state.maxSubOpportunities} momentos`;
    liveStartersList.innerHTML = "";
    liveBenchList.innerHTML = "";

    starters.forEach(player => {
      liveStartersList.appendChild(createLivePlayerButton(player, "out", pendingInjury));
    });
    bench.forEach(player => {
      liveBenchList.appendChild(createLivePlayerButton(player, "in", pendingInjury));
    });

    btnConfirmSub.disabled = !liveSubOutId
      || !liveSubInId
      || state.subsMade.A >= state.maxSubs
      || !currentSimulation.canUseSubOpportunity("A");
  }

  function createLivePlayerButton(player, type, pendingInjury = null) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "live-player-option";
    const selected = type === "out" ? liveSubOutId === player.id : liveSubInId === player.id;
    if (selected) button.classList.add("active");
    const lockedOut = type === "out" && pendingInjury && pendingInjury.playerId !== player.id;
    if (lockedOut) {
      button.disabled = true;
      button.classList.add("disabled");
    }
    const energy = Math.round(player.matchEnergy ?? 100);
    const baseForce = player.matchBaseForce || player.baseForce || player.force;
    const physical = player.physical || { stamina: 75, recovery: 75, injuryRisk: 50 };
    button.innerHTML = `
      <span><strong>${player.pos}</strong> ${player.name}</span>
      <small>${energy}% · ${baseForce}→${player.force} · RES ${physical.stamina}</small>
    `;
    button.addEventListener("click", () => {
      if (lockedOut) return;
      if (type === "out") liveSubOutId = liveSubOutId === player.id ? null : player.id;
      if (type === "in") liveSubInId = liveSubInId === player.id ? null : player.id;
      renderLiveSubstitutionPanel();
    });
    return button;
  }

  function renderCampaignScorePanel() {
    campaignScorePanel.classList.toggle("hidden", !currentCampaign.ended);
    if (!currentCampaign.ended) {
      btnPlayAgain.textContent = "Proxima Partida";
      return;
    }

    const score = currentCampaign.score;
    btnPlayAgain.textContent = "Voltar ao Menu";
    campaignScorePanel.innerHTML = `
      <h3>Campanha encerrada: ${score.stageLabel}</h3>
      <div class="score-line"><span>Base</span><strong>${score.basePoints}</strong></div>
      <div class="score-line"><span>Bonus</span><strong>${score.bonusPoints}</strong></div>
      <div class="score-line"><span>Pontuacao final</span><strong>${score.finalScore}</strong></div>
      ${score.bonusItems.map(item => `<div class="score-line"><span>${item.label}</span><strong>+${item.points}</strong></div>`).join("")}
      ${currentCampaign.submitError ? `<div class="form-message">${currentCampaign.submitError}</div>` : ""}
    `;
  }

  function renderStats(stats) {
    const setBar = (leftValue, rightValue, leftEl, rightEl, leftBar, rightBar, suffix = "") => {
      const total = leftValue + rightValue || 1;
      leftEl.textContent = `${leftValue}${suffix}`;
      rightEl.textContent = `${rightValue}${suffix}`;
      leftBar.style.width = `${(leftValue / total) * 100}%`;
      rightBar.style.width = `${(rightValue / total) * 100}%`;
    };
    setBar(stats.possession[0], stats.possession[1], statValAPossession, statValBPossession, statBarAPossession, statBarBPossession, "%");
    setBar(stats.shots[0], stats.shots[1], statValAShots, statValBShots, statBarAShots, statBarBShots);
    setBar(stats.corners[0], stats.corners[1], statValACorners, statValBCorners, statBarACorners, statBarBCorners);
    setBar(stats.fouls[0], stats.fouls[1], statValAFouls, statValBFouls, statBarAFouls, statBarBFouls);
  }

  function appendLogItem(event) {
    const logItem = document.createElement("div");
    logItem.className = `feed-item ${event.type}`;
    logItem.textContent = event.text;
    logsFeed.appendChild(logItem);
    logsFeed.scrollTop = logsFeed.scrollHeight;
  }

  function showGolOverlay(player, teamConfig) {
    golAuthor.textContent = player;
    golTeamBadge.textContent = `${teamConfig.badgeEmoji} ${teamConfig.name.toUpperCase()}`;
    golOverlay.className = "gol-overlay-active";
    setTimeout(() => {
      golOverlay.className = "gol-overlay-hidden";
      if (currentMatchView) currentMatchView.resetBallToCenter();
    }, 2200);
  }

  btnRulesContinue.addEventListener("click", () => changeScreen(screenMenu));
  btnLogin.addEventListener("click", () => submitAuth("login"));
  btnRegister.addEventListener("click", () => submitAuth("register"));
  btnLogout.addEventListener("click", () => {
    authToken = "";
    currentUser = null;
    currentCampaign = null;
    localStorage.removeItem("prancheta_token");
    updateAuthUi();
  });

  btnStartNew.addEventListener("click", () => {
    if (!currentUser || !selectedTeamAKey) return;
    currentCampaign = createCampaign(selectedTeamAKey);
    selectedTeamBKey = currentCampaign.currentMatch.opponentKey;
    selectTeamB.value = selectedTeamBKey;
    applyDefaultTactic(selectedTeamAKey);
    autoLineupTeam(selectedTeamAKey, formationAKey);
    selectTeamB.disabled = true;
    renderCampaignSetupInfo();
    changeScreen(screenSetup);
  });

  btnBackMenu.addEventListener("click", () => changeScreen(screenMenu));
  selectTeamA.addEventListener("change", event => selectCoachTeam(event.target.value));
  selectFormationA.addEventListener("change", event => {
    formationAKey = event.target.value;
    autoLineupTeam(selectedTeamAKey, formationAKey);
  });

  document.querySelectorAll("#screen-setup .btn-posture").forEach(btn => {
    btn.addEventListener("click", event => {
      document.querySelectorAll("#screen-setup .btn-posture").forEach(item => item.classList.remove("active"));
      event.target.classList.add("active");
      postureAKey = event.target.dataset.posture;
      updateForcesDisplay();
    });
  });

  btnEnterPitch.addEventListener("click", () => {
    changeScreen(screenMatch);
    initSimulation();
  });

  document.querySelectorAll(".btn-posture-live").forEach(btn => {
    btn.addEventListener("click", event => {
      document.querySelectorAll(".btn-posture-live").forEach(item => item.classList.remove("active"));
      event.target.classList.add("active");
      const newPosture = event.target.dataset.posture;
      if (!currentSimulation) return;
      currentSimulation.postureA = newPosture;
      currentSimulation.calculateSectorForces();
      currentSimulation.addLog("info", `[Alteracao Tatica] Voce alterou a postura da sua selecao para: ${newPosture.toUpperCase()}!`);
    });
  });

  document.querySelectorAll(".btn-speed").forEach(btn => {
    btn.addEventListener("click", event => {
      document.querySelectorAll(".btn-speed").forEach(item => item.classList.remove("active"));
      event.target.classList.add("active");
      if (!currentSimulation) return;
      currentSimulation.speed = Number(event.target.dataset.speed);
      if (currentMatchView) currentMatchView.setSpeed(currentSimulation.speed);
      if (currentSimulation.isPlaying) {
        clearInterval(currentSimulation.intervalId);
        currentSimulation.intervalId = setInterval(() => currentSimulation.tick(), currentSimulation.speed);
      }
    });
  });

  btnConfirmSub.addEventListener("click", () => {
    if (!currentSimulation || !liveSubOutId || !liveSubInId) return;
    const result = currentSimulation.substitutePlayer("A", liveSubOutId, liveSubInId);
    if (!result.ok) {
      currentSimulation.addLog("warning", result.message);
      return;
    }

    const state = currentSimulation.getLiveState();
    liveTeamAConfig.lineup = state.lineupA;
    liveTeamAConfig.bench = state.benchA;
    currentMatchView.initMatch(state.lineupA, liveTeamAConfig.formation, state.lineupB, liveTeamBConfig.formation, liveTeamAConfig, liveTeamBConfig);
    currentMatchView.setSpeed(currentSimulation.speed);
    const wasPaused = !currentSimulation.isPlaying;
    currentMatchView.setPaused(wasPaused);
    if (wasPaused && !state.pendingInjury && btnPauseText.textContent === "Aguardando troca") {
      btnPauseText.textContent = "Retomar";
      btnPauseIcon.textContent = "▶️";
    }
    liveSubOutId = null;
    liveSubInId = null;
    renderLiveSubstitutionPanel();
  });

  btnPauseMatch.addEventListener("click", () => {
    if (!currentSimulation) return;
    if (currentSimulation.isPlaying) {
      clearInterval(currentSimulation.intervalId);
      currentSimulation.isPlaying = false;
      if (currentMatchView) currentMatchView.setPaused(true);
      btnPauseText.textContent = "Retomar";
      btnPauseIcon.textContent = "▶️";
      currentSimulation.addLog("info", "Partida pausada pelo treinador.");
    } else {
      currentSimulation.isPlaying = true;
      if (currentMatchView) currentMatchView.setPaused(false);
      btnPauseText.textContent = "Pausar";
      btnPauseIcon.textContent = "⏸️";
      currentSimulation.addLog("info", "A partida e retomada!");
      currentSimulation.intervalId = setInterval(() => currentSimulation.tick(), currentSimulation.speed);
    }
  });

  btnPlayAgain.addEventListener("click", () => {
    if (currentSimulation) currentSimulation.destroy();
    if (currentMatchView) currentMatchView.destroy();
    currentSimulation = null;
    currentMatchView = null;

    if (!currentCampaign || currentCampaign.ended) {
      changeScreen(screenMenu);
      return;
    }

    selectedTeamBKey = currentCampaign.currentMatch.opponentKey;
    selectTeamB.value = selectedTeamBKey;
    autoLineupTeam(selectedTeamAKey, formationAKey);
    renderCampaignSetupInfo();
    changeScreen(screenSetup);
  });
});
