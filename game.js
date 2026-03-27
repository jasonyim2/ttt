/* ============================================================
   구구단 왕국 - Game Logic
   ============================================================ */

// ── Colour palette for learn cards (per dan) ──
const DAN_COLORS = [
  { bg: 'rgba(255,61,106,0.18)',  border: '#ff3d6a' },
  { bg: 'rgba(255,152,0,0.18)',   border: '#ff9800' },
  { bg: 'rgba(255,235,59,0.15)', border: '#ffeb3b' },
  { bg: 'rgba(76,175,80,0.18)',   border: '#4caf50' },
  { bg: 'rgba(33,150,243,0.18)',  border: '#2196f3' },
  { bg: 'rgba(156,39,176,0.18)',  border: '#9c27b0' },
  { bg: 'rgba(0,188,212,0.18)',   border: '#00bcd4' },
  { bg: 'rgba(233,30,99,0.18)',   border: '#e91e63' },
];

const DAN_EMOJIS   = ['🔴','🟠','🟡','🟢','🔵','🟣','🩵','💜'];
const FLOAT_EMOJIS = ['⭐','🌈','🎈','🎉','✨','🍀','🌸','🦋','🎊','💫','🌟','🎀'];

// ── State ──
let highScore        = parseInt(localStorage.getItem('ggHighScore') || '0');
let currentMode      = null;  // 'quiz' | 'speed'
let quizScore        = 0;
let quizIndex        = 0;
let quizQuestions    = [];
let speedScore       = 0;
let speedCorrect     = 0;
let speedWrong       = 0;
let speedTimerVal    = 60;
let speedTimerID     = null;
let speedCurrent     = null;
let confettiAnim     = null;
let currentLearnDan  = 2;

// ─────────────────────────────────────────────
//  Floating Emoji Background
// ─────────────────────────────────────────────
function initEmojiBg() {
  const bg = document.getElementById('emojiBg');
  for (let i = 0; i < 18; i++) {
    const el = document.createElement('div');
    el.className = 'emoji-float';
    el.textContent = FLOAT_EMOJIS[i % FLOAT_EMOJIS.length];
    el.style.left      = Math.random() * 100 + '%';
    el.style.animationDuration = (10 + Math.random() * 14) + 's';
    el.style.animationDelay   = (Math.random() * 14) + 's';
    el.style.fontSize  = (1.2 + Math.random() * 1.5) + 'rem';
    bg.appendChild(el);
  }
}

// ─────────────────────────────────────────────
//  Mascot click
// ─────────────────────────────────────────────
const MASCOTS = ['🦁','🐯','🐼','🦊','🐸','🐨','🐮','🐷'];
let mascotIdx = 0;
document.getElementById('mascot').addEventListener('click', () => {
  mascotIdx = (mascotIdx + 1) % MASCOTS.length;
  document.getElementById('mascot').textContent = MASCOTS[mascotIdx];
});

// ─────────────────────────────────────────────
//  Screen management
// ─────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function goHome() {
  stopSpeed();
  showScreen('screenHome');
  document.getElementById('homeHighScore').textContent = highScore;
}

// ─────────────────────────────────────────────
//  LEARN MODE
// ─────────────────────────────────────────────
function goLearn() {
  showScreen('screenLearn');
  buildDanGrid();
  showTable(currentLearnDan);
}

function buildDanGrid() {
  const grid = document.getElementById('danGrid');
  grid.innerHTML = '';
  for (let d = 2; d <= 9; d++) {
    const btn = document.createElement('button');
    btn.className = 'dan-btn' + (d === currentLearnDan ? ' active' : '');
    btn.textContent = d + '단';
    btn.style.color = DAN_COLORS[d - 2].border;
    btn.style.borderColor = DAN_COLORS[d - 2].border;
    if (d === currentLearnDan) btn.style.background = DAN_COLORS[d - 2].bg;
    btn.onclick = () => {
      currentLearnDan = d;
      document.querySelectorAll('.dan-btn').forEach((b, i) => {
        b.classList.remove('active');
        b.style.background = 'rgba(255,255,255,0.1)';
      });
      btn.classList.add('active');
      btn.style.background = DAN_COLORS[d - 2].bg;
      showTable(d);
    };
    grid.appendChild(btn);
  }
}

function showTable(dan) {
  const area = document.getElementById('tableArea');
  area.innerHTML = '';
  const c = DAN_COLORS[dan - 2];
  for (let i = 1; i <= 9; i++) {
    const card = document.createElement('div');
    card.className = 'table-card';
    card.style.setProperty('--card-bg',     c.bg);
    card.style.setProperty('--card-border', c.border);
    card.style.animationDelay = (i * 0.04) + 's';
    card.innerHTML = `
      <span class="eq">${DAN_EMOJIS[dan-2]} ${dan} × ${i}</span>
      <span>=</span>
      <span class="num">${dan * i}</span>
    `;
    area.appendChild(card);
  }
}

