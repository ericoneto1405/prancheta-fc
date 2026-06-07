// Motor de Simulação Matemática de Jogo estilo Elifoot 98
export class MatchSimulation {
  constructor(teamA, teamB, config = {}) {
    this.teamA = teamA; // Time A (Normalmente o jogador)
    this.teamB = teamB; // Time B (Adversário)
    this.speed = config.speed || 400; // Milissegundos por minuto de jogo
    
    // Estado do Jogo
    this.minute = 0;
    this.scoreA = 0;
    this.scoreB = 0;
    this.goalsLog = []; // { time, player, minute }
    this.eventsLog = []; // { type, text, minute, severity: 'info'|'warning'|'goal'|'card' }
    this.isPlaying = false;
    this.possession = 'neutral'; // 'A' | 'B' | 'neutral'
    this.intervalId = null;
    
    // Titulares e reservas iniciais
    this.lineupA = { ...teamA.lineup }; // Contém { GOL: [...], DEF: [...], MEI: [...], ATA: [...] }
    this.lineupB = { ...teamB.lineup };
    
    this.benchA = [...teamA.bench]; // Lista de jogadores reservas
    this.benchB = [...teamB.bench];
    
    this.postureA = teamA.posture || 'equilibrada'; // 'defensiva' | 'equilibrada' | 'ofensiva'
    this.postureB = teamB.posture || 'equilibrada';
    
    // Jogadores com cartão amarelo ou vermelho
    this.cards = {
      yellows: new Set(), // ids
      reds: new Set()     // ids
    };

    // Callback handlers
    this.callbacks = {
      onMinuteChange: () => {},
      onGoal: () => {},
      onEvent: () => {},
      onShot: () => {},
      onPossessionChange: () => {},
      onFinish: () => {}
    };

    this.calculateSectorForces();
  }

  // Calcula a força média de cada setor (Defesa, Meio, Ataque)
  calculateSectorForces() {
    this.forcesA = this.getSectorForces(this.lineupA, this.postureA);
    this.forcesB = this.getSectorForces(this.lineupB, this.postureB);
  }

  getSectorForces(lineup, posture) {
    const getAvg = (players) => {
      if (!players || players.length === 0) return 30; // Força mínima se faltar jogador
      const sum = players.reduce((acc, p) => acc + p.force, 0);
      return sum / players.length;
    };

    // Se houver jogadores expulsos no lineup, eles já terão sido removidos do array de titulares
    const golForce = getAvg(lineup.GOL);
    let defForce = getAvg(lineup.DEF);
    let meiForce = getAvg(lineup.MEI);
    let ataForce = getAvg(lineup.ATA);

    // Aplicar influência da postura tática
    if (posture === 'ofensiva') {
      ataForce *= 1.15;
      meiForce *= 1.05;
      defForce *= 0.90;
    } else if (posture === 'defensiva') {
      defForce *= 1.15;
      meiForce *= 0.95;
      ataForce *= 0.85;
    }

    return {
      GOL: Math.round(golForce),
      DEF: Math.round(defForce),
      MEI: Math.round(meiForce),
      ATA: Math.round(ataForce)
    };
  }

  // Iniciar a simulação da partida
  start(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
    this.isPlaying = true;
    this.minute = 0;
    this.scoreA = 0;
    this.scoreB = 0;
    
    this.addLog('info', `Apita o árbitro! Começa a partida entre ${this.teamA.badgeEmoji} ${this.teamA.name} e ${this.teamB.badgeEmoji} ${this.teamB.name}!`);
    
    this.intervalId = setInterval(() => {
      this.tick();
    }, this.speed);
  }

  // Avanço de 1 minuto no jogo
  tick() {
    if (this.minute >= 90) {
      this.finish();
      return;
    }

    this.minute++;
    this.callbacks.onMinuteChange(this.minute);

    // 1. Decidir posse de bola baseada na força do meio-campo
    this.decidePossession();

    // 2. Chance de ataque a cada minuto (aproximadamente 12% de chance de perigo por minuto)
    const attackChance = 0.12;
    if (Math.random() < attackChance) {
      this.simulateAttack();
    } else {
      // Pequena chance de faltas/cartões em minutos normais
      if (Math.random() < 0.04) {
        this.simulateFoul();
      }
      // Pequena chance de contusões
      if (Math.random() < 0.006) {
        this.simulateInjury();
      }
    }
  }

