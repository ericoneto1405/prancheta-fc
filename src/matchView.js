import { formations } from './tactics.js';

export class MatchView {
  constructor(fieldElement) {
    this.field = fieldElement; // Container HTML do campo (.soccer-field)
    this.playerTokens = [];
    this.ball = null;
    
    this.lineupA = null;
    this.lineupB = null;
    this.formationA = null;
    this.formationB = null;
    this.colorsA = null;
    this.colorsB = null;
    
    // Coordenadas calculadas atuais de todos os jogadores para busca fácil
    this.positionsA = [];
    this.positionsB = [];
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
      token.style.left = `${item.x}%`;
      token.style.top = `${item.y}%`;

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
      this.playerTokens.push({
        element: token,
        data: item
      });
    });
  }

  createBall() {
    this.ball = document.createElement('div');
    this.ball.className = 'match-ball';
    
    // Posição inicial no centro
    this.ball.style.left = '50%';
    this.ball.style.top = '50%';
    
    this.field.appendChild(this.ball);
  }

  // Faz a bola se mover com física visual
  moveBallTo(x, y, duration = 500) {
    if (!this.ball) return;
    this.ball.style.transition = `left ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
    this.ball.style.left = `${x}%`;
    this.ball.style.top = `${y}%`;
  }

  // Atualiza posições em tempo real com base nos eventos
  updateBallAndPlayers(possession, type, attackingTeam = null) {
    if (!this.ball) return;

    const targetPos = this.getBallTargetCoordinates(possession, type, attackingTeam);
    
    // Mover a bola para o destino
    const duration = type === 'shot' ? 350 : (type === 'build-up' ? 450 : 600);
    this.moveBallTo(targetPos.x, targetPos.y, duration);

    // Dar dinamismo: mover ligeiramente os blocos de jogadores
    this.movePlayerBlocks(targetPos.x, targetPos.y);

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
  movePlayerBlocks(ballX, ballY) {
    this.playerTokens.forEach(tokenObj => {
      const { element, data } = tokenObj;
      const basePos = data; // Contém as coordenadas originais x, y da tática
      
      // Distância do jogador até a bola
      const dx = ballX - basePos.x;
      const dy = ballY - basePos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      let shiftX = 0;
      let shiftY = 0;

      // Se a bola estiver perto ou na metade do campo deles, eles se deslocam em bloco
      if (data.team === 'A') {
        // Time de baixo sobe a marcação se a bola for para o ataque
        const attraction = (100 - ballY) / 100; // Quanto mais no ataque a bola estiver, mais o time sobe
        shiftY = -attraction * 6; // Sobem até 6% no Y
        
        // Defensores não sobem tanto quanto atacantes
        if (data.role === 'DEF') shiftY *= 0.7;
        if (data.role === 'GOL') shiftY *= 0.2; // Goleiro quase não sai
        
        // Puxar lateralmente em direção à bola
        shiftX = dx * 0.15;
      } else {
        // Time B (de cima) desce a marcação
        const attraction = ballY / 100; 
        shiftY = attraction * 6; // Descem até 6%
        
        if (data.role === 'DEF') shiftY *= 0.7;
        if (data.role === 'GOL') shiftY *= 0.2;
        
        shiftX = dx * 0.15;
      }

      // Aplicar o deslocamento
      const finalX = basePos.x + shiftX;
      const finalY = basePos.y + shiftY;

      // Limitar deslocamento para não sair do campo
      const clampedX = Math.max(5, Math.min(95, finalX));
      const clampedY = Math.max(5, Math.min(95, finalY));

      element.style.transition = 'left 600ms ease-out, top 600ms ease-out';
      element.style.left = `${clampedX}%`;
      element.style.top = `${clampedY}%`;
    });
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
}