// ─────────────────────────────────────────────
//  QUIZ MODE
// ─────────────────────────────────────────────
function goQuiz() {
  currentMode   = 'quiz';
  quizScore     = 0;
  quizIndex     = 0;
  quizQuestions = generateQuestions(10);
  document.getElementById('quizScore').textContent = 0;
  showScreen('screenQuiz');
  showQuizQuestion();
}

function generateQuestions(n) {
  const qs = [];
  for (let i = 0; i < n; i++) {
    const a = randInt(2, 9);
    const b = randInt(1, 9);
    qs.push({ a, b, ans: a * b });
  }
  return qs;
}

function showQuizQuestion() {
  if (quizIndex >= quizQuestions.length) {
    endGame('quiz');
    return;
  }
  const q = quizQuestions[quizIndex];
  document.getElementById('quizQuestion').textContent = `${q.a} × ${q.b} = ?`;
  document.getElementById('quizCounter').textContent  = `${quizIndex + 1} / ${quizQuestions.length}`;
  document.getElementById('quizProgressFill').style.width = ((quizIndex + 1) / quizQuestions.length * 100) + '%';
  document.getElementById('quizFeedback').textContent = '';

  // Generate wrong choices
  const choices = generateChoices(q.ans, 4);
  const choicesEl = document.getElementById('quizChoices');
  choicesEl.innerHTML = '';
  choices.forEach(val => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.id = 'choice-' + val;
    btn.textContent = val;
    btn.onclick = () => checkQuizAnswer(val, q.ans);
    choicesEl.appendChild(btn);
  });
}

function generateChoices(correct, count) {
  const set = new Set([correct]);
  while (set.size < count) {
    const offset = randInt(-20, 20);
    const candidate = correct + offset;
    if (candidate > 0 && candidate !== correct) set.add(candidate);
  }
  return shuffle([...set]);
}

function checkQuizAnswer(chosen, correct) {
  // Disable all buttons
  document.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);

  const isCorrect = chosen === correct;
  const fb = document.getElementById('quizFeedback');

  if (isCorrect) {
    document.getElementById('choice-' + chosen).classList.add('correct');
    fb.textContent = ['🎉 정답!', '⭐ 맞아요!', '🌟 훌륭해요!', '💯 완벽!'][randInt(0, 3)];
    quizScore += 10;
    document.getElementById('quizScore').textContent = quizScore;
  } else {
    document.getElementById('choice-' + chosen).classList.add('wrong');
    document.getElementById('choice-' + correct).classList.add('correct');
    fb.textContent = `😢 정답은 ${correct}이에요!`;
  }

  quizIndex++;
  setTimeout(showQuizQuestion, 900);
}

// ─────────────────────────────────────────────
//  SPEED MODE
// ─────────────────────────────────────────────
function goSpeed() {
  currentMode  = 'speed';
  speedScore   = 0;
  speedCorrect = 0;
  speedWrong   = 0;
  speedTimerVal = 60;

  document.getElementById('speedTimer').textContent   = 60;
  document.getElementById('speedCorrect').textContent = 0;
  document.getElementById('speedWrong').textContent   = 0;
  document.getElementById('speedScore').textContent   = 0;

  document.getElementById('speedStartMsg').classList.remove('hidden');
  document.getElementById('speedGame').classList.add('hidden');

  showScreen('screenSpeed');
}

function startSpeed() {
  document.getElementById('speedStartMsg').classList.add('hidden');
  document.getElementById('speedGame').classList.remove('hidden');
  newSpeedQuestion();
  document.getElementById('speedInput').focus();

  speedTimerID = setInterval(() => {
    speedTimerVal--;
    document.getElementById('speedTimer').textContent = speedTimerVal;
    if (speedTimerVal <= 10) {
      document.getElementById('speedTimer').closest('.timer-display').classList.add('urgent');
    }
    if (speedTimerVal <= 0) {
      stopSpeed();
      endGame('speed');
    }
  }, 1000);

  // Enter key support
  document.getElementById('speedInput').addEventListener('keydown', handleSpeedKey);
}

function handleSpeedKey(e) {
  if (e.key === 'Enter') submitSpeed();
}

function newSpeedQuestion() {
  const a = randInt(2, 9);
  const b = randInt(1, 9);
  speedCurrent = { a, b, ans: a * b };
  document.getElementById('speedQuestion').textContent = `${a} × ${b} = ?`;
  document.getElementById('speedInput').value = '';
  document.getElementById('speedFeedback').textContent = '';
  document.getElementById('speedInput').focus();
}

