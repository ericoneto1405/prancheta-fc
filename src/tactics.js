// Configurações e coordenadas das formações táticas no campo
// O campo tem dimensões de 0 a 100 em X (horizontal) e Y (vertical).
// As coordenadas abaixo são definidas para o time que joga de baixo para cima (Home Team).
// Para o time que joga de cima para baixo (Away Team), invertemos a coordenada Y (100 - Y).

export const formations = {
  "4-4-2": {
    name: "4-4-2",
    reqGOL: 1,
    reqDEF: 4,
    reqMEI: 4,
    reqATA: 2,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      // Defensores
      { role: "DEF", x: 15, y: 80, label: "LD" },
      { role: "DEF", x: 38, y: 82, label: "ZAD" },
      { role: "DEF", x: 62, y: 82, label: "ZAE" },
      { role: "DEF", x: 85, y: 80, label: "LE" },
      // Meio-campistas
      { role: "MEI", x: 20, y: 64, label: "MD" },
      { role: "MEI", x: 40, y: 67, label: "VOL" },
      { role: "MEI", x: 60, y: 67, label: "MC" },
      { role: "MEI", x: 80, y: 64, label: "ME" },
      // Atacantes
      { role: "ATA", x: 38, y: 48, label: "ATA" },
      { role: "ATA", x: 62, y: 48, label: "ATA" }
    ]
  },
  "4-3-3": {
    name: "4-3-3",
    reqGOL: 1,
    reqDEF: 4,
    reqMEI: 3,
    reqATA: 3,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      // Defensores
      { role: "DEF", x: 15, y: 80, label: "LD" },
      { role: "DEF", x: 38, y: 82, label: "ZAD" },
      { role: "DEF", x: 62, y: 82, label: "ZAE" },
      { role: "DEF", x: 85, y: 80, label: "LE" },
      // Meio-campistas
      { role: "MEI", x: 50, y: 72, label: "VOL" },
      { role: "MEI", x: 32, y: 64, label: "MC" },
      { role: "MEI", x: 68, y: 64, label: "MC" },
      // Atacantes
      { role: "ATA", x: 20, y: 46, label: "PD" },
      { role: "ATA", x: 80, y: 46, label: "PE" },
      { role: "ATA", x: 50, y: 48, label: "CA" }
    ]
  },
  "3-5-2": {
    name: "3-5-2",
    reqGOL: 1,
    reqDEF: 3,
    reqMEI: 5,
    reqATA: 2,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      // Defensores
      { role: "DEF", x: 25, y: 82, label: "ZAD" },
      { role: "DEF", x: 50, y: 84, label: "ZC" },
      { role: "DEF", x: 75, y: 82, label: "ZAE" },
      // Meio-campistas
      { role: "MEI", x: 12, y: 65, label: "ALD" },
      { role: "MEI", x: 38, y: 68, label: "VOL" },
      { role: "MEI", x: 62, y: 68, label: "VOL" },
      { role: "MEI", x: 88, y: 65, label: "ALE" },
      { role: "MEI", x: 50, y: 58, label: "ARM" },
      // Atacantes
      { role: "ATA", x: 35, y: 46, label: "ATA" },
      { role: "ATA", x: 65, y: 46, label: "ATA" }
    ]
  },
  "3-4-3": {
    name: "3-4-3",
    reqGOL: 1,
    reqDEF: 3,
    reqMEI: 4,
    reqATA: 3,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      { role: "DEF", x: 25, y: 82, label: "ZAD" },
      { role: "DEF", x: 50, y: 84, label: "ZC" },
      { role: "DEF", x: 75, y: 82, label: "ZAE" },
      { role: "MEI", x: 15, y: 66, label: "ALD" },
      { role: "MEI", x: 40, y: 68, label: "VOL" },
      { role: "MEI", x: 60, y: 68, label: "MC" },
      { role: "MEI", x: 85, y: 66, label: "ALE" },
      { role: "ATA", x: 22, y: 46, label: "PD" },
      { role: "ATA", x: 50, y: 44, label: "CA" },
      { role: "ATA", x: 78, y: 46, label: "PE" }
    ]
  },
  "5-4-1": {
    name: "5-4-1",
    reqGOL: 1,
    reqDEF: 5,
    reqMEI: 4,
    reqATA: 1,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      // Defensores
      { role: "DEF", x: 12, y: 78, label: "ALD" },
      { role: "DEF", x: 32, y: 81, label: "ZAD" },
      { role: "DEF", x: 50, y: 83, label: "LIB" },
      { role: "DEF", x: 68, y: 81, label: "ZAE" },
      { role: "DEF", x: 88, y: 78, label: "ALE" },
      // Meio-campistas
      { role: "MEI", x: 22, y: 64, label: "MD" },
      { role: "MEI", x: 40, y: 66, label: "VOL" },
      { role: "MEI", x: 60, y: 66, label: "MC" },
      { role: "MEI", x: 78, y: 64, label: "ME" },
      // Atacante
      { role: "ATA", x: 50, y: 46, label: "CA" }
    ]
  },
  "4-2-3-1": {
    name: "4-2-3-1",
    reqGOL: 1,
    reqDEF: 4,
    reqMEI: 5,
    reqATA: 1,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      // Defensores
      { role: "DEF", x: 15, y: 80, label: "LD" },
      { role: "DEF", x: 38, y: 82, label: "ZAD" },
      { role: "DEF", x: 62, y: 82, label: "ZAE" },
      { role: "DEF", x: 85, y: 80, label: "LE" },
      // Volantes
      { role: "MEI", x: 38, y: 70, label: "VOL" },
      { role: "MEI", x: 62, y: 70, label: "VOL" },
      // Meias Ofensivos
      { role: "MEI", x: 20, y: 58, label: "MD" },
      { role: "MEI", x: 50, y: 56, label: "ARM" },
      { role: "MEI", x: 80, y: 58, label: "ME" },
      // Atacante
      { role: "ATA", x: 50, y: 44, label: "CA" }
    ]
  }
  ,
  "4-5-1": {
    name: "4-5-1",
    reqGOL: 1,
    reqDEF: 4,
    reqMEI: 5,
    reqATA: 1,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      { role: "DEF", x: 15, y: 80, label: "LD" },
      { role: "DEF", x: 38, y: 82, label: "ZAD" },
      { role: "DEF", x: 62, y: 82, label: "ZAE" },
      { role: "DEF", x: 85, y: 80, label: "LE" },
      { role: "MEI", x: 15, y: 64, label: "MD" },
      { role: "MEI", x: 35, y: 68, label: "VOL" },
      { role: "MEI", x: 50, y: 62, label: "MC" },
      { role: "MEI", x: 65, y: 68, label: "MC" },
      { role: "MEI", x: 85, y: 64, label: "ME" },
      { role: "ATA", x: 50, y: 45, label: "CA" }
    ]
  },
  "4-1-4-1": {
    name: "4-1-4-1",
    reqGOL: 1,
    reqDEF: 4,
    reqMEI: 5,
    reqATA: 1,
    positions: [
      { role: "GOL", x: 50, y: 92, label: "GOL" },
      { role: "DEF", x: 15, y: 80, label: "LD" },
      { role: "DEF", x: 38, y: 82, label: "ZAD" },
      { role: "DEF", x: 62, y: 82, label: "ZAE" },
      { role: "DEF", x: 85, y: 80, label: "LE" },
      { role: "MEI", x: 50, y: 72, label: "VOL" },
      { role: "MEI", x: 18, y: 61, label: "MD" },
      { role: "MEI", x: 40, y: 63, label: "MC" },
      { role: "MEI", x: 60, y: 63, label: "MC" },
      { role: "MEI", x: 82, y: 61, label: "ME" },
      { role: "ATA", x: 50, y: 45, label: "CA" }
    ]
  }
};
