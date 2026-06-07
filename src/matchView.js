import { formations } from './tactics.js';

export class MatchView {
  constructor(fieldElement) {
    this.field = fieldElement; // Container HTML do campo (.soccer-field)
    this.playerTokens = [];
    this.ball = null;
    this.ballState = null;
    
    this.lineupA = null;
    this.lineupB = null;
    this.formationA = null;
    this.formationB = null;
    this.colorsA = null;
    this.colorsB = null;
    
    // Coordenadas calculadas atuais de todos os jogadores para busca fácil
    this.positionsA = [];
    this.positionsB = [];
    this.animationFrameId = null;
    this.lastFrameTime = 0;
    this.isPaused = false;
    this.speedMultiplier = 1;
    this.currentPossession = 'neutral';
    this.currentAction = 'possession';
    this.actionUntil = 0;
  }

  // Inicializa o campo de futebol com as equipes
  initMatch(lineupA, formationNameA, lineupB, formationNameB, colorsA, colorsB) {
    this.lineupA = lineupA;
    this.lineupB = lineupB;
    this.formationA = formations[formationNameA];
    this.formationB = formations[formationNameB];
    this.colorsA = colorsA;
    this.colorsB = colorsB;

    // Limpa o campo
    this.stopAnimationLoop();
    this.field.innerHTML = '';
    this.playerTokens = [];

    // 1. Criar linhas do campo (desenho em SVG/HTML)
    const fieldLines = document.createElement('div');
    fieldLines.className = 'field-lines';
    this.field.appendChild(fieldLines);

    // 2. Calcular posições dos jogadores
    this.positionsA = this.calculatePlayerPositions('A', lineupA, this.formationA);
    this.positionsB = this.calculatePlayerPositions('B', lineupB, this.formationB);

    // 3. Renderizar jogadores
    this.renderTeam('A', this.positionsA, colorsA);
    this.renderTeam('B', this.positionsB, colorsB);

    // 4. Criar e renderizar a bola
    this.createBall();
    this.startAnimationLoop();
  }

  // Retorna coordenadas absolutas dos 11 titulares
  calculatePlayerPositions(team, lineup, formation) {
    const playersList = [];
    // Unificar titulares em uma lista ordenada por setor: GOL, DEF, MEI, ATA
    const rolesOrder = ["GOL", "DEF", "MEI", "ATA"];
    const orderedTitulars = [];
    
    rolesOrder.forEach(role => {
      if (lineup[role]) {
        orderedTitulars.push(...lineup[role]);
      }
    });

    // Mapear cada titular para uma posição da formação
    formation.positions.forEach((pos, idx) => {
      if (idx < orderedTitulars.length) {
        const player = orderedTitulars[idx];
        
        // Se for time B, inverte coordenadas Y
        let finalX = pos.x;
        let finalY = pos.y;
        
        if (team === 'B') {
          finalY = 100 - pos.y;
          finalX = 100 - pos.x; // Mantém a simetria diagonal
        }

        playersList.push({
          player: player,
          x: finalX,
          y: finalY,
          role: pos.role,
          label: pos.label,
          team: team
        });
      }
    });

    return playersList;
  }

  renderTeam(team, positions, colors) {
    positions.forEach(item => {
      const token = document.createElement('div');
      token.className = `player-token team-${team.toLowerCase()}`;
      token.id = `token-${item.player.id}`;
      
      // Aplicar cores do time
      token.style.background = colors.primaryColor;
      token.style.borderColor = colors.secondaryColor;
      token.style.color = colors.textColor;
      token.style.boxShadow = `0 0 10px ${colors.primaryColor}55`;
      
      // Posicionamento inicial
      token.style.left = '0';
      token.style.top = '0';

      // Número no peito
      const numberSpan = document.createElement('span');
      numberSpan.className = 'player-number';
      // Extrai número do id do jogador (ex: bra_10 -> 10) ou usa um padrão
      const numMatch = item.player.id.match(/_(\d+)/);
      numberSpan.textContent = numMatch ? numMatch[1] : '7';
      token.appendChild(numberSpan);

      // Nome do jogador abaixo do círculo
      const nameDiv = document.createElement('div');
      nameDiv.className = 'player-name-label';
      nameDiv.textContent = item.player.name.split(' ')[0]; // Apenas primeiro nome para caber bem
      nameDiv.style.color = '#ffffff';
      token.appendChild(nameDiv);

      this.field.appendChild(token);
      const pixelPos = this.percentToPixels(item.x, item.y);
      this.playerTokens.push({
        element: token,
        data: item,
        base: { x: item.x, y: item.y },
        current: { x: pixelPos.x, y: pixelPos.y },
        target: { x: pixelPos.x, y: pixelPos.y },
        priorityUntil: 0
      });
      this.applyTransform(token, pixelPos.x, pixelPos.y);
    });
  }

