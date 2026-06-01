/* ═══════════════════════════════════════════════
   AdivinApp — Frontend Logic
   API base: http://localhost:8080/api
═══════════════════════════════════════════════ */

const API = 'http://localhost:8080/api';

// ─── Estado global ────────────────────────────
let state = {
  player: null,
  riddle: null,
  hintUsed: false,
  streak: 0,
  correct: 0,
  // customización en progreso
  pendingSkin: null,
  pendingShirt: null,
  pendingHat: null,
  pendingAccessory: null,
};

// ─── SVG helpers ─────────────────────────────

const HATS = {
  none: '',
  wizard: `
    <polygon points="60,10 40,55 80,55" fill="#7B2FBE" stroke="#5a1a9e" stroke-width="1.5"/>
    <ellipse cx="60" cy="55" rx="22" ry="7" fill="#9B59D0"/>
    <circle cx="60" cy="28" r="5" fill="#FFD700"/>
    <polygon points="60,14 57,22 63,22" fill="#FFD700"/>`,
  pirate: `
    <ellipse cx="60" cy="44" rx="28" ry="8" fill="#1a1a2e"/>
    <rect x="46" y="22" width="28" height="24" rx="4" fill="#1a1a2e"/>
    <text x="60" y="40" text-anchor="middle" font-size="14" fill="white">☠️</text>`,
  crown: `
    <polygon points="36,50 36,32 44,42 52,26 60,38 68,26 76,42 84,32 84,50" fill="#FFD700" stroke="#FFA000" stroke-width="1.5"/>
    <circle cx="52" cy="30" r="4" fill="#FF4757"/>
    <circle cx="60" cy="26" r="4" fill="#4ECDC4"/>
    <circle cx="68" cy="30" r="4" fill="#FF4757"/>`,
  cowboy: `
    <ellipse cx="60" cy="48" rx="35" ry="9" fill="#8B6914"/>
    <path d="M 30 48 Q 60 25 90 48" fill="#A0790F" stroke="#8B6914" stroke-width="1"/>
    <rect x="42" y="46" width="36" height="5" rx="2" fill="#6B4C0A"/>`,
  party: `
    <polygon points="60,12 48,48 72,48" fill="#FF6B9D"/>
    <polygon points="60,12 50,45 55,45" fill="#6C63FF" opacity="0.7"/>
    <circle cx="60" cy="12" r="4" fill="#FFD700"/>
    <circle cx="52" cy="30" r="3" fill="#4ECDC4"/>
    <circle cx="68" cy="30" r="3" fill="#FFD700"/>
    <ellipse cx="60" cy="48" rx="16" ry="4" fill="#FF6B9D" opacity="0.5"/>`,
};

const ACCESSORIES = {
  none: '',
  glasses: `
    <rect x="36" y="56" width="18" height="12" rx="5" fill="none" stroke="#1a1a2e" stroke-width="2.5"/>
    <rect x="66" y="56" width="18" height="12" rx="5" fill="none" stroke="#1a1a2e" stroke-width="2.5"/>
    <line x1="54" y1="62" x2="66" y2="62" stroke="#1a1a2e" stroke-width="2"/>
    <line x1="36" y1="62" x2="30" y2="62" stroke="#1a1a2e" stroke-width="2"/>
    <line x1="84" y1="62" x2="90" y2="62" stroke="#1a1a2e" stroke-width="2"/>`,
  scarf: `
    <rect x="36" y="83" width="48" height="10" rx="4" fill="#FF6B6B"/>
    <rect x="54" y="90" width="14" height="22" rx="4" fill="#FF6B6B"/>
    <rect x="36" y="83" width="48" height="4" rx="2" fill="#FF4444"/>`,
  mustache: `
    <path d="M 46 79 Q 52 76 58 79 Q 60 81 62 79 Q 68 76 74 79 Q 68 84 62 82 Q 60 81 58 82 Q 52 84 46 79 Z" fill="#4a3000"/>`,
  wings: `
    <ellipse cx="18" cy="100" rx="16" ry="22" fill="rgba(108,99,255,0.55)" transform="rotate(-20,18,100)"/>
    <ellipse cx="102" cy="100" rx="16" ry="22" fill="rgba(108,99,255,0.55)" transform="rotate(20,102,100)"/>
    <ellipse cx="14" cy="105" rx="10" ry="14" fill="rgba(155,89,182,0.35)" transform="rotate(-15,14,105)"/>
    <ellipse cx="106" cy="105" rx="10" ry="14" fill="rgba(155,89,182,0.35)" transform="rotate(15,106,105)"/>`,
  mask: `
    <path d="M 32 60 Q 60 45 88 60 Q 80 74 60 76 Q 40 74 32 60 Z" fill="rgba(108,99,255,0.75)" stroke="#6C63FF" stroke-width="1.5"/>
    <circle cx="48" cy="62" r="6" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1.5"/>
    <circle cx="72" cy="62" r="6" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1.5"/>`,
};