  decidePossession() {
    const totalMei = this.forcesA.MEI + this.forcesB.MEI;
    const probA = this.forcesA.MEI / totalMei;
    
    const newPossession = Math.random() < probA ? 'A' : 'B';
    if (newPossession !== this.possession) {
      this.possession = newPossession;
      this.callbacks.onPossessionChange(this.possession);
    }
  }

  simulateAttack() {
    const attackingTeam = this.possession === 'A' ? 'A' : 'B';
    const defendingTeam = attackingTeam === 'A' ? 'B' : 'A';
    
    const attackers = attackingTeam === 'A' ? this.lineupA.ATA : this.lineupB.ATA;
    if (attackers.length === 0) return; // Sem atacantes, não ataca

    const forceAtt = attackingTeam === 'A' ? this.forcesA.ATA : this.forcesB.ATA;
    const forceDef = defendingTeam === 'A' ? this.forcesA.DEF : this.forcesB.DEF;
    const forceGK = defendingTeam === 'A' ? this.forcesA.GOL : this.forcesB.GOL;

    const teamAttName = attackingTeam === 'A' ? this.teamA.name : this.teamB.name;
    const teamDefName = defendingTeam === 'A' ? this.teamA.name : this.teamB.name;

    // Sorteia um atacante para a jogada
    const playerAtt = attackers[Math.floor(Math.random() * attackers.length)];

    // Evento visual de início de ataque (a bola vai se mover rápido para o gol)
    this.callbacks.onShot(attackingTeam, 'build-up');

    // 1. Tentar passar pela defesa
    const totalDef = forceAtt + forceDef;
    const passProb = forceAtt / totalDef;

    setTimeout(() => {
      if (Math.random() < passProb) {
        // Passou da defesa! Vai chutar a gol
        this.callbacks.onShot(attackingTeam, 'shot');
        
        // 2. Chute contra o Goleiro
        const totalGk = (forceAtt * 0.45) + (forceGK * 0.55);
        const goalProb = (forceAtt * 0.45) / totalGk;

        setTimeout(() => {
          if (Math.random() < goalProb) {
            // GOL!
            this.registerGoal(attackingTeam, playerAtt);
          } else {
            // Defesa do goleiro ou para fora
            const gks = defendingTeam === 'A' ? this.lineupA.GOL : this.lineupB.GOL;
            const gkName = gks.length > 0 ? gks[0].name : "o goleiro";
            
            if (Math.random() < 0.6) {
              this.addLog('warning', `${this.minute}' - ESPETACULAR! ${playerAtt.name} solta a bomba, mas ${gkName} voa e faz uma defesa milagrosa!`);
            } else {
              this.addLog('info', `${this.minute}' - Para fora! ${playerAtt.name} limpa a marcação, chuta cruzado, mas a bola passa raspando a trave de ${teamDefName}.`);
            }
            this.callbacks.onShot(attackingTeam, 'miss');
          }
        }, 800);

      } else {
        // Desarmado pela defesa
        const defenders = defendingTeam === 'A' ? this.lineupA.DEF : this.lineupB.DEF;
        const defName = defenders.length > 0 ? defenders[Math.floor(Math.random() * defenders.length)].name : "a zaga";
        this.addLog('info', `${this.minute}' - Boa roubada! ${teamAttName} avança com perigo, mas o zagueiro ${defName} desarma a jogada na hora certa.`);
        this.callbacks.onShot(attackingTeam, 'tackle');
      }
    }, 600);
  }

  registerGoal(team, player) {
    if (team === 'A') {
      this.scoreA++;
    } else {
      this.scoreB++;
    }

    const tData = team === 'A' ? this.teamA : this.teamB;
    const emote = team === 'A' ? "⚽🔥" : "⚽💀";
    const lineup = team === 'A' ? this.lineupA : this.lineupB;
    const creators = [...(lineup.MEI || []), ...(lineup.ATA || [])].filter(p => p.id !== player.id);
    const assist = creators.length ? creators[Math.floor(Math.random() * creators.length)].name : null;
    
    this.goalsLog.push({
      team: team,
      player: player.name,
      assist: assist,
      minute: this.minute
    });

    const narrations = [
      `${this.minute}' - GOOOOOOOOOOOL! DO ${tData.name.toUpperCase()}! ${player.name} bate no ângulo sem chances de defesa! Placar: ${this.scoreA}x${this.scoreB}!`,
      `${this.minute}' - GOL! É DELE! ${player.name} recebe na cara do gol e apenas empurra para as redes com categoria! ${tData.badgeEmoji}`,
      `${this.minute}' - GOOOOOOL! É DO ARTILHEIRO! ${player.name} sobe mais alto que toda a zaga e cabeceia firme para o fundo do gol!`
    ];

    const randomNarrative = narrations[Math.floor(Math.random() * narrations.length)];
    this.addLog('goal', randomNarrative);
    
    this.callbacks.onGoal(team, player.name, this.minute, this.scoreA, this.scoreB);
  }