  createBall() {
    this.ball = document.createElement('div');
    this.ball.className = 'match-ball';
    
    // Posição inicial no centro
    this.ball.style.left = '0';
    this.ball.style.top = '0';
    const center = this.percentToPixels(50, 50);
    this.ballState = {
      current: { x: center.x, y: center.y },
      target: { x: center.x, y: center.y },
      priorityUntil: 0
    };
    this.applyTransform(this.ball, center.x, center.y);
    
    this.field.appendChild(this.ball);
  }

  // Faz a bola se mover com física visual
  moveBallTo(x, y, duration = 500, priority = false) {
    if (!this.ballState) return;
    const target = this.percentToPixels(x, y);
    this.ballState.target = target;
    this.ballState.priorityUntil = priority ? performance.now() + duration : 0;
  }

  // Atualiza posições em tempo real com base nos eventos
  updateBallAndPlayers(possession, type, attackingTeam = null) {
    if (!this.ball) return;

    const targetPos = this.getBallTargetCoordinates(possession, type, attackingTeam);
    this.currentPossession = possession;
    this.currentAction = type;
    this.actionUntil = performance.now() + (type === 'shot' || type === 'goal' ? 900 : 650);
    
    // Mover a bola para o destino
    const duration = type === 'shot' ? 350 : (type === 'build-up' ? 450 : 600);
    this.moveBallTo(targetPos.x, targetPos.y, duration, type === 'shot' || type === 'goal');

    // Dar dinamismo: mover ligeiramente os blocos de jogadores
    this.movePlayerBlocks(targetPos.x, targetPos.y, type, attackingTeam);
    this.prioritizePlayersNearBall(targetPos.x, targetPos.y, attackingTeam, type);

    // Efeitos visuais na bola
    if (type === 'shot') {
      this.ball.classList.add('ball-shot');
    } else {
      this.ball.classList.remove('ball-shot');
    }

    if (type === 'goal') {
      setTimeout(() => {
        this.ball.classList.add('ball-goal-shake');
        // Balançar a rede no gol correto
        const netSide = targetPos.y < 10 ? 'top' : 'bottom';
        this.shakeGoalNet(netSide);
      }, duration - 100);
    } else {
      this.ball.classList.remove('ball-goal-shake');
    }
  }

  getBallTargetCoordinates(possession, type, attackingTeam) {
    // Coordenada padrão: centro do campo
    let targetX = 50;
    let targetY = 50;

    // Se for gol, vai para a rede
    if (type === 'goal') {
      targetX = 46 + Math.random() * 8; // Variação do gol
      targetY = attackingTeam === 'A' ? 3 : 97; // Entra na rede (Y=5% ou Y=95% é a trave)
      return { x: targetX, y: targetY };
    }

    // Se for chute pra fora
    if (type === 'miss') {
      targetX = Math.random() < 0.5 ? (35 + Math.random() * 10) : (55 + Math.random() * 10); // Longe da trave (gol é entre 45% e 55%)
      targetY = attackingTeam === 'A' ? 2 : 98;
      return { x: targetX, y: targetY };
    }

    // Se for chute no gol defendido pelo goleiro
    if (type === 'shot') {
      targetX = 46 + Math.random() * 8; // Dentro da trave
      targetY = attackingTeam === 'A' ? 6 : 94; // Nas mãos ou rebote
      return { x: targetX, y: targetY };
    }

    // Caso normal de troca de posse / construção de jogada
    const currentTeam = possession;
    const teamPositions = currentTeam === 'A' ? this.positionsA : this.positionsB;

    if (type === 'build-up') {
      // Jogada ofensiva: bola vai para um atacante
      const attackers = teamPositions.filter(p => p.role === 'ATA');
      if (attackers.length > 0) {
        const targetPlayer = attackers[Math.floor(Math.random() * attackers.length)];
        targetX = targetPlayer.x;
        targetY = targetPlayer.y;
      }
    } else if (type === 'tackle') {
      // Bola roubada pela defesa do time defensor
      const defendingTeam = possession === 'A' ? 'B' : 'A';
      const defPositions = defendingTeam === 'A' ? this.positionsA : this.positionsB;
      const defenders = defPositions.filter(p => p.role === 'DEF');
      if (defenders.length > 0) {
        const targetPlayer = defenders[Math.floor(Math.random() * defenders.length)];
        targetX = targetPlayer.x;
        targetY = targetPlayer.y;
      }
    } else {
      // Posse normal: bola vai para um meio-campista
      const midfielders = teamPositions.filter(p => p.role === 'MEI');
      if (midfielders.length > 0) {
        const targetPlayer = midfielders[Math.floor(Math.random() * midfielders.length)];
        targetX = targetPlayer.x;
        targetY = targetPlayer.y;
      } else {
        // Se não achar meio-campista, pega qualquer jogador aleatório
        const targetPlayer = teamPositions[Math.floor(Math.random() * teamPositions.length)];
        targetX = targetPlayer.x;
        targetY = targetPlayer.y;
      }
    }

    // Adiciona uma pequena variação para a bola não ficar colada exatamente no centro do token
    targetX += (Math.random() - 0.5) * 2;
    targetY += (Math.random() - 0.5) * 2;

    return { x: targetX, y: targetY };
  }