function submitSpeed() {
  const val = parseInt(document.getElementById('speedInput').value);
  if (isNaN(val)) return;

  const fb = document.getElementById('speedFeedback');
  if (val === speedCurrent.ans) {
    speedCorrect++;
    speedScore += 10;
    fb.textContent = '⭐ 정답!';
    fb.style.color = '#4caf50';
  } else {
    speedWrong++;
    fb.textContent = `❌ ${speedCurrent.ans}이었어요!`;
    fb.style.color = '#ff3d6a';
  }

  document.getElementById('speedCorrect').textContent = speedCorrect;
  document.getElementById('speedWrong').textContent   = speedWrong;
  document.getElementById('speedScore').textContent   = speedScore;

  setTimeout(newSpeedQuestion, 400);
}

function stopSpeed() {
  if (speedTimerID) {
    clearInterval(speedTimerID);
    speedTimerID = null;
  }
  document.getElementById('speedTimer').closest('.timer-display').classList.remove('urgent');

  const inp = document.getElementById('speedInput');
  if (inp) inp.removeEventListener('keydown', handleSpeedKey);
}

// ─────────────────────────────────────────────
//  END GAME / RESULT
// ─────────────────────────────────────────────
function endGame(mode) {
  const score = mode === 'quiz' ? quizScore : speedScore;
  const total = mode === 'quiz' ? quizQuestions.length * 10 : null;

  // Update high score
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('ggHighScore', highScore);
  }

  // Decide result message
  let icon, title, msg, stars;
  const pct = total ? (score / total) : null;

  if (pct === null) {
    // speed mode
    if (score >= 100) { icon='🏆'; title='대단해요!'; msg='구구단 왕이에요! 👑'; stars=5; }
    else if (score >= 70) { icon='🥇'; title='훌륭해요!'; msg='정말 빠르네요! 🚀'; stars=4; }
    else if (score >= 40) { icon='🥈'; title='잘했어요!'; msg='조금만 더 연습해요! 💪'; stars=3; }
    else { icon='🥉'; title='계속 해봐요!'; msg='연습하면 잘 할 수 있어요! 🌱'; stars=2; }
  } else {
    if (pct === 1)     { icon='🏆'; title='만점이에요!'; msg='완벽해요! 천재 같아요! 🔥'; stars=5; }
    else if (pct >= 0.8) { icon='🥇'; title='거의 다 맞았어요!'; msg='정말 잘했어요! ⭐'; stars=4; }
    else if (pct >= 0.5) { icon='🥈'; title='잘 했어요!'; msg='조금만 더 연습해요! 💪'; stars=3; }
    else               { icon='🌱'; title='계속 도전해요!'; msg='구구단을 더 외워봐요! 📖'; stars=2; }
  }

  document.getElementById('resultIcon').textContent  = icon;
  document.getElementById('resultTitle').textContent  = title;
  document.getElementById('resultScore').textContent  = score + '점';
  document.getElementById('resultMsg').textContent    = msg;
  document.getElementById('resultStars').textContent  = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);

  showScreen('screenResult');
  launchConfetti(stars);
}

function retryGame() {
  if (currentMode === 'quiz') goQuiz();
  else goSpeed();
}

// ─────────────────────────────────────────────
//  CONFETTI
// ─────────────────────────────────────────────
function launchConfetti(stars) {
  if (confettiAnim) cancelAnimationFrame(confettiAnim);
  const canvas = document.getElementById('confettiCanvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const count  = stars * 40;
  const pieces = [];
  const COLORS = ['#ff3d6a','#ff9800','#ffeb3b','#4caf50','#2196f3','#9c27b0','#00bcd4','#e91e63'];

  for (let i = 0; i < count; i++) {
    pieces.push({
      x:   Math.random() * canvas.width,
      y:   Math.random() * canvas.height - canvas.height,
      w:   randInt(8, 18),
      h:   randInt(5, 12),
      color: COLORS[randInt(0, COLORS.length - 1)],
      speed: 2 + Math.random() * 4,
      drift: (Math.random() - 0.5) * 2,
      rot:  Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 6,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    pieces.forEach(p => {
      p.y    += p.speed;
      p.x    += p.drift;
      p.rot  += p.rotSpeed;
      if (p.y < canvas.height + 20) alive++;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (alive > 0) confettiAnim = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  confettiAnim = requestAnimationFrame(draw);
}

// ─────────────────────────────────────────────
//  Utilities
// ─────────────────────────────────────────────
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─────────────────────────────────────────────
//  Init
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initEmojiBg();
  document.getElementById('homeHighScore').textContent = highScore;
});