  simulateFoul() {
    // Quem comete a falta é o time defensor (sem a posse)
    const defendingTeam = this.possession === 'A' ? 'B' : 'A';
    const defendingLineup = defendingTeam === 'A' ? this.lineupA : this.lineupB;
    
    // Escolhe um jogador de linha (DEF ou MEI preferencialmente)
    const allPlayers = [...(defendingLineup.DEF || []), ...(defendingLineup.MEI || []), ...(defendingLineup.ATA || [])];
    if (allPlayers.length === 0) return;

    const player = allPlayers[Math.floor(Math.random() * allPlayers.length)];
    const teamName = defendingTeam === 'A' ? this.teamA.name : this.teamB.name;
    const opponentName = defendingTeam === 'A' ? this.teamB.name : this.teamA.name;

    const rand = Math.random();
    if (rand < 0.6) {
      // Cartão Amarelo
      if (this.cards.yellows.has(player.id)) {
        // Segundo amarelo -> Vermelho
        this.cards.yellows.delete(player.id);
        this.cards.reds.add(player.id);
        this.removePlayerFromLineup(defendingTeam, player);
        this.addLog('card', `${this.minute}' - CARTÃO VERMELHO! ${player.name} (${teamName}) faz falta violenta, leva o segundo amarelo e está EXPULSO de campo!`);
      } else {
        this.cards.yellows.add(player.id);
        this.addLog('card', `${this.minute}' - Cartão Amarelo! Falta dura de ${player.name} (${teamName}) para travar o contra-ataque de ${opponentName}.`);
      }
    } else if (rand < 0.68) {
      // Vermelho Direto
      this.cards.reds.add(player.id);
      this.removePlayerFromLineup(defendingTeam, player);
      this.addLog('card', `${this.minute}' - CARTÃO VERMELHO DIRETO! Entrada criminosa de ${player.name} (${teamName})! O juiz não pensa duas vezes e o manda para o chuveiro!`);
    } else {
      // Apenas falta normal
      this.addLog('info', `${this.minute}' - Falta marcada! ${player.name} derruba o adversário no círculo central.`);
    }
  }

  simulateInjury() {
    const team = Math.random() < 0.5 ? 'A' : 'B';
    const lineup = team === 'A' ? this.lineupA : this.lineupB;
    const bench = team === 'A' ? this.benchA : this.benchB;
    const teamName = team === 'A' ? this.teamA.name : this.teamB.name;

    const sectors = ['DEF', 'MEI', 'ATA', 'GOL'];
    const activeSector = sectors[Math.floor(Math.random() * sectors.length)];
    const sectorPlayers = lineup[activeSector];

    if (!sectorPlayers || sectorPlayers.length === 0) return;
    const injuredPlayer = sectorPlayers[Math.floor(Math.random() * sectorPlayers.length)];

    this.addLog('warning', `${this.minute}' - JOGO PARADO! ${injuredPlayer.name} (${teamName}) cai no gramado sentindo fortes dores e pede substituição imediata!`);

    // Tentar substituir
    // Procura reserva na mesma posição
    let substituteIndex = bench.findIndex(p => p.pos === activeSector);
    
    // Se não achar, pega qualquer jogador de linha reserva (se não for goleiro)
    if (substituteIndex === -1 && activeSector !== 'GOL') {
      substituteIndex = bench.findIndex(p => p.pos !== 'GOL');
    }
    // Se ainda sim não achar, pega o primeiro da lista
    if (substituteIndex === -1 && bench.length > 0) {
      substituteIndex = 0;
    }

    if (substituteIndex !== -1) {
      const sub = bench.splice(substituteIndex, 1)[0];
      
      // Substituir no array de titulares
      const idx = sectorPlayers.indexOf(injuredPlayer);
      if (idx !== -1) {
        sectorPlayers[idx] = sub;
        
        let improvisedWarning = "";
        if (sub.pos !== activeSector) {
          // Penalidade por improvisação
          sub.force = Math.max(30, Math.round(sub.force * 0.8));
          improvisedWarning = " (improvisado e perde 20% de força)";
        }
        
        this.addLog('info', `${this.minute}' - Substituição no ${teamName}: Sai ${injuredPlayer.name} (Machucado) e entra ${sub.name} [Força: ${sub.force}]${improvisedWarning}.`);
        this.calculateSectorForces();
      }
    } else {
      // Sem reservas disponíveis! Joga com um a menos no setor
      const idx = sectorPlayers.indexOf(injuredPlayer);
      if (idx !== -1) {
        sectorPlayers.splice(idx, 1);
        this.addLog('warning', `${this.minute}' - Drama no ${teamName}! Sem reservas disponíveis para substituição, a equipe jogará o resto da partida com um jogador a menos!`);
        this.calculateSectorForces();
      }
    }
  }