  // Faz os jogadores darem alguns passos em direção à bola de forma coordenada
  movePlayerBlocks(ballX, ballY, type = 'possession', attackingTeam = null) {
    this.playerTokens.forEach(tokenObj => {
      const { data } = tokenObj;
      const basePos = data; // Contém as coordenadas originais x, y da tática
      
      // Distância do jogador até a bola
      const dx = ballX - basePos.x;

      let shiftX = 0;
      let shiftY = 0;
      const hasBall = data.team === attackingTeam;
      const isShot = type === 'shot' || type === 'goal' || type === 'miss';

      // Se a bola estiver perto ou na metade do campo deles, eles se deslocam em bloco
      if (data.team === 'A') {
        // Time de baixo sobe a marcação se a bola for para o ataque
        const attraction = (100 - ballY) / 100; // Quanto mais no ataque a bola estiver, mais o time sobe
        shiftY = -attraction * (hasBall ? 9 : 6); // Sobem mais quando atacam
        
        // Defensores não sobem tanto quanto atacantes
        if (data.role === 'DEF') shiftY *= 0.7;
        if (data.role === 'GOL') shiftY *= 0.2; // Goleiro quase não sai
        
        // Puxar lateralmente em direção à bola
        shiftX = dx * (hasBall ? 0.18 : 0.12);
      } else {
        // Time B (de cima) desce a marcação
        const attraction = ballY / 100; 
        shiftY = attraction * (hasBall ? 9 : 6); // Descem mais quando atacam
        
        if (data.role === 'DEF') shiftY *= 0.7;
        if (data.role === 'GOL') shiftY *= 0.2;
        
        shiftX = dx * (hasBall ? 0.18 : 0.12);
      }

      if (data.role === 'MEI') shiftX *= 1.2;
      if (data.role === 'ATA' && hasBall) shiftY *= 1.15;
      if (isShot && data.role === 'GOL' && data.team !== attackingTeam) {
        shiftX = dx * 0.35;
        shiftY *= 1.4;
      }

      // Aplicar o deslocamento
      const finalX = basePos.x + shiftX;
      const finalY = basePos.y + shiftY;

      // Limitar deslocamento para não sair do campo
      const clampedX = Math.max(5, Math.min(95, finalX));
      const clampedY = Math.max(5, Math.min(95, finalY));

      tokenObj.target = this.percentToPixels(clampedX, clampedY);
    });
  }

  prioritizePlayersNearBall(ballX, ballY, attackingTeam, type) {
    const now = performance.now();
    const priorityDuration = type === 'shot' || type === 'goal' ? 900 : 600;
    const activeTeam = attackingTeam || this.currentPossession;

    this.playerTokens.forEach(tokenObj => {
      const { data, base } = tokenObj;
      const dx = ballX - base.x;
      const dy = ballY - base.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const sameTeam = data.team === activeTeam;
      const reactsToShot = (type === 'shot' || type === 'goal' || type === 'miss') && data.team !== activeTeam && (data.role === 'GOL' || data.role === 'DEF');

      if ((sameTeam && distance < 28) || reactsToShot) {
        const pressure = sameTeam ? 0.35 : 0.25;
        const targetX = base.x + dx * pressure;
        const targetY = base.y + dy * pressure;
        tokenObj.target = this.percentToPixels(
          Math.max(5, Math.min(95, targetX)),
          Math.max(5, Math.min(95, targetY))
        );
        tokenObj.priorityUntil = now + priorityDuration;
      }
    });
  }

