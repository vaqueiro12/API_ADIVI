const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');
const { db } = require('./database');

const app  = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ════════════════════════════════════════════
// 👤 JUGADORES
// ════════════════════════════════════════════

// Crear o recuperar jugador
app.post('/api/player/create', (req, res) => {
  const { name } = req.body;
  if (!name || name.trim().length < 2)
    return res.status(400).json({ error: 'El nombre debe tener al menos 2 caracteres' });

  const existing = db.getPlayerByName(name.trim());
  if (existing)
    return res.json({ success: true, player: existing, message: '¡Bienvenido de vuelta!' });

  const player = db.createPlayer({
    id:          uuidv4(),
    name:        name.trim(),
    score:       0,
    hat:         'none',
    skin_color:  '#FFB347',
    accessory:   'none',
    shirt_color: '#6C63FF',
    unlocked_items: { hats: ['none'], accessories: ['none'], colors: ['#FFB347', '#6C63FF'] },
    created_at:  new Date().toISOString(),
  });

  res.status(201).json({ success: true, player, message: '¡Jugador creado!' });
});

// Obtener jugador
app.get('/api/player/:id', (req, res) => {
  const player = db.getPlayer(req.params.id);
  if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });
  res.json({ success: true, player });
});

// Personalizar personaje
app.put('/api/player/:id/customize', (req, res) => {
  const player = db.getPlayer(req.params.id);
  if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });

  const validHats        = ['none','pirate','wizard','crown','cowboy','party'];
  const validAccessories = ['none','glasses','scarf','mustache','wings','mask'];
  const { hat, skin_color, accessory, shirt_color } = req.body;

  const updated = db.updatePlayer(req.params.id, {
    hat:         validHats.includes(hat)              ? hat        : player.hat,
    accessory:   validAccessories.includes(accessory) ? accessory  : player.accessory,
    skin_color:  skin_color  || player.skin_color,
    shirt_color: shirt_color || player.shirt_color,
  });

  res.json({ success: true, player: updated, message: '¡Personaje actualizado!' });
});

// Stats del jugador
app.get('/api/player/:id/stats', (req, res) => {
  const player = db.getPlayer(req.params.id);
  if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });
  const stats = db.getPlayerStats(req.params.id);
  res.json({ success: true, player, stats });
});

// ════════════════════════════════════════════
// 🧩 ADIVINANZAS
// ════════════════════════════════════════════

// Adivinanza aleatoria
app.get('/api/riddle/random', (req, res) => {
  const { difficulty, player_id } = req.query;

  const excludeIds = player_id ? db.getCorrectRiddleIds(player_id) : [];
  const { riddle, allCompleted } = db.getRandomRiddle(difficulty, excludeIds);

  if (!riddle) return res.status(404).json({ error: 'No hay adivinanzas disponibles' });
  const { answer, ...safe } = riddle;

  // Shuffle options if they exist
  if (safe.options) {
    safe.options = [...safe.options].sort(() => Math.random() - 0.5);
  }

  res.json({ success: true, riddle: safe, allCompleted });
});

// Responder adivinanza
app.post('/api/riddle/answer', (req, res) => {
  const { player_id, riddle_id, answer, used_hint } = req.body;
  if (!player_id || !riddle_id || !answer)
    return res.status(400).json({ error: 'Faltan campos requeridos' });

  const riddle = db.getRiddleById(riddle_id);
  if (!riddle) return res.status(404).json({ error: 'Adivinanza no encontrada' });

  const player = db.getPlayer(player_id);
  if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });

  const normalize = s => s.toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const isCorrect  = normalize(answer) === normalize(riddle.answer);
  let pointsEarned = 0;

  if (isCorrect) {
    pointsEarned = used_hint ? Math.floor(riddle.points / 2) : riddle.points;
    db.addScore(player_id, pointsEarned);
  }

  db.addHistory({
    player_id,
    riddle_id: riddle.id,
    correct:       isCorrect,
    used_hint:     !!used_hint,
    points_earned: pointsEarned,
  });

  const updatedPlayer = db.getPlayer(player_id);

  res.json({
    success:        true,
    correct:        isCorrect,
    points_earned:  pointsEarned,
    correct_answer: isCorrect ? null : riddle.answer,
    player:         updatedPlayer,
    message: isCorrect
      ? `¡Correcto! +${pointsEarned} puntos 🎉`
      : `Incorrecto 😢 La respuesta era: "${riddle.answer}"`,
  });
});

// ════════════════════════════════════════════
// 🛒 TIENDA
// ════════════════════════════════════════════

app.post('/api/shop/buy', (req, res) => {
  const { player_id, item_type, item_value, price } = req.body;
  if (!player_id || !item_type || !item_value || price === undefined) {
    return res.status(400).json({ error: 'Faltan campos' });
  }

  const result = db.buyItem(player_id, item_type, item_value, price);
  if (!result) return res.status(404).json({ error: 'Jugador no encontrado' });
  if (result.error) return res.status(400).json({ error: result.error });

  res.json({ success: true, player: result.player, message: '¡Compra exitosa!' });
});

// ════════════════════════════════════════════
// 🏆 LEADERBOARD
// ════════════════════════════════════════════

app.get('/api/leaderboard', (req, res) => {
  const leaderboard = db.getLeaderboard(10);
  res.json({ success: true, leaderboard });
});

// ── Servir frontend ──────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Inicio ───────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('🎮 ═══════════════════════════════════════');
  console.log('   🧩 AdivinApp — Servidor listo');
  console.log(`   🌐 http://localhost:${PORT}`);
  console.log('   💾 Base de datos: data/db.json');
  console.log('🎮 ═══════════════════════════════════════');
  console.log('');
});