  removePlayerFromLineup(team, player) {
    const lineup = team === 'A' ? this.lineupA : this.lineupB;
    for (const sector in lineup) {
      const idx = lineup[sector].indexOf(player);
      if (idx !== -1) {
        lineup[sector].splice(idx, 1);
        break;
      }
    }
    // Recalcula forças
    this.calculateSectorForces();
  }

  addLog(severity, text) {
    const logItem = { type: severity, text, minute: this.minute };
    this.eventsLog.push(logItem);
    this.callbacks.onEvent(logItem);
  }

  finish() {
    this.isPlaying = false;
    clearInterval(this.intervalId);
    
    this.addLog('info', `FIIIIIM DE JOGO! Apita o árbitro! Fim de papo na partida. Placar final: ${this.teamA.name} ${this.scoreA} x ${this.scoreB} ${this.teamB.name}.`);
    
    // Definir destaques e estatísticas fictícias coerentes
    const stats = this.generateFinalStats();
    
    this.callbacks.onFinish({
      scoreA: this.scoreA,
      scoreB: this.scoreB,
      goals: this.goalsLog,
      events: this.eventsLog,
      stats: stats
    });
  }

  generateFinalStats() {
    const totalGoals = this.scoreA + this.scoreB;
    const shotsA = Math.round(this.forcesA.ATA / 10 + this.scoreA * 1.5 + Math.random() * 5);
    const shotsB = Math.round(this.forcesB.ATA / 10 + this.scoreB * 1.5 + Math.random() * 5);

    const foulsA = Math.round(10 - this.forcesA.MEI / 15 + Math.random() * 6 + (this.postureA === 'defensiva' ? 4 : 0));
    const foulsB = Math.round(10 - this.forcesB.MEI / 15 + Math.random() * 6 + (this.postureB === 'defensiva' ? 4 : 0));

    // Posse de bola baseada no meio-campo
    const totalMei = this.forcesA.MEI + this.forcesB.MEI;
    const basePossessionA = Math.round((this.forcesA.MEI / totalMei) * 100);
    const possessionA = Math.max(35, Math.min(65, basePossessionA + Math.round((Math.random() - 0.5) * 6)));
    const possessionB = 100 - possessionA;

    return {
      possession: [possessionA, possessionB],
      shots: [shotsA, shotsB],
      fouls: [foulsA, foulsB],
      corners: [
        Math.round(shotsA * 0.3 + Math.random() * 3),
        Math.round(shotsB * 0.3 + Math.random() * 3)
      ],
      yellowCards: [
        [...this.cards.yellows].filter(id => id.startsWith('bra_') || id.startsWith('arg_') || id.startsWith('fra_') || id.startsWith('ger_') || id.startsWith('por_') || id.startsWith('eng_') || id.startsWith('esp_') || id.startsWith('uru_')).length, // cálculo simplificado depois se necessário
        0 // preenchido depois de acordo com o log real se preferir
      ]
    };
  }

  // Permite interromper forçadamente (ex: se o usuário sair da tela)
  destroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.isPlaying = false;
  }
}