function applyCharacterToSVG(svgId, player) {
  const skin   = player?.skin_color   || '#FFB347';
  const shirt  = player?.shirt_color  || '#6C63FF';
  const hat    = player?.hat          || 'none';
  const acc    = player?.accessory    || 'none';

  const skinEls = {
    'char-head': svgId === 'character-svg', 'char-neck': true, 'char-ear-l': true,
    'char-ear-r': true, 'prev-head': svgId === 'preview-svg',
    'prev-neck': true, 'prev-ear-l': true, 'prev-ear-r': true,
  };

  const prefix = svgId === 'character-svg' ? 'char' : 'prev';
  const svgEl = document.getElementById(svgId);
  if (!svgEl) return;

  // Skin color
  ['head','neck','ear-l','ear-r'].forEach(part => {
    const el = svgEl.querySelector(`#${prefix}-${part}`);
    if (el) el.setAttribute('fill', skin);
  });
  // Hands
  ['hand-l','hand-r'].forEach(part => {
    const el = svgEl.querySelector(`#${prefix}-${part}`);
    if (el) el.setAttribute('fill', skin);
  });
  // Main hands (character svg circles)
  if (svgId === 'character-svg') {
    svgEl.querySelectorAll('circle').forEach(c => {
      if (parseFloat(c.getAttribute('r')) === 7) c.setAttribute('fill', skin);
    });
  }

  // Shirt color
  ['shirt','arm-l','arm-r'].forEach(part => {
    const el = svgEl.querySelector(`#${prefix}-${part}`);
    if (el) el.setAttribute('fill', shirt);
  });

  // Hat
  const hatLayer = svgEl.querySelector(`#${svgId === 'character-svg' ? 'hat' : 'preview-hat'}-layer`);
  if (hatLayer) hatLayer.innerHTML = HATS[hat] || '';

  // Accessory
  const accLayer = svgEl.querySelector(`#${svgId === 'character-svg' ? 'accessory' : 'preview-accessory'}-layer`);
  if (accLayer) accLayer.innerHTML = ACCESSORIES[acc] || '';
}

