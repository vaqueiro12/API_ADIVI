const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE  = path.join(DATA_DIR, 'db.json');

// ─── Estructura inicial de la base de datos ───
const EMPTY_DB = {
  players: {},      // { [id]: Player }
  game_history: [], // [ GameRecord ]
  next_history_id: 1,
};

// ─── Leer / Escribir JSON ─────────────────────
function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return JSON.parse(JSON.stringify(EMPTY_DB));
  }
}

function writeDB(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// ─── Cargar adivinanzas desde riddles.json ────
function getRiddles() {
  const riddlesPath = path.join(DATA_DIR, 'riddles.json');
  const raw = JSON.parse(fs.readFileSync(riddlesPath, 'utf8'));
  return raw.map((r, i) => ({ ...r, id: i + 1 }));
}

// ─── API de la base de datos ──────────────────

const db = {
  // JUGADORES
  getPlayer(id) {
    const p = readDB().players[id];
    if (p && !p.unlocked_items) p.unlocked_items = { hats: ['none'], accessories: ['none'], colors: ['#FFB347', '#6C63FF'] };
    return p || null;
  },

  getPlayerByName(name) {
    const data = readDB();
    const lowerName = name.toLowerCase();
    const p = Object.values(data.players).find(p => p.name.toLowerCase() === lowerName) || null;
    if (p && !p.unlocked_items) p.unlocked_items = { hats: ['none'], accessories: ['none'], colors: ['#FFB347', '#6C63FF'] };
    return p;
  },

  createPlayer(player) {
    const data = readDB();
    data.players[player.id] = player;
    writeDB(data);
    return player;
  },

  updatePlayer(id, fields) {
    const data = readDB();
    if (!data.players[id]) return null;
    data.players[id] = { ...data.players[id], ...fields };
    writeDB(data);
    return data.players[id];
  },

  addScore(id, points) {
    const data = readDB();
    if (!data.players[id]) return null;
    data.players[id].score = (data.players[id].score || 0) + points;
    writeDB(data);
    return data.players[id];
  },

  buyItem(id, itemType, itemValue, price) {
    const data = readDB();
    const player = data.players[id];
    if (!player) return null;
    
    if (!player.unlocked_items) {
      player.unlocked_items = { hats: ['none'], accessories: ['none'], colors: ['#FFB347', '#6C63FF'] };
    }

    if (player.score < price) return { error: 'No tienes suficientes puntos' };
    
    if (player.unlocked_items[itemType].includes(itemValue)) {
      return { error: 'Ya tienes este ítem' };
    }

    player.score -= price;
    player.unlocked_items[itemType].push(itemValue);
    writeDB(data);
    
    return { success: true, player };
  },

  // ADIVINANZAS
  getRiddles() {
    return getRiddles();
  },

  getRiddleById(id) {
    return getRiddles().find(r => r.id === parseInt(id)) || null;
  },

  getRandomRiddle(difficulty, excludeIds = []) {
    let riddles = getRiddles();
    if (difficulty) riddles = riddles.filter(r => r.difficulty === difficulty);
    const available = riddles.filter(r => !excludeIds.includes(r.id));
    const pool = available.length > 0 ? available : riddles;
    const allCompleted = available.length === 0;
    const riddle = pool[Math.floor(Math.random() * pool.length)];
    return { riddle, allCompleted };
  },

  // HISTORIAL
  addHistory(record) {
    const data = readDB();
    record.id = data.next_history_id++;
    record.played_at = new Date().toISOString();
    data.game_history.push(record);
    writeDB(data);
    return record;
  },

  getCorrectRiddleIds(playerId) {
    const data = readDB();
    return data.game_history
      .filter(h => h.player_id === playerId && h.correct)
      .map(h => h.riddle_id);
  },

  getPlayerStats(playerId) {
    const data = readDB();
    const history = data.game_history.filter(h => h.player_id === playerId);
    return {
      total_played:  history.length,
      total_correct: history.filter(h => h.correct).length,
      hints_used:    history.filter(h => h.used_hint).length,
      total_earned:  history.reduce((s, h) => s + (h.points_earned || 0), 0),
    };
  },

  // LEADERBOARD
  getLeaderboard(limit = 10) {
    const data = readDB();
    return Object.values(data.players)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  },
};

module.exports = { db };