  startAnimationLoop() {
    this.lastFrameTime = performance.now();
    const animate = (time) => {
      const delta = Math.min(50, time - this.lastFrameTime);
      this.lastFrameTime = time;

      if (!this.isPaused) {
        this.updateVisualFrame(delta, time);
      }

      this.animationFrameId = requestAnimationFrame(animate);
    };
    this.animationFrameId = requestAnimationFrame(animate);
  }

  stopAnimationLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  updateVisualFrame(delta, time) {
    this.updateAmbientTargets(time);
    const speedFactor = this.speedMultiplier;
    const playerEase = Math.min(1, 0.0065 * delta * speedFactor);
    const ballEase = Math.min(1, 0.012 * delta * speedFactor);

    this.playerTokens.forEach(tokenObj => {
      tokenObj.current.x += (tokenObj.target.x - tokenObj.current.x) * playerEase;
      tokenObj.current.y += (tokenObj.target.y - tokenObj.current.y) * playerEase;
      this.applyTransform(tokenObj.element, tokenObj.current.x, tokenObj.current.y);
    });

    if (this.ballState && this.ball) {
      this.ballState.current.x += (this.ballState.target.x - this.ballState.current.x) * ballEase;
      this.ballState.current.y += (this.ballState.target.y - this.ballState.current.y) * ballEase;
      this.applyTransform(this.ball, this.ballState.current.x, this.ballState.current.y);
    }
  }

  updateAmbientTargets(time) {
    if (time < this.actionUntil) return;

    const ballPercent = this.ballState
      ? this.pixelsToPercent(this.ballState.target.x, this.ballState.target.y)
      : { x: 50, y: 50 };

    this.playerTokens.forEach((tokenObj, index) => {
      if (time < tokenObj.priorityUntil) return;

      const { data, base } = tokenObj;
      const teamDirection = data.team === 'A' ? -1 : 1;
      const roleDepth = {
        GOL: 0.4,
        DEF: 1.7,
        MEI: 3.4,
        ATA: 4.6
      }[data.role] || 2.5;
      const ballPullX = (ballPercent.x - base.x) * (data.role === 'GOL' ? 0.04 : 0.08);
      const ballPullY = (ballPercent.y - base.y) * (data.role === 'GOL' ? 0.02 : 0.05);
      const pulse = Math.sin(time / 850 + index * 1.7) * 1.1;
      const lane = Math.cos(time / 1100 + index) * 0.7;

      const targetX = Math.max(5, Math.min(95, base.x + ballPullX + lane));
      const targetY = Math.max(5, Math.min(95, base.y + ballPullY + pulse + teamDirection * roleDepth * 0.12));
      tokenObj.target = this.percentToPixels(targetX, targetY);
    });
  }

  setPaused(isPaused) {
    this.isPaused = isPaused;
  }

  setSpeed(speed) {
    this.speedMultiplier = Math.max(0.5, 400 / Number(speed || 400));
  }

  applyTransform(element, x, y) {
    element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  }

  percentToPixels(x, y) {
    const rect = this.field.getBoundingClientRect();
    return {
      x: (rect.width * x) / 100,
      y: (rect.height * y) / 100
    };
  }

  pixelsToPercent(x, y) {
    const rect = this.field.getBoundingClientRect();
    return {
      x: rect.width ? (x / rect.width) * 100 : 50,
      y: rect.height ? (y / rect.height) * 100 : 50
    };
  }

  shakeGoalNet(side) {
    // Adiciona efeito de vibração nas traves (HTML)
    const goalNet = this.field.querySelector(`.goal-${side}`);
    if (goalNet) {
      goalNet.classList.add('net-shake');
      setTimeout(() => {
        goalNet.classList.remove('net-shake');
      }, 1000);
    }
  }

  resetBallToCenter() {
    this.moveBallTo(50, 50, 800);
    setTimeout(() => {
      this.movePlayerBlocks(50, 50);
    }, 400);
  }

  destroy() {
    this.stopAnimationLoop();
    this.playerTokens = [];
    this.ball = null;
    this.ballState = null;
  }
}