// ─── Navegación de pantallas ──────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ─── Inicio de sesión ─────────────────────────
async function startGame() {
  const name = document.getElementById('input-name').value.trim();
  if (!name) {
    shakeElement('input-name');
    return;
  }

  const btn = document.getElementById('btn-start');
  btn.disabled = true;
  btn.textContent = 'Cargando...';

  try {
    const res = await fetch(`${API}/player/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);

    state.player = data.player;
    state.streak = 0;
    state.correct = 0;
    
    // Auto-login persistence
    localStorage.setItem('saved_player_id', state.player.id);

    updatePlayerDisplay();
    applyCharacterToSVG('character-svg', state.player);

    showScreen('screen-game');
    await loadNewRiddle();

  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>¡Empezar aventura!</span><span class="btn-icon">🚀</span>';
  }
}

function logout() {
  if (confirm('¿Seguro que quieres salir?')) {
    state = { player: null, riddle: null, hintUsed: false, streak: 0, correct: 0 };
    document.getElementById('input-name').value = '';
    localStorage.removeItem('saved_player_id');
    showScreen('screen-login');
  }
}

// ─── Actualizar UI del jugador ─────────────────
function updatePlayerDisplay() {
  document.getElementById('display-player-name').textContent = state.player?.name || '';
  document.getElementById('display-score').textContent = state.player?.score ?? 0;
  document.getElementById('stat-correct').textContent = state.correct;
  document.getElementById('stat-streak').textContent = state.streak;
}

// ─── Cargar adivinanza ────────────────────────
async function loadNewRiddle() {
  // Ocultar feedback, mostrar riddle card
  document.getElementById('feedback-card').style.display = 'none';
  const card = document.getElementById('riddle-card');
  card.style.display = 'block';
  card.style.opacity = '0';

  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';
  document.getElementById('hint-container').style.display = 'none';
  document.getElementById('btn-hint').disabled = false;
  state.hintUsed = false;

  document.getElementById('riddle-question').textContent = '⏳ Cargando adivinanza...';

  try {
    const url = new URL(`${API}/riddle/random`);
    if (state.player?.id) url.searchParams.set('player_id', state.player.id);

    const res = await fetch(url);
    const data = await res.json();
    if (!data.success) throw new Error('No se pudo cargar adivinanza');

    state.riddle = data.riddle;

    const diffMap = { easy: '🟢 Fácil', medium: '🟡 Medio', hard: '🔴 Difícil' };
    const badge = document.getElementById('riddle-difficulty-badge');
    badge.textContent = diffMap[data.riddle.difficulty] || '🟢 Fácil';
    badge.className = 'riddle-badge ' + (data.riddle.difficulty || 'easy');
    document.getElementById('riddle-points-badge').textContent = `+${data.riddle.points} pts`;
    document.getElementById('riddle-question').textContent = data.riddle.question;

    // Renderizar opciones
    const labels = ['A', 'B', 'C', 'D'];
    if (data.riddle.options) {
      grid.innerHTML = data.riddle.options.map((opt, i) => `
        <button class="option-btn" onclick="submitAnswer('${escapeHtml(opt)}')">
          <strong style="color:var(--purple); margin-right:8px;">${labels[i]}</strong> ${escapeHtml(opt)}
        </button>
      `).join('');
    }

    // Animación fade-in
    card.style.transition = 'opacity 0.4s';
    setTimeout(() => { card.style.opacity = '1'; }, 50);

    if (data.allCompleted) {
      showToast('🏆 ¡Has respondido todas las adivinanzas! Empezando de nuevo...');
    }

  } catch (err) {
    document.getElementById('riddle-question').textContent = 'Error cargando la adivinanza. ¿El servidor está encendido?';
  }
}

// ─── Mostrar pista ─────────────────────────────
function showHint() {
  if (!state.riddle || state.hintUsed) return;
  state.hintUsed = true;
  document.getElementById('hint-text').textContent = state.riddle.hint;
  document.getElementById('hint-container').style.display = 'block';
  document.getElementById('btn-hint').disabled = true;
  document.getElementById('btn-hint').textContent = '💡 Pista usada';
}

// ─── Enviar respuesta ─────────────────────────
async function submitAnswer(answer) {
  if (!state.riddle || !state.player || !answer) return;

  const btns = document.querySelectorAll('.option-btn');
  btns.forEach(b => b.disabled = true);

  try {
    const res = await fetch(`${API}/riddle/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_id: state.player.id,
        riddle_id: state.riddle.id,
        answer,
        used_hint: state.hintUsed,
      }),
    });
    const data = await res.json();

    state.player = data.player;

    if (data.correct) {
      state.streak++;
      state.correct++;
      showFeedback(true, data.points_earned, data.message);
      triggerConfetti();
      showFloatingPoints(data.points_earned);
      animateScore();
      // personaje celebra
      celebrateCharacter();
    } else {
      state.streak = 0;
      showFeedback(false, 0, data.message);
      shakeElement('riddle-card');
      sadCharacter();
    }

    updatePlayerDisplay();
    applyCharacterToSVG('character-svg', state.player);

  } catch (err) {
    alert('Error conectando con el servidor.');
    btns.forEach(b => b.disabled = false);
  }
}

