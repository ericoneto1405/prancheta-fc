import { teamsData } from './src/teamsData.js';
import { worldCupGroups } from './src/worldCupGroups.js';
import { MatchSimulation } from './src/simulation.js';
import { MatchView } from './src/matchView.js';

document.addEventListener('DOMContentLoaded', () => {
  // --- SELEÇÃO DE ELEMENTOS DO DOM ---
  
  // Telas
  const screenMenu = document.getElementById('screen-menu');
  const screenSetup = document.getElementById('screen-setup');
  const screenMatch = document.getElementById('screen-match');
  const screenPost = document.getElementById('screen-post');

  // Botões de Navegação
  const btnStartNew = document.getElementById('btn-start-new');
  const btnBackMenu = document.getElementById('btn-back-menu');
  const btnEnterPitch = document.getElementById('btn-enter-pitch');
  const btnPlayAgain = document.getElementById('btn-play-again');

  // Seletores Pré-Jogo
  const selectTeamA = document.getElementById('select-team-a');
  const selectTeamB = document.getElementById('select-team-b');
  const selectFormationA = document.getElementById('select-formation-a');
  const coachTeamList = document.getElementById('coach-team-list');
  
  // Exibidores de Força do Time A
  const barForceDef = document.getElementById('force-def-bar');
  const valForceDef = document.getElementById('force-def-val');
  const barForceMei = document.getElementById('force-mei-bar');
  const valForceMei = document.getElementById('force-mei-val');
  const barForceAta = document.getElementById('force-ata-bar');
  const valForceAta = document.getElementById('force-ata-val');

  // Listas de Jogadores (Setup)
  const listTitulars = document.getElementById('titulars-list');
  const listReserves = document.getElementById('reserves-list');
  const countTitulars = document.getElementById('titulars-count');
  const countReserves = document.getElementById('reserves-count');

  // Placar / HUD Simulação
  const hudNameA = document.getElementById('hud-name-a');
  const hudBadgeA = document.getElementById('hud-badge-a');
  const hudScoreA = document.getElementById('hud-score-a');
  const hudNameB = document.getElementById('hud-name-b');
  const hudBadgeB = document.getElementById('hud-badge-b');
  const hudScoreB = document.getElementById('hud-score-b');
  const hudTimer = document.getElementById('hud-timer');
  const logsFeed = document.getElementById('match-logs-feed');
  const golOverlay = document.getElementById('gol-overlay');
  const golAuthor = document.getElementById('gol-author');
  const golTeamBadge = document.getElementById('gol-team-badge');

  // Controles ao Vivo
  const btnPauseMatch = document.getElementById('btn-pause-match');
  const btnPauseText = document.getElementById('btn-pause-text');
  const btnPauseIcon = document.getElementById('btn-pause-icon');
  
  // Pós-Jogo HUD
  const postNameA = document.getElementById('post-name-a');
  const postBadgeA = document.getElementById('post-badge-a');
  const postScoreA = document.getElementById('post-score-a');
  const postNameB = document.getElementById('post-name-b');
  const postBadgeB = document.getElementById('post-badge-b');
  const postScoreB = document.getElementById('post-score-b');
  const postGoalsTimeline = document.getElementById('post-goals-timeline');

  // Barras de Estatísticas
  const statValAPossession = document.getElementById('stat-val-a-possession');
  const statValBPossession = document.getElementById('stat-val-b-possession');
  const statBarAPossession = document.getElementById('stat-bar-a-possession');
  const statBarBPossession = document.getElementById('stat-bar-b-possession');

  const statValAShots = document.getElementById('stat-val-a-shots');
  const statValBShots = document.getElementById('stat-val-b-shots');
  const statBarAShots = document.getElementById('stat-bar-a-shots');
  const statBarBShots = document.getElementById('stat-bar-b-shots');

  const statValACorners = document.getElementById('stat-val-a-corners');
  const statValBCorners = document.getElementById('stat-val-b-corners');
  const statBarACorners = document.getElementById('stat-bar-a-corners');
  const statBarBCorners = document.getElementById('stat-bar-b-corners');

  const statValAFouls = document.getElementById('stat-val-a-fouls');
  const statValBFouls = document.getElementById('stat-val-b-fouls');
  const statBarAFouls = document.getElementById('stat-bar-a-fouls');
  const statBarBFouls = document.getElementById('stat-bar-b-fouls');

  // --- ESTADO DA APLICAÇÃO ---
  let selectedTeamAKey = 'brazyl';
  let selectedTeamBKey = 'argentyna';
  let formationAKey = '4-4-2';
  let postureAKey = 'equilibrada';
  
  // Elencos atuais da tela de escalação
  let currentSquadA = {
    titulars: [], // Array de jogadores titulares (exatamente 11)
    reserves: [],  // Array de jogadores reservas (exatamente 5)
    lineup: { GOL: [], DEF: [], MEI: [], ATA: [] } // Organizado por setor
  };

  let selectedTitularId = null; // Guardar id para substituição pré-jogo
  let currentSimulation = null;
  let currentMatchView = null;
  let hasCoachTeamChoice = false;

  // --- NAVEGAÇÃO ENTRE TELAS ---
  function changeScreen(targetScreen) {
    [screenMenu, screenSetup, screenMatch, screenPost].forEach(s => s.classList.remove('active'));
    targetScreen.classList.add('active');
  }

  // --- CONFIGURAÇÕES DE DADOS (TIME / ESCALAÇÃO) ---

  function getPlayableTeamsByGroup(groupData) {
    return Object.entries(teamsData)
      .filter(([, team]) => groupData.teams.includes(team.realName))
      .sort(([, teamA], [, teamB]) => {
        return groupData.teams.indexOf(teamA.realName) - groupData.teams.indexOf(teamB.realName);
      });
  }

  function appendTeamOption(select, key, team) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = `${team.badgeEmoji} ${team.name}`;
    select.appendChild(option);
  }

  function appendGroupedTeamOption(select, groupData, playableTeams) {
    const groupLabel = `Grupo ${groupData.group}`;
    const optgroup = document.createElement('optgroup');
    optgroup.label = groupLabel;

    playableTeams.forEach(([key, team]) => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `${team.badgeEmoji} ${team.name}`;
      optgroup.appendChild(option);
    });

    select.appendChild(optgroup);
  }

  function syncCoachTeamCards() {
    document.querySelectorAll('.coach-team-card').forEach(card => {
      card.classList.toggle('active', hasCoachTeamChoice && card.dataset.teamKey === selectedTeamAKey);
    });
  }

  function selectCoachTeam(teamKey) {
    hasCoachTeamChoice = true;
    selectedTeamAKey = teamKey;
    selectTeamA.value = teamKey;

    if (selectedTeamAKey === selectedTeamBKey) {
      const keys = Object.keys(teamsData);
      const nextKey = keys.find(k => k !== selectedTeamAKey);
      selectedTeamBKey = nextKey;
      selectTeamB.value = nextKey;
    }

    autoLineupTeam(selectedTeamAKey, formationAKey);
    syncCoachTeamCards();
  }

  function renderCoachTeamList() {
    coachTeamList.innerHTML = '';

    worldCupGroups.forEach(groupData => {
      const playableTeams = getPlayableTeamsByGroup(groupData);
      if (playableTeams.length === 0) return;

      const groupBlock = document.createElement('div');
      groupBlock.className = 'coach-team-group';

      const groupTitle = document.createElement('div');
      groupTitle.className = 'coach-team-group-title';
      groupTitle.textContent = `Grupo ${groupData.group}`;
      groupBlock.appendChild(groupTitle);

      const cardsGrid = document.createElement('div');
      cardsGrid.className = 'coach-team-grid';

      playableTeams.forEach(([key, team]) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'coach-team-card';
        card.dataset.teamKey = key;
        card.innerHTML = `
          <span class="coach-team-badge">${team.badgeEmoji}</span>
          <span class="coach-team-name">${team.name}</span>
          <span class="coach-team-real">${team.realName}</span>
        `;
        card.addEventListener('click', () => selectCoachTeam(key));
        cardsGrid.appendChild(card);
      });

      groupBlock.appendChild(cardsGrid);
      coachTeamList.appendChild(groupBlock);
    });

    syncCoachTeamCards();
  }
  
  // Popular Dropdowns de seleções
  function populateTeamSelectors() {
    selectTeamA.innerHTML = '';
    selectTeamB.innerHTML = '';

    const groupedTeamKeys = new Set();

    worldCupGroups.forEach(groupData => {
      const playableTeams = getPlayableTeamsByGroup(groupData);
      if (playableTeams.length === 0) return;

      appendGroupedTeamOption(selectTeamA, groupData, playableTeams);
      appendGroupedTeamOption(selectTeamB, groupData, playableTeams);
      playableTeams.forEach(([key]) => groupedTeamKeys.add(key));
    });

    Object.entries(teamsData).forEach(([key, team]) => {
      if (groupedTeamKeys.has(key)) return;

      appendTeamOption(selectTeamA, key, team);
      appendTeamOption(selectTeamB, key, team);
    });

    // Padrão inicial
    hasCoachTeamChoice = false;
    selectTeamA.value = 'brazyl';
    selectTeamB.value = 'argentyna';
    renderCoachTeamList();
  }

  // Escalar automaticamente o elenco de acordo com a formação
  function autoLineupTeam(teamKey, formationName) {
    const team = JSON.parse(JSON.stringify(teamsData[teamKey])); // Deep clone
    const formation = selectFormationA.options; // apenas para certificar que pegamos a formação correta
    
    // Obter quantidade necessária por posição
    let reqGOL = 1, reqDEF = 4, reqMEI = 4, reqATA = 2;
    if (formationName === '4-3-3') { reqDEF = 4; reqMEI = 3; reqATA = 3; }
    else if (formationName === '3-5-2') { reqDEF = 3; reqMEI = 5; reqATA = 2; }
    else if (formationName === '5-4-1') { reqDEF = 5; reqMEI = 4; reqATA = 1; }
    else if (formationName === '4-2-3-1') { reqDEF = 4; reqMEI = 5; reqATA = 1; }

    const players = team.players;
    const titulars = [];
    const reserves = [];

    // Filtrar jogadores por posição
    const gols = players.filter(p => p.pos === 'GOL').sort((a,b) => b.force - a.force);
    const defs = players.filter(p => p.pos === 'DEF').sort((a,b) => b.force - a.force);
    const meis = players.filter(p => p.pos === 'MEI').sort((a,b) => b.force - a.force);
    const atas = players.filter(p => p.pos === 'ATA').sort((a,b) => b.force - a.force);

    // Escalar titulares
    titulars.push(...gols.splice(0, reqGOL));
    titulars.push(...defs.splice(0, reqDEF));
    titulars.push(...meis.splice(0, reqMEI));
    titulars.push(...atas.splice(0, reqATA));

    // Juntar o resto em reservas
    reserves.push(...gols, ...defs, ...meis, ...atas);

    // Salvar no estado
    currentSquadA.titulars = titulars;
    currentSquadA.reserves = reserves;

    organizeTitularsBySector();
  }

  // Organiza os titulares atuais em setores lógicos (GOL, DEF, MEI, ATA) para a simulação
  function organizeTitularsBySector() {
    currentSquadA.lineup = { GOL: [], DEF: [], MEI: [], ATA: [] };
    
    // Na escalação baseada em Elifoot, respeitamos a posição que a tática exige.
    // Vamos categorizar de acordo com a ordem da formação escolhida.
    // Para simplificar, dividimos os 11 titulares pelas suas posições reais atuais para cálculo.
    currentSquadA.titulars.forEach(p => {
      if (currentSquadA.lineup[p.pos]) {
        currentSquadA.lineup[p.pos].push(p);
      } else {
        currentSquadA.lineup.MEI.push(p); // Fallback
      }
    });

    updateForcesDisplay();
    renderLineupLists();
  }

  // Atualiza a visualização das barras de forças da defesa, meio e ataque do time do usuário
  function updateForcesDisplay() {
    // Calculador simplificado para tela de setup
    const getAvg = (players) => {
      if (!players || players.length === 0) return 30;
      const sum = players.reduce((acc, p) => acc + p.force, 0);
      return sum / players.length;
    };

    let defForce = getAvg(currentSquadA.lineup.DEF);
    let meiForce = getAvg(currentSquadA.lineup.MEI);
    let ataForce = getAvg(currentSquadA.lineup.ATA);
    
    // Influência da postura
    if (postureAKey === 'ofensiva') {
      ataForce *= 1.15;
      meiForce *= 1.05;
      defForce *= 0.90;
    } else if (postureAKey === 'defensiva') {
      defForce *= 1.15;
      meiForce *= 0.95;
      ataForce *= 0.85;
    }

    const d = Math.round(defForce);
    const m = Math.round(meiForce);
    const a = Math.round(ataForce);

    barForceDef.style.width = `${d}%`;
    valForceDef.textContent = d;
    
    barForceMei.style.width = `${m}%`;
    valForceMei.textContent = m;

    barForceAta.style.width = `${a}%`;
    valForceAta.textContent = a;
  }

  // Renderiza as listas de jogadores (cards)
  function renderLineupLists() {
    listTitulars.innerHTML = '';
    listReserves.innerHTML = '';

    countTitulars.textContent = currentSquadA.titulars.length;
    countReserves.textContent = currentSquadA.reserves.length;

    // Titulares
    currentSquadA.titulars.forEach(player => {
      const card = createPlayerCard(player, true);
      listTitulars.appendChild(card);
    });

    // Reservas
    currentSquadA.reserves.forEach(player => {
      const card = createPlayerCard(player, false);
      listReserves.appendChild(card);
    });
  }

  function createPlayerCard(player, isTitular) {
    const card = document.createElement('div');
    card.className = 'player-card';
    card.dataset.id = player.id;

    if (selectedTitularId === player.id) {
      card.classList.add('selected-for-swap');
    }

    card.innerHTML = `
      <div class="card-left-info">
        <span class="player-pos-badge ${player.pos}">${player.pos}</span>
        <span class="player-card-name">${player.name}</span>
      </div>
      <span class="player-card-force">${player.force}</span>
    `;

    card.addEventListener('click', () => {
      if (isTitular) {
        // Selecionar ou deselecionar titular
        if (selectedTitularId === player.id) {
          selectedTitularId = null;
        } else {
          selectedTitularId = player.id;
        }
        renderLineupLists();
      } else {
        // Clicou em um reserva! Se tiver titular selecionado, troca
        if (selectedTitularId !== null) {
          swapPlayers(selectedTitularId, player.id);
          selectedTitularId = null;
        }
      }
    });

    return card;
  }

  // Troca titular por reserva no elenco
  function swapPlayers(titularId, reserveId) {
    const titIdx = currentSquadA.titulars.findIndex(p => p.id === titularId);
    const resIdx = currentSquadA.reserves.findIndex(p => p.id === reserveId);

    if (titIdx !== -1 && resIdx !== -1) {
      // Faz o intercâmbio
      const temp = currentSquadA.titulars[titIdx];
      currentSquadA.titulars[titIdx] = currentSquadA.reserves[resIdx];
      currentSquadA.reserves[resIdx] = temp;

      // Reorganiza e atualiza
      organizeTitularsBySector();
    }
  }

  // Escalador automático simples para o time adversário
  function autoEscalaAdversario(teamKey) {
    const team = JSON.parse(JSON.stringify(teamsData[teamKey]));
    const formationsList = ['4-4-2', '4-3-3', '3-5-2', '5-4-1', '4-2-3-1'];
    const randomFormation = formationsList[Math.floor(Math.random() * formationsList.length)];
    
    let reqGOL = 1, reqDEF = 4, reqMEI = 4, reqATA = 2;
    if (randomFormation === '4-3-3') { reqDEF = 4; reqMEI = 3; reqATA = 3; }
    else if (randomFormation === '3-5-2') { reqDEF = 3; reqMEI = 5; reqATA = 2; }
    else if (randomFormation === '5-4-1') { reqDEF = 5; reqMEI = 4; reqATA = 1; }
    else if (randomFormation === '4-2-3-1') { reqDEF = 4; reqMEI = 5; reqATA = 1; }

    const players = team.players;
    const titulars = { GOL: [], DEF: [], MEI: [], ATA: [] };
    const bench = [];

    const gols = players.filter(p => p.pos === 'GOL').sort((a,b) => b.force - a.force);
    const defs = players.filter(p => p.pos === 'DEF').sort((a,b) => b.force - a.force);
    const meis = players.filter(p => p.pos === 'MEI').sort((a,b) => b.force - a.force);
    const atas = players.filter(p => p.pos === 'ATA').sort((a,b) => b.force - a.force);

    titulars.GOL.push(...gols.splice(0, reqGOL));
    titulars.DEF.push(...defs.splice(0, reqDEF));
    titulars.MEI.push(...meis.splice(0, reqMEI));
    titulars.ATA.push(...atas.splice(0, reqATA));

    bench.push(...gols, ...defs, ...meis, ...atas);

    return {
      name: team.name,
      badgeEmoji: team.badgeEmoji,
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      textColor: team.textColor,
      formation: randomFormation,
      lineup: titulars,
      bench: bench,
      posture: ['defensiva', 'equilibrada', 'ofensiva'][Math.floor(Math.random() * 3)]
    };
  }

  // --- LOGICA DE CONTROLE DA PARTIDA (SIMULAÇÃO) ---
  
  function initSimulation() {
    // 1. Obter dados dos times
    const dataTeamA = teamsData[selectedTeamAKey];
    const dataTeamB = teamsData[selectedTeamBKey];

    // Montar objeto final do Time A
    const teamAConfig = {
      name: dataTeamA.name,
      badgeEmoji: dataTeamA.badgeEmoji,
      primaryColor: dataTeamA.primaryColor,
      secondaryColor: dataTeamA.secondaryColor,
      textColor: dataTeamA.textColor,
      formation: formationAKey,
      lineup: currentSquadA.lineup,
      bench: currentSquadA.reserves,
      posture: postureAKey
    };

    // Escalar time adversário
    const teamBConfig = autoEscalaAdversario(selectedTeamBKey);

    // 2. Configurar HUD da Simulação
    hudNameA.textContent = teamAConfig.name;
    hudBadgeA.textContent = teamAConfig.badgeEmoji;
    hudScoreA.textContent = "0";

    hudNameB.textContent = teamBConfig.name;
    hudBadgeB.textContent = teamBConfig.badgeEmoji;
    hudScoreB.textContent = "0";

    hudTimer.textContent = "00'";
    logsFeed.innerHTML = '';
    btnPauseText.textContent = "Pausar";
    btnPauseIcon.textContent = "⏸️";

    // Resetar botões de postura ao vivo na tela
    document.querySelectorAll('.btn-posture-live').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.posture === postureAKey) {
        btn.classList.add('active');
      }
    });

    // Resetar velocidade inicial
    document.querySelectorAll('.btn-speed').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.speed === "400") btn.classList.add('active');
    });

    // 3. Inicializar View do Campo
    const soccerPitch = document.getElementById('soccer-pitch');
    currentMatchView = new MatchView(soccerPitch);
    currentMatchView.initMatch(
      teamAConfig.lineup, teamAConfig.formation,
      teamBConfig.lineup, teamBConfig.formation,
      teamAConfig, teamBConfig
    );

    // 4. Instanciar e iniciar a simulação matemática
    currentSimulation = new MatchSimulation(teamAConfig, teamBConfig, { speed: 400 });

    // Callbacks do Loop de Simulação
    currentSimulation.start({
      onMinuteChange: (minute) => {
        hudTimer.textContent = `${minute.toString().padStart(2, '0')}'`;
      },
      onGoal: (team, player, minute, scoreA, scoreB) => {
        hudScoreA.textContent = scoreA;
        hudScoreB.textContent = scoreB;
        
        // Disparar animação de overlay
        showGolOverlay(player, team === 'A' ? teamAConfig : teamBConfig);
      },
      onPossessionChange: (possession) => {
        currentMatchView.updateBallAndPlayers(possession, 'possession');
      },
      onShot: (attackingTeam, type) => {
        currentMatchView.updateBallAndPlayers(currentSimulation.possession, type, attackingTeam);
      },
      onEvent: (event) => {
        appendLogItem(event);
      },
      onFinish: (results) => {
        setTimeout(() => {
          showPostMatchSummary(results, teamAConfig, teamBConfig);
        }, 1500);
      }
    });
  }

  function appendLogItem(event) {
    const logItem = document.createElement('div');
    logItem.className = `feed-item ${event.type}`;
    logItem.textContent = event.text;
    
    logsFeed.appendChild(logItem);
    logsFeed.scrollTop = logsFeed.scrollHeight; // Auto scroll para final
  }

  function showGolOverlay(player, teamConfig) {
    golAuthor.textContent = player;
    golTeamBadge.textContent = `${teamConfig.badgeEmoji} ${teamConfig.name.toUpperCase()}`;
    golOverlay.className = 'gol-overlay-active';
    
    // Tocar uma pequena vibração visual ou manter ativo por 2.5s
    setTimeout(() => {
      golOverlay.className = 'gol-overlay-hidden';
      // Bola volta para o centro
      if (currentMatchView) currentMatchView.resetBallToCenter();
    }, 2200);
  }

  // --- TELA DE RESUMO PÓS-JOGO ---
  function showPostMatchSummary(results, teamA, teamB) {
    changeScreen(screenPost);

    postNameA.textContent = teamA.name;
    postBadgeA.textContent = teamA.badgeEmoji;
    postScoreA.textContent = results.scoreA;

    postNameB.textContent = teamB.name;
    postBadgeB.textContent = teamB.badgeEmoji;
    postScoreB.textContent = results.scoreB;

    // Renderizar linha do tempo dos gols
    postGoalsTimeline.innerHTML = '';
    if (results.goals.length === 0) {
      const emptyItem = document.createElement('div');
      emptyItem.style.textAlign = 'center';
      emptyItem.style.color = 'var(--text-muted)';
      emptyItem.style.fontSize = '0.9rem';
      emptyItem.textContent = 'Partida sem gols.';
      postGoalsTimeline.appendChild(emptyItem);
    } else {
      results.goals.forEach(goal => {
        const item = document.createElement('div');
        item.className = `timeline-item ${goal.team === 'A' ? 'home-goal' : 'away-goal'}`;
        
        const sideBadge = goal.team === 'A' ? '⚽' : '⚽';
        item.innerHTML = `<strong>${sideBadge} ${goal.player}</strong> (${goal.minute}')`;
        
        postGoalsTimeline.appendChild(item);
      });
    }

    // Configurar barras de estatísticas
    const stats = results.stats;

    // Posse
    statValAPossession.textContent = `${stats.possession[0]}%`;
    statValBPossession.textContent = `${stats.possession[1]}%`;
    statBarAPossession.style.width = `${stats.possession[0]}%`;
    statBarBPossession.style.width = `${stats.possession[1]}%`;

    // Chutes
    const totalShots = stats.shots[0] + stats.shots[1] || 1;
    statValAShots.textContent = stats.shots[0];
    statValBShots.textContent = stats.shots[1];
    statBarAShots.style.width = `${(stats.shots[0] / totalShots) * 100}%`;
    statBarBShots.style.width = `${(stats.shots[1] / totalShots) * 100}%`;

    // Escanteios
    const totalCorners = stats.corners[0] + stats.corners[1] || 1;
    statValACorners.textContent = stats.corners[0];
    statValBCorners.textContent = stats.corners[1];
    statBarACorners.style.width = `${(stats.corners[0] / totalCorners) * 100}%`;
    statBarBCorners.style.width = `${(stats.corners[1] / totalCorners) * 100}%`;

    // Faltas
    const totalFouls = stats.fouls[0] + stats.fouls[1] || 1;
    statValAFouls.textContent = stats.fouls[0];
    statValBFouls.textContent = stats.fouls[1];
    statBarAFouls.style.width = `${(stats.fouls[0] / totalFouls) * 100}%`;
    statBarBFouls.style.width = `${(stats.fouls[1] / totalFouls) * 100}%`;
  }

  // --- EVENT LISTENERS (INTERAÇÃO) ---

  // Navegar para Setup
  btnStartNew.addEventListener('click', () => {
    populateTeamSelectors();
    autoLineupTeam(selectedTeamAKey, formationAKey);
    changeScreen(screenSetup);
  });

  // Voltar para Menu
  btnBackMenu.addEventListener('click', () => {
    changeScreen(screenMenu);
  });

  // Alterar Time A no Dropdown
  selectTeamA.addEventListener('change', (e) => {
    selectCoachTeam(e.target.value);
  });

  // Alterar Time B no Dropdown
  selectTeamB.addEventListener('change', (e) => {
    selectedTeamBKey = e.target.value;
    if (selectedTeamBKey === selectedTeamAKey) {
      const keys = Object.keys(teamsData);
      const nextKey = keys.find(k => k !== selectedTeamBKey);
      selectedTeamAKey = nextKey;
      selectTeamA.value = nextKey;
    }
    autoLineupTeam(selectedTeamAKey, formationAKey);
  });

  // Alterar Formação A
  selectFormationA.addEventListener('change', (e) => {
    formationAKey = e.target.value;
    autoLineupTeam(selectedTeamAKey, formationAKey);
  });

  // Botões de postura no Setup
  document.querySelectorAll('#screen-setup .btn-posture').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#screen-setup .btn-posture').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      postureAKey = e.target.dataset.posture;
      updateForcesDisplay();
    });
  });

  // Iniciar Partida
  btnEnterPitch.addEventListener('click', () => {
    changeScreen(screenMatch);
    initSimulation();
  });

  // Controles ao Vivo: Alterar Postura
  document.querySelectorAll('.btn-posture-live').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-posture-live').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      const newPosture = e.target.dataset.posture;
      if (currentSimulation) {
        currentSimulation.postureA = newPosture;
        currentSimulation.calculateSectorForces();
        currentSimulation.addLog('info', `[Alteração Tática] Você alterou a postura da sua seleção para: ${newPosture.toUpperCase()}!`);
      }
    });
  });

  // Controles ao Vivo: Alterar Velocidade
  document.querySelectorAll('.btn-speed').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-speed').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      const newSpeed = parseInt(e.target.dataset.speed);
      if (currentSimulation) {
        currentSimulation.speed = newSpeed;
        
        // Se estiver rodando, reinicia o loop com a nova velocidade
        if (currentSimulation.isPlaying) {
          clearInterval(currentSimulation.intervalId);
          currentSimulation.intervalId = setInterval(() => {
            currentSimulation.tick();
          }, newSpeed);
        }
      }
    });
  });

  // Controles ao Vivo: Pausa
  btnPauseMatch.addEventListener('click', () => {
    if (!currentSimulation) return;

    if (currentSimulation.isPlaying) {
      // Pausar
      clearInterval(currentSimulation.intervalId);
      currentSimulation.isPlaying = false;
      btnPauseText.textContent = "Retomar";
      btnPauseIcon.textContent = "▶️";
      currentSimulation.addLog('info', `Partida pausada pelo treinador.`);
    } else {
      // Retomar
      currentSimulation.isPlaying = true;
      btnPauseText.textContent = "Pausar";
      btnPauseIcon.textContent = "⏸️";
      currentSimulation.addLog('info', `A partida é retomada!`);
      
      currentSimulation.intervalId = setInterval(() => {
        currentSimulation.tick();
      }, currentSimulation.speed);
    }
  });

  // Botão Jogar Novamente (Pós-Jogo)
  btnPlayAgain.addEventListener('click', () => {
    if (currentSimulation) {
      currentSimulation.destroy();
      currentSimulation = null;
    }
    currentMatchView = null;
    changeScreen(screenMenu);
  });
});
