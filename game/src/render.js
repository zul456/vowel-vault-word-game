// Vowel Vault's display and input, and nothing else: it builds the DOM once, paints
// the game's state onto it, and turns clicks and key presses into game calls. The
// vault (brass dial, steel door, tumbler locks) sits on the left; the word boxes,
// vowel keys and feedback sit on the right. Screens: how-to-play, play, end.
import { MAX_TUMBLERS, SCREEN_END, SCREEN_PLAY, SCREEN_START, TOTAL_ROUNDS, TOTAL_TIME_SECONDS } from './game.js';
import { VOWELS } from './words.js';

export const BEST_KEY = 'vowel-vault.best';

/** Read the best score this browser has kept, or 0 when there is none. */
export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** Keep the best score in this browser only. */
export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const left = Math.ceil(seconds);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

export function createRenderer(root, game) {
  const state = game.state;
  let best = readBest();
  let lastFeedback = null;

  const app = el('div', 'vault-app');
  root.appendChild(app);

  // ---- HUD: score, streak multiplier, timer, tumblers ----
  const hud = el('header', 'hud');
  const scoreBox = el('div', 'hud-box');
  scoreBox.append(el('span', 'hud-label', 'SCORE'), el('span', 'hud-value score-value', '0'));
  const streakBox = el('div', 'hud-box');
  streakBox.append(el('span', 'hud-label', 'STREAK'), el('span', 'hud-value streak-value', '×1'));
  const timerBox = el('div', 'hud-box timer-box');
  timerBox.append(el('span', 'hud-label', 'TIME'), el('span', 'hud-value timer-value', '1:30'));
  const timerBar = el('div', 'timer-bar');
  const timerFill = el('div', 'timer-fill');
  timerBar.appendChild(timerFill);
  timerBox.appendChild(timerBar);
  const tumblerBox = el('div', 'hud-box');
  tumblerBox.append(el('span', 'hud-label', 'TUMBLERS'));
  const tumblers = el('div', 'tumblers');
  for (let index = 0; index < MAX_TUMBLERS; index += 1) tumblers.appendChild(el('span', 'tumbler intact'));
  tumblerBox.appendChild(tumblers);
  hud.append(scoreBox, streakBox, timerBox, tumblerBox);
  app.appendChild(hud);

  // ---- Main area: vault on the left, word play on the right ----
  const main = el('main', 'main');
  app.appendChild(main);

  const vaultSide = el('section', 'vault-side');
  const dial = el('div', 'dial');
  const dialPointer = el('div', 'dial-pointer');
  dial.appendChild(dialPointer);
  const vaultDoor = el('div', 'vault-door');
  vaultDoor.append(el('div', 'door-ring'), el('div', 'door-handle'));
  const vaultLabel = el('div', 'vault-label', 'VOWEL VAULT');
  const roundLabel = el('div', 'round-label', 'ROUND 1 / 10');
  vaultSide.append(dial, vaultDoor, vaultLabel, roundLabel);
  main.appendChild(vaultSide);

  const playSide = el('section', 'play-side');
  const categoryLine = el('div', 'category-line');
  const hintLine = el('div', 'hint-line');
  const wordRow = el('div', 'word-row');
  const feedback = el('div', 'feedback info', 'Press START to crack the first vault.');
  const vowelRow = el('div', 'vowel-row');
  const vowelButtons = VOWELS.map((vowel) => {
    const button = el('button', 'vowel-key', vowel);
    button.type = 'button';
    button.setAttribute('aria-label', `Vowel ${vowel}`);
    button.addEventListener('click', () => {
      if (state.screen !== SCREEN_PLAY) return;
      game.guessVowel(vowel);
      render();
    });
    vowelRow.appendChild(button);
    return button;
  });
  const controlsLine = el('div', 'controls-line', 'Click a blank to pick it · Type A E I O U or click a key · ← → move · Enter starts');
  playSide.append(categoryLine, hintLine, wordRow, feedback, vowelRow, controlsLine);
  main.appendChild(playSide);

  // ---- How-to-play panel (start screen) ----
  const startPanel = el('div', 'panel start-panel');
  startPanel.innerHTML =
    '<h1>VOWEL VAULT</h1>' +
    '<p class="tagline">Crack the safe — one missing vowel at a time.</p>' +
    '<ul class="rules">' +
    '<li>Each round shows a word with <b>all its vowels stolen</b>: C_M P_T_R = COMPUTER.</li>' +
    '<li>Type the missing vowels <b>A E I O U</b> or click the keys below to fill the blanks.</li>' +
    '<li>Finish the word to crack the vault: <b>length × 100 × streak multiplier</b>.</li>' +
    '<li>A wrong vowel <b>breaks a tumbler</b> and shuffles in a fresh word. Lose all 3 and the vault seals.</li>' +
    '<li><b>10 rounds in 90 seconds.</b> Round 10 is the <b>Grand Vault</b> — a long word worth double.</li>' +
    '<li>Streaks pay: every 2 vaults cracked in a row raises your multiplier, up to ×5.</li>' +
    '</ul>' +
    '<p class="panel-best"></p>' +
    '<button type="button" class="big-button start-button">START CRACKING</button>' +
    '<p class="panel-hint">Enter or Space also starts · Keyboard and mouse</p>';
  app.appendChild(startPanel);

  // ---- End panel (game over) ----
  const endPanel = el('div', 'panel end-panel');
  endPanel.innerHTML =
    '<h1 class="end-title">VAULT SEALED</h1>' +
    '<p class="end-reason"></p>' +
    '<div class="end-score"><span class="hud-label">FINAL SCORE</span><span class="end-score-value">0</span></div>' +
    '<p class="end-best-word"></p>' +
    '<p class="end-stats"></p>' +
    '<p class="end-best"></p>' +
    '<button type="button" class="big-button again-button">PLAY AGAIN</button>' +
    '<p class="panel-hint">Enter or Space plays again</p>';
  app.appendChild(endPanel);

  const status = document.getElementById('status');

  function announce(message) {
    if (status) status.textContent = message;
  }

  /** Paint the letter boxes: consonants shown, vowels blank until filled, selected outlined. */
  function renderWord() {
    wordRow.textContent = '';
    if (!state.word) return;
    state.word.slots.forEach((slot, index) => {
      const box = el('span', 'letter-box');
      if (!slot.vowel) {
        box.classList.add('given');
        box.textContent = slot.letter;
      } else if (slot.filled) {
        box.classList.add('filled');
        box.textContent = slot.letter;
      } else {
        box.classList.add('blank');
        box.textContent = '·';
        if (index === state.selectedSlot) box.classList.add('selected');
        box.addEventListener('click', () => {
          game.selectSlot(index);
          render();
        });
      }
      wordRow.appendChild(box);
    });
  }

  /** The vault door swings open briefly and the dial turns whenever a word is cracked. */
  function renderVault() {
    const cracked = state.completed.length;
    dial.style.transform = `rotate(${cracked * 36}deg)`;
    vaultDoor.classList.toggle('open', state.feedback !== null && state.feedback.kind === 'open');
    roundLabel.textContent =
      state.word && state.word.grand
        ? `ROUND ${state.round} / ${TOTAL_ROUNDS} — GRAND VAULT`
        : `ROUND ${state.round} / ${TOTAL_ROUNDS}`;
  }

  /** Paint every number, bar and banner from the state; cheap enough to run each frame. */
  function render() {
    app.querySelector('.score-value').textContent = String(state.score);
    app.querySelector('.streak-value').textContent = `×${state.multiplier}`;
    app.querySelector('.timer-value').textContent = formatTime(state.timeLeft);
    timerFill.style.width = `${(state.timeLeft / TOTAL_TIME_SECONDS) * 100}%`;
    timerFill.classList.toggle('low', state.timeLeft <= 15);
    tumblers.querySelectorAll('.tumbler').forEach((node, index) => {
      node.classList.toggle('intact', index < state.tumblers);
      node.classList.toggle('broken', index >= state.tumblers);
    });

    if (state.word) {
      categoryLine.textContent = state.word.grand ? `★ ${state.word.category} ★` : state.word.category;
      hintLine.textContent = state.word.hint;
    } else {
      categoryLine.textContent = '';
      hintLine.textContent = '';
    }
    renderWord();
    renderVault();

    if (state.feedback !== lastFeedback) {
      lastFeedback = state.feedback;
      if (state.feedback) {
        feedback.className = `feedback ${state.feedback.kind}`;
        feedback.textContent = state.feedback.text;
        if (state.feedback.kind === 'wrong') {
          wordRow.classList.remove('shake');
          void wordRow.offsetWidth;
          wordRow.classList.add('shake');
        }
        if (state.feedback.kind === 'open') announce(state.feedback.text);
      }
    }
    vowelButtons.forEach((button) => {
      button.disabled = state.screen !== SCREEN_PLAY;
    });

    startPanel.classList.toggle('hidden', state.screen !== SCREEN_START);
    endPanel.classList.toggle('hidden', state.screen !== SCREEN_END);
    if (state.screen === SCREEN_START) {
      startPanel.querySelector('.panel-best').textContent =
        best > 0 ? `Best score on this machine: ${best}` : 'No vault cracked yet — be the first.';
    }
    if (state.screen === SCREEN_END) {
      if (state.score > best) {
        best = state.score;
        saveBest(best);
      }
      const reason =
        state.endReason === 'done'
          ? 'Every vault cracked — the Grand Vault is yours!'
          : state.endReason === 'tumblers'
            ? 'All three tumblers broke. The vault seals shut.'
            : 'Time ran out. The vault seals shut.';
      endPanel.querySelector('.end-reason').textContent = reason;
      endPanel.querySelector('.end-score-value').textContent = String(state.score);
      endPanel.querySelector('.end-best-word').textContent = state.bestWord
        ? `Best word: ${state.bestWord.word} (+${state.bestWord.points})`
        : 'No word cracked this time.';
      endPanel.querySelector('.end-stats').textContent =
        `Vaults cracked: ${state.completed.length} / ${TOTAL_ROUNDS} · Best streak: ${state.streak}`;
      endPanel.querySelector('.end-best').textContent = `Best score on this machine: ${best}`;
      announce(`Game over. Score ${state.score}.`);
    }
  }

  function startGame() {
    game.start();
    lastFeedback = null;
    render();
    announce('Playing. Ten rounds, ninety seconds, three tumblers.');
  }

  startPanel.querySelector('.start-button').addEventListener('click', startGame);
  endPanel.querySelector('.again-button').addEventListener('click', startGame);

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toUpperCase();
    if (key === 'ENTER' || key === ' ') {
      if (state.screen === SCREEN_START || state.screen === SCREEN_END) {
        event.preventDefault();
        startGame();
      }
      return;
    }
    if (state.screen !== SCREEN_PLAY || !state.word) return;
    if (VOWELS.includes(key)) {
      game.guessVowel(key);
      render();
    } else if (key === 'ARROWLEFT' || key === 'ARROWRIGHT') {
      const blanks = state.word.slots
        .map((slot, index) => ({ slot, index }))
        .filter(({ slot }) => slot.vowel && !slot.filled)
        .map(({ index }) => index);
      if (blanks.length === 0) return;
      const at = blanks.indexOf(state.selectedSlot);
      const next = key === 'ARROWLEFT'
        ? blanks[(at - 1 + blanks.length) % blanks.length]
        : blanks[(at + 1) % blanks.length];
      game.selectSlot(next);
      render();
    }
  });

  return { render, startGame };
}