// ─── Mostrar feedback ─────────────────────────
function showFeedback(correct, points, msg) {
  document.getElementById('riddle-card').style.display = 'none';
  const fc = document.getElementById('feedback-card');
  fc.style.display = 'block';

  document.getElementById('feedback-emoji').textContent = correct ? '🎉' : '😢';
  const title = document.getElementById('feedback-title');
  title.textContent = correct ? '¡Correcto!' : '¡Incorrecto!';
  title.className = 'feedback-title ' + (correct ? 'correct' : 'wrong');
  document.getElementById('feedback-msg').textContent = msg;

  const pp = document.getElementById('points-pop');
  if (correct && points > 0) {
    pp.textContent = `+${points} pts`;
    pp.style.display = 'block';
  } else {
    pp.style.display = 'none';
  }
}

function nextRiddle() {
  loadNewRiddle();
}

// ─── Personalización ──────────────────────────
function openCustomize() {
  if (!state.player) return;

  // Inicializar estado pendiente con valores actuales
  state.pendingSkin  = state.player.skin_color;
  state.pendingShirt = state.player.shirt_color;
  state.pendingHat   = state.player.hat;
  state.pendingAccessory = state.player.accessory;

  // Marcar selecciones actuales
  markColorSelected('skin-colors', state.player.skin_color);
  markColorSelected('shirt-colors', state.player.shirt_color);
  markOptSelected('.opt-btn', state.player.hat, 0);
  markOptSelected('.opt-btn', state.player.accessory, 6);

  // Renderizar preview
  applyCustomizePreview();
  updateShopUI();
  document.getElementById('modal-customize').style.display = 'flex';
}

function updateShopUI() {
  if (!state.player || !state.player.unlocked_items) return;
  const unlocks = state.player.unlocked_items;

  document.querySelectorAll('#modal-customize .color-btn, #modal-customize .opt-btn').forEach(btn => {
    const type = btn.dataset.type;
    const val = btn.dataset.val;
    if (!type || !val) return;

    const isUnlocked = unlocks[type] && unlocks[type].includes(val);
    if (isUnlocked) {
      btn.classList.remove('locked');
      const priceTag = btn.querySelector('.price-tag');
      if (priceTag) priceTag.style.display = 'none';
      if (btn.classList.contains('color-btn') && btn.innerHTML === '🔒') btn.innerHTML = '';
    } else {
      btn.classList.add('locked');
      if (btn.classList.contains('color-btn')) btn.innerHTML = '🔒';
    }
  });
}

async function handleItemClick(btn) {
  if (!state.player || !state.player.unlocked_items) return;
  
  const type = btn.dataset.type;
  const val = btn.dataset.val;
  const price = parseInt(btn.dataset.price || '0', 10);
  const unlocks = state.player.unlocked_items;

  const isUnlocked = unlocks[type] && unlocks[type].includes(val);

  if (isUnlocked) {
    // Equiparlo
    if (type === 'colors' && btn.closest('#skin-colors')) selectSkin(btn, val);
    else if (type === 'colors' && btn.closest('#shirt-colors')) selectShirt(btn, val);
    else if (type === 'hats') selectHat(btn, val);
    else if (type === 'accessories') selectAccessory(btn, val);
  } else {
    // Comprar
    if (state.player.score < price) {
      showToast('❌ Necesitas ' + price + ' puntos para desbloquear esto.');
      return;
    }
    if (confirm('¿Quieres desbloquear esto por ' + price + ' puntos?')) {
      await buyItem(type, val, price, btn);
    }
  }
}

