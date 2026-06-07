# Prancheta FC 2026

## Ideia do jogo

Prancheta FC 2026 e um jogo para sentir o clima da Copa do Mundo 2026.

A ideia e simples:

1. Escolher uma selecao.
2. Escolher o adversario.
3. Definir formacao e postura.
4. Ajustar titulares e reservas.
5. Iniciar a partida.
6. Acompanhar a simulacao minuto a minuto.
7. Ver placar, gols e estatisticas no final.

O jogo funciona como um simulador tatico. O usuario nao controla os jogadores em tempo real. Ele toma decisoes antes e durante a partida, e o motor do jogo simula o resultado.

## Visao Copa 2026

O objetivo do projeto e evoluir para uma experiencia inspirada na Copa do Mundo 2026.

Os dados da Copa serao fornecidos manualmente pelo criador do jogo, como:

- selecoes;
- jogadores escalados;
- grupos;
- onde jogar;
- partidas;
- fases da competicao.

Esses dados devem ficar em arquivos separados de dados, para facilitar edicao e manutencao.

## Como funciona hoje

Hoje o jogo ja possui uma partida unica entre duas selecoes.

O jogador pode:

- escolher a sua selecao;
- escolher a selecao adversaria;
- escolher a formacao;
- escolher postura defensiva, equilibrada ou ofensiva;
- trocar titulares por reservas;
- iniciar a partida;
- pausar e retomar;
- mudar postura durante o jogo;
- alterar a velocidade da simulacao.

## Logica real do jogo

Cada jogador tem uma posicao e uma forca.

As posicoes usadas sao:

- `GOL`: goleiro;
- `DEF`: defesa;
- `MEI`: meio-campo;
- `ATA`: ataque.

O jogo calcula a forca media de cada setor.

### Escalacao

A escalacao inicial e feita automaticamente.

O jogo escolhe os melhores jogadores por posicao, de acordo com a formacao escolhida.

Depois disso, o usuario pode trocar um titular por um reserva.

### Formacoes

As formacoes atuais sao:

- `4-4-2`;
- `4-3-3`;
- `3-5-2`;
- `5-4-1`;
- `4-2-3-1`.

Cada formacao define quantos jogadores entram em defesa, meio e ataque.

### Postura

A postura altera a forca dos setores.

Na postura ofensiva:

- aumenta o ataque;
- aumenta um pouco o meio;
- reduz a defesa.

Na postura defensiva:

- aumenta a defesa;
- reduz um pouco o meio;
- reduz o ataque.

Na postura equilibrada:

- nao ha alteracao.

### Simulacao da partida

A partida dura 90 minutos.

A cada minuto, o jogo:

1. Decide quem tem a posse de bola.
2. Verifica se existe uma chance de ataque.
3. Se nao houver ataque, pode gerar falta, cartao ou contusao.

A posse de bola depende principalmente da forca do meio-campo.

Quanto mais forte o meio-campo, maior a chance de controlar a posse.

### Ataques e gols

Quando acontece um ataque, o jogo compara:

1. Ataque do time contra defesa do adversario.
2. Se passar pela defesa, ataque contra goleiro adversario.

O resultado pode ser:

- gol;
- defesa do goleiro;
- chute para fora;
- desarme da defesa.

### Faltas, cartoes e expulsoes

Durante a partida, podem acontecer faltas.

Uma falta pode gerar:

- falta simples;
- cartao amarelo;
- segundo amarelo e expulsao;
- cartao vermelho direto.

Quando um jogador e expulso, ele sai do time.

Depois disso, as forcas dos setores sao recalculadas.

### Contusoes

O jogo tambem pode gerar contusoes.

Quando um jogador se machuca, o simulador tenta substituir:

1. Primeiro por alguem da mesma posicao.
2. Se nao tiver, por outro jogador de linha.
3. Se nao tiver reserva, o time joga com um a menos.

Se o substituto entrar improvisado, ele perde parte da forca.

### Adversario

O adversario e escalado automaticamente.

Hoje o jogo sorteia:

- formacao do adversario;
- postura do adversario.

## Game Design Canvas

### Conceito

Prancheta FC 2026 e um simulador tatico de futebol com clima de Copa do Mundo.

O foco e permitir que o jogador monte sua selecao, escolha a postura e acompanhe uma partida automatica cheia de eventos.

### Publico

O jogo e pensado para pessoas que gostam de:

- futebol;
- Copa do Mundo;
- simuladores simples;
- escalacao;
- tatica;
- jogos estilo Elifoot.

### Loop principal

O loop principal do jogo e:

1. Escolher selecao.
2. Definir adversario.
3. Escolher formacao.
4. Escolher postura.
5. Ajustar titulares e reservas.
6. Iniciar partida.
7. Acompanhar eventos.
8. Ver resumo final.

### Decisoes do jogador

As decisoes mais importantes sao:

- qual selecao usar;
- qual formacao escolher;
- qual postura usar;
- quais jogadores manter como titulares;
- quando mudar postura durante a partida.

### Diferencial

O diferencial e transformar o hype da Copa 2026 em partidas rapidas e taticas.

O jogo nao tenta ser um simulador complexo no inicio. Ele tenta ser direto, facil de entender e divertido de acompanhar.

### O que ja existe

- Tela inicial.
- Tela de configuracao da partida.
- Escolha de selecoes.
- Escolha de formacao.
- Escolha de postura.
- Troca de titulares e reservas.
- Campo visual com jogadores e bola.
- Simulacao minuto a minuto.
- Logs de eventos.
- Gols, faltas, cartoes e contusoes.
- Tela de resumo final.
- Estatisticas finais.

### O que ainda nao existe

- Grupos da Copa.
- Calendario de jogos.
- Modo torneio completo.
- Mata-mata.
- Final da Copa.
- Salvamento de progresso.
- Dados reais completos da Copa 2026.
- Arquivos separados para selecoes, jogadores, grupos e locais.

### Proximos passos tecnicos

1. Separar os dados do jogo em arquivos proprios.
2. Criar a base manual da Copa 2026.
3. Criar grupos e tabela de partidas.
4. Criar modo Copa com fase de grupos e mata-mata.
5. Melhorar estatisticas e historico da competicao.

## Como rodar o projeto

Instalar dependencias:

```bash
make install
```

Rodar em desenvolvimento:

```bash
make dev
```

Reiniciar fechando as portas usadas pelo projeto:

```bash
make restart
```

Gerar versao de producao:

```bash
make build
```

Pre-visualizar a versao gerada:

```bash
make preview
```

## Comandos npm equivalentes

Tambem e possivel usar os comandos do `package.json`:

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Portas

O projeto usa Vite.

As portas principais sao:

- `5173`: servidor de desenvolvimento;
- `4173`: preview da build.

O comando `make restart` fecha processos nessas portas antes de iniciar o servidor de desenvolvimento.
