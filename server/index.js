import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const db = new Database(path.join(__dirname, "prancheta.db"));
const app = express();
const PORT = process.env.PORT || 3011;
const JWT_SECRET = process.env.JWT_SECRET || "prancheta-fc-dev-secret";

app.use(cors());
app.use(express.json({ limit: "1mb" }));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS campaign_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    team_key TEXT NOT NULL,
    team_name TEXT NOT NULL,
    stage_reached TEXT NOT NULL,
    base_points INTEGER NOT NULL,
    multiplier REAL NOT NULL,
    bonus_points INTEGER NOT NULL,
    final_score INTEGER NOT NULL,
    details_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

function createToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
}

function sanitizeUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Login necessario." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(payload.id);
    if (!user) return res.status(401).json({ error: "Usuario nao encontrado." });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Sessao invalida." });
  }
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: "Informe nome, e-mail e senha com pelo menos 6 caracteres." });
  }

  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return res.status(409).json({ error: "Este e-mail ja esta cadastrado." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run(name, email, passwordHash);
  const user = { id: result.lastInsertRowid, name, email };

  res.status(201).json({ user: sanitizeUser(user), token: createToken(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "E-mail ou senha invalidos." });
  }

  res.json({ user: sanitizeUser(user), token: createToken(user) });
});

app.get("/api/auth/me", auth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.get("/api/ranking", (req, res) => {
  const rows = db.prepare(`
    SELECT
      u.name AS playerName,
      cs.team_name AS teamName,
      cs.stage_reached AS stageReached,
      cs.final_score AS finalScore,
      cs.bonus_points AS bonusPoints,
      cs.created_at AS createdAt
    FROM campaign_scores cs
    JOIN users u ON u.id = cs.user_id
    WHERE cs.id IN (
      SELECT cs2.id
      FROM campaign_scores cs2
      WHERE cs2.user_id = cs.user_id
      ORDER BY cs2.final_score DESC, cs2.created_at ASC
      LIMIT 1
    )
    ORDER BY cs.final_score DESC, cs.created_at ASC
    LIMIT 20
  `).all();

  res.json({ ranking: rows });
});

app.post("/api/campaigns", auth, (req, res) => {
  const payload = req.body || {};
  const finalScore = Number(payload.finalScore || 0);
  const basePoints = Number(payload.basePoints || 0);
  const multiplier = Number(payload.multiplier || 1);
  const bonusPoints = Number(payload.bonusPoints || 0);

  if (!payload.teamKey || !payload.teamName || !payload.stageReached || finalScore < 0) {
    return res.status(400).json({ error: "Dados da campanha invalidos." });
  }

  const result = db.prepare(`
    INSERT INTO campaign_scores (
      user_id, team_key, team_name, stage_reached, base_points,
      multiplier, bonus_points, final_score, details_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    String(payload.teamKey),
    String(payload.teamName),
    String(payload.stageReached),
    basePoints,
    multiplier,
    bonusPoints,
    Math.round(finalScore),
    JSON.stringify(payload.details || {})
  );

  res.status(201).json({ id: result.lastInsertRowid });
});

app.listen(PORT, () => {
  console.log(`Prancheta FC API rodando em http://localhost:${PORT}`);
});