async function buyItem(type, val, price, btn) {
  try {
    const res = await fetch(`${API}/shop/buy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: state.player.id, item_type: type, item_value: val, price })
    });
    const data = await res.json();
    if (data.success) {
      state.player = data.player;
      updatePlayerDisplay();
      updateShopUI();
      showToast('🎉 ¡Ítem desbloqueado!');
      handleItemClick(btn); // Equiparlo automáticamente
    } else {
      showToast('❌ Error: ' + data.error);
    }
  } catch (err) {
    showToast('❌ Error al comprar');
  }
}

function closeCustomize() {
  document.getElementById('modal-customize').style.display = 'none';
}

function selectSkin(btn, color) {
  state.pendingSkin = color;
  markColorSelected('skin-colors', color);
  applyCustomizePreview();
}

function selectShirt(btn, color) {
  state.pendingShirt = color;
  markColorSelected('shirt-colors', color);
  applyCustomizePreview();
}

function selectHat(btn, hat) {
  state.pendingHat = hat;
  document.querySelectorAll('.option-group:nth-child(3) .opt-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  applyCustomizePreview();
}

function selectAccessory(btn, acc) {
  state.pendingAccessory = acc;
  document.querySelectorAll('.option-group:nth-child(4) .opt-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  applyCustomizePreview();
}

function applyCustomizePreview() {
  const fake = {
    skin_color:  state.pendingSkin  || '#FFB347',
    shirt_color: state.pendingShirt || '#6C63FF',
    hat:         state.pendingHat   || 'none',
    accessory:   state.pendingAccessory || 'none',
  };
  applyCharacterToSVG('preview-svg', fake);
}

async function saveCustomization() {
  if (!state.player) return;
  try {
    const res = await fetch(`${API}/player/${state.player.id}/customize`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hat:         state.pendingHat,
        skin_color:  state.pendingSkin,
        accessory:   state.pendingAccessory,
        shirt_color: state.pendingShirt,
      }),
    });
    const data = await res.json();
    if (data.success) {
      state.player = data.player;
      applyCharacterToSVG('character-svg', state.player);
      closeCustomize();
      showToast('✨ ¡Personaje guardado!');
    }
  } catch (err) {
    alert('Error guardando personalización');
  }
}

// ─── Leaderboard ──────────────────────────────
async function showLeaderboard() {
  document.getElementById('modal-leaderboard').style.display = 'flex';
  document.getElementById('leaderboard-list').innerHTML = '<div class="loading-spin">⏳ Cargando...</div>';

  try {
    const res = await fetch(`${API}/leaderboard`);
    const data = await res.json();
    const list = data.leaderboard;

    if (!list.length) {
      document.getElementById('leaderboard-list').innerHTML = '<div class="empty-lb">😴 Aún no hay jugadores. ¡Sé el primero!</div>';
      return;
    }

    const rankClass = (i) => i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : 'other';
    const rankLabel = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1;

    document.getElementById('leaderboard-list').innerHTML = list.map((p, i) => `
      <div class="lb-item" style="animation-delay:${i * 0.07}s">
        <div class="lb-rank ${rankClass(i)}">${rankLabel(i)}</div>
        <div class="lb-name">${escapeHtml(p.name)}</div>
        <div class="lb-score">${p.score} pts</div>
      </div>
    `).join('');
  } catch {
    document.getElementById('leaderboard-list').innerHTML = '<div class="empty-lb">❌ Error cargando el ranking</div>';
  }
}

function closeLeaderboard() {
  document.getElementById('modal-leaderboard').style.display = 'none';
}

// ─── Efectos visuales ─────────────────────────
function triggerConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * canvas.width,
    y: -20,
    r: Math.random() * 7 + 4,
    d: Math.random() * 20 + 8,
    color: ['#6C63FF','#FF6B9D','#4ECDC4','#FFD700','#FF6B6B','#A29BFE'][Math.floor(Math.random() * 6)],
    tilt: Math.random() * 10 - 5,
    speed: Math.random() * 3 + 2,
  }));

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, p.tilt, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      p.y += p.speed;
      p.x += Math.sin(frame * 0.05 + p.d) * 1.5;
      p.tilt += 0.05;
    });
    frame++;
    if (frame < 90) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

function showFloatingPoints(pts) {
  const el = document.getElementById('float-points');
  const scoreEl = document.getElementById('display-score');
  const rect = scoreEl.getBoundingClientRect();
  el.style.left = rect.left + 'px';
  el.style.top  = rect.top  + 'px';
  el.textContent = `+${pts}`;
  el.style.display = 'block';
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = 'floatUp 1.2s ease-out forwards';
  setTimeout(() => { el.style.display = 'none'; }, 1200);
}

function animateScore() {
  const el = document.getElementById('display-score');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function shakeElement(id) {
  const el = document.getElementById(id);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 600);
}

function celebrateCharacter() {
  const svg = document.getElementById('character-svg');
  svg.style.transition = 'transform 0.1s';
  let count = 0;
  const interval = setInterval(() => {
    svg.style.transform = count % 2 === 0 ? 'rotate(-8deg) scale(1.1)' : 'rotate(8deg) scale(1.1)';
    count++;
    if (count > 5) { clearInterval(interval); svg.style.transform = ''; }
  }, 100);
}

function sadCharacter() {
  const mouth = document.getElementById('char-mouth');
  if (!mouth) return;
  const original = mouth.getAttribute('d');
  mouth.setAttribute('d', 'M 50 80 Q 60 74 70 80');
  setTimeout(() => mouth.setAttribute('d', original), 1500);
}

function showToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = `
    position:fixed; bottom:24px; left:50%; transform:translateX(-50%);
    background:rgba(108,99,255,0.9); color:#fff; padding:12px 24px;
    border-radius:12px; font-weight:700; font-size:0.95rem; z-index:9999;
    backdrop-filter:blur(10px); box-shadow:0 4px 20px rgba(108,99,255,0.4);
    animation:slideUp 0.3s ease; border:1px solid rgba(255,255,255,0.15);
  `;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ─── Helpers ──────────────────────────────────
function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function markColorSelected(groupId, value) {
  document.querySelectorAll(`#${groupId} .color-btn`).forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.val === value);
  });
}

