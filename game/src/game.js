// Vowel Vault's rules, kept free of the DOM so the same logic drives the live game
// and the deterministic screenshot scenes: 10 rounds, 90 seconds, 3 tumblers. Each
// round shows a word with its vowels removed; the player types the missing vowels
// back. A wrong vowel costs one tumbler and shuffles in a fresh word. Finishing a
// word cracks the vault: points are word length x 100 x the streak multiplier, and
// the last round is the Grand Vault, a long word worth double.
import { GRAND_VAULT_WORDS, WORDS, isVowel } from './words.js';

export const TOTAL_ROUNDS = 10;
export const TOTAL_TIME_SECONDS = 90;
export const MAX_TUMBLERS = 3;
export const GRAND_VAULT_ROUND = 10;
export const MAX_MULTIPLIER = 5;
export const GRAND_VAULT_BONUS = 2;

export const SCREEN_START = 'start';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** Small seeded random (mulberry32): the same seed always deals the same words. */
export function createSeededRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One letter cell of the word on screen: consonants are given, vowels are blanks. */
function buildSlots(word) {
  return [...word].map((letter) => ({
    letter,
    vowel: isVowel(letter),
    filled: !isVowel(letter),
  }));
}

export function createGame(random = Math.random) {
  const state = {
    screen: SCREEN_START,
    round: 1,
    score: 0,
    streak: 0,
    multiplier: 1,
    tumblers: MAX_TUMBLERS,
    timeLeft: TOTAL_TIME_SECONDS,
    word: null,
    selectedSlot: 0,
    feedback: null,
    completed: [],
    bestWord: null,
    endReason: null,
  };
  const usedWords = new Set();

  /** A word the game has not dealt yet this session, from `list`. */
  function pickWord(list) {
    const fresh = list.filter((entry) => !usedWords.has(entry.word));
    const pool = fresh.length > 0 ? fresh : list;
    if (fresh.length === 0) usedWords.clear();
    const entry = pool[Math.floor(random() * pool.length)];
    usedWords.add(entry.word);
    return entry;
  }

  /** Deal the current round's word: a long Grand Vault word on the last round. */
  function dealWord() {
    const grand = state.round === GRAND_VAULT_ROUND;
    const entry = pickWord(grand ? GRAND_VAULT_WORDS : WORDS);
    state.word = {
      text: entry.word,
      category: entry.category,
      hint: entry.hint,
      grand,
      slots: buildSlots(entry.word),
    };
    state.selectedSlot = firstEmptySlot();
    return state.word;
  }

  /** Index of the first vowel slot still empty, or -1 when the word is done. */
  function firstEmptySlot() {
    if (!state.word) return -1;
    return state.word.slots.findIndex((slot) => slot.vowel && !slot.filled);
  }

  /** Move the selection to a vowel slot the player clicked or arrowed to. */
  function selectSlot(index) {
    if (!state.word) return;
    const slot = state.word.slots[index];
    if (slot && slot.vowel) state.selectedSlot = index;
  }

  /** Points a finished word pays: length x 100 x multiplier, doubled in the Grand Vault. */
  function wordPoints(word) {
    const base = word.text.length * 100 * state.multiplier;
    return word.grand ? base * GRAND_VAULT_BONUS : base;
  }

  /** Finish the game and remember why: time ran out, the tumblers broke, or all vaults cracked. */
  function finish(reason) {
    state.screen = SCREEN_END;
    state.endReason = reason;
    state.feedback = null;
  }

  /** The word is complete: pay out, grow the streak, then deal the next round or finish. */
  function completeWord() {
    const word = state.word;
    const points = wordPoints(word);
    state.score += points;
    state.streak += 1;
    state.multiplier = Math.min(1 + Math.floor(state.streak / 2), MAX_MULTIPLIER);
    const cracked = { word: word.text, category: word.category, points, grand: word.grand };
    state.completed.push(cracked);
    if (!state.bestWord || points > state.bestWord.points) state.bestWord = cracked;
    state.feedback = {
      kind: 'open',
      text: word.grand ? `GRAND VAULT OPEN! +${points}` : `VAULT OPEN! +${points}`,
    };
    if (state.round >= TOTAL_ROUNDS) {
      finish('done');
      return { result: 'complete', points, finished: true };
    }
    state.round += 1;
    dealWord();
    return { result: 'complete', points, finished: false };
  }

  /** A wrong vowel: lose a tumbler, lose the streak, and shuffle in a fresh word. */
  function wrongVowel(vowel) {
    state.tumblers -= 1;
    state.streak = 0;
    state.multiplier = 1;
    state.feedback = {
      kind: 'wrong',
      text: `${vowel} does not fit — a tumbler breaks!`,
    };
    if (state.tumblers <= 0) {
      finish('tumblers');
      return { result: 'wrong', finished: true };
    }
    dealWord();
    return { result: 'wrong', finished: false };
  }

  /**
   * Type one vowel into the selected blank (or the first empty one). A right vowel
   * fills the blank; the last one cracks the vault. A wrong vowel costs a tumbler.
   */
  function guessVowel(vowel) {
    if (state.screen !== SCREEN_PLAY || !state.word) return null;
    const letter = String(vowel).toUpperCase();
    let index = state.selectedSlot;
    const chosen = state.word.slots[index];
    if (!chosen || !chosen.vowel || chosen.filled) index = firstEmptySlot();
    if (index === -1) return null;
    const slot = state.word.slots[index];
    if (slot.letter !== letter) return wrongVowel(letter);
    slot.filled = true;
    const done = firstEmptySlot() === -1;
    if (done) return completeWord();
    state.feedback = { kind: 'correct', text: `${letter} fits! Keep cracking.` };
    state.selectedSlot = firstEmptySlot();
    return { result: 'correct', finished: false };
  }

  /** Count the clock down; at zero the vault seals and the game ends. */
  function tick(seconds) {
    if (state.screen !== SCREEN_PLAY) return;
    state.timeLeft = Math.max(0, state.timeLeft - seconds);
    if (state.timeLeft <= 0) finish('time');
  }

  /** Start a fresh game: score, streak, tumblers and timer reset, round one dealt. */
  function start() {
    state.screen = SCREEN_PLAY;
    state.round = 1;
    state.score = 0;
    state.streak = 0;
    state.multiplier = 1;
    state.tumblers = MAX_TUMBLERS;
    state.timeLeft = TOTAL_TIME_SECONDS;
    state.completed = [];
    state.bestWord = null;
    state.endReason = null;
    state.feedback = { kind: 'info', text: 'Crack the vault: fill in the missing vowels!' };
    usedWords.clear();
    dealWord();
  }

  return { state, start, guessVowel, selectSlot, firstEmptySlot, tick };
}
