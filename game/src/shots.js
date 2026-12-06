// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh game with the URL's seed, so the frame is what a short game
// really looks like and the same seed always gives the same frame. The play scene's
// pilot always types the right vowel for the selected blank; the end scene's pilot
// does the same for all ten rounds, so the end screen shows a finished game.
import { TOTAL_ROUNDS } from './game.js';

/** The next vowel the word needs: the selected blank's letter, or the first empty blank's. */
function nextVowel(state) {
  if (!state.word) return null;
  const chosen = state.word.slots[state.selectedSlot];
  if (chosen && chosen.vowel && !chosen.filled) return chosen.letter;
  const first = state.word.slots.find((slot) => slot.vowel && !slot.filled);
  return first ? first.letter : null;
}

/** Fill every blank of the current word with its right vowel, ticking the clock as it goes. */
function crackCurrentWord(game, secondsPerGuess) {
  for (let guard = 0; guard < 20; guard += 1) {
    const vowel = nextVowel(game.state);
    if (vowel === null) return;
    const before = game.state.word.text;
    game.guessVowel(vowel);
    game.tick(secondsPerGuess);
    if (game.state.word === null || game.state.word.text !== before) return;
    if (game.state.screen !== 'play') return;
  }
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and
 * return the screen the renderer should show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    return 'start';
  }
  game.start();
  if (name === 'play') {
    // Crack round one, let 18 seconds pass, then fill most of round two so the frame
    // shows a score, a streak, filled green letters, one blank left and live feedback.
    crackCurrentWord(game, 0.4);
    game.tick(18);
    const word = game.state.word;
    if (word) {
      const blanks = word.slots.filter((slot) => slot.vowel && !slot.filled).length;
      for (let index = 0; index < Math.max(0, blanks - 1); index += 1) {
        const vowel = nextVowel(game.state);
        if (vowel === null) break;
        game.guessVowel(vowel);
        game.tick(0.4);
      }
    }
    return 'play';
  }
  // End: crack every round, so the end screen shows the final score and best word.
  for (let round = 1; round <= TOTAL_ROUNDS; round += 1) {
    if (game.state.screen !== 'play') break;
    crackCurrentWord(game, 0.4);
  }
  return 'end';
}