function markOptSelected(selector, value, offset) {
  const btns = document.querySelectorAll(selector);
  btns.forEach(b => {
    if (b.closest('.option-group')) {
      // handled per-group by selectHat/selectAccessory
    }
  });
}

function closeModalOutside(e, id) {
  if (e.target.id === id) {
    document.getElementById(id).style.display = 'none';
  }
}

// ─── Keyboard global ──────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('modal-customize').style.display = 'none';
    document.getElementById('modal-leaderboard').style.display = 'none';
  }
});

// ─── Init ─────────────────────────────────────
document.getElementById('input-name').addEventListener('keydown', e => {
  if (e.key === 'Enter') startGame();
});

window.addEventListener('load', async () => {
  const savedId = localStorage.getItem('saved_player_id');
  if (savedId) {
    try {
      const res = await fetch(`${API}/player/${savedId}`);
      const data = await res.json();
      if (data.success && data.player) {
        state.player = data.player;
        state.streak = 0;
        state.correct = 0;
        updatePlayerDisplay();
        applyCharacterToSVG('character-svg', state.player);
        showScreen('screen-game');
        await loadNewRiddle();
      } else {
        localStorage.removeItem('saved_player_id');
      }
    } catch (e) {
      localStorage.removeItem('saved_player_id');
    }
  }
});
