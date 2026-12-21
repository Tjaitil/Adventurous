import { input } from './advclientControls';
import { keyBindings } from './advclientKeyBindings';
import type { Game } from '../advclient';
import viewport from './viewport';

let engine: typeof Game;

const pauseKeyName = () => {
  const key = keyBindings.keyOf('PLAYER_PAUSE') ?? '';
  return key === ' ' ? 'SPACE' : key.toUpperCase();
};

export const pauseManager = {
  setup(gameEngine: typeof Game) {
    engine = gameEngine;
  },
  togglePause() {
    if (engine.properties.gameState === 'playing') {
      this.pauseGame();
    } else {
      this.resumeGame();
    }
  },
  pauseGame() {
    if (
      document.getElementById('conversation-container').style.visibility ==
        'visible' ||
      engine.properties.inBuilding
    ) {
      return false;
    }
    if (
      (input.isHeld('PLAYER_MOVE_UP') ||
        input.isHeld('PLAYER_MOVE_RIGHT') ||
        input.isHeld('PLAYER_MOVE_DOWN') ||
        input.isHeld('PLAYER_MOVE_LEFT')) &&
      engine.properties.gameState === 'playing'
    ) {
      return false;
    }
    if (engine.properties.gameState !== 'loading') {
      viewport.drawText(
        '72px Bold Serif',
        '#EB7A09',
        'Game Paused',
        viewport.width / 2,
        viewport.height / 2,
        true,
      );
      viewport.drawText(
        '72px Bold Serif',
        '#EB7A09',
        `Press ${pauseKeyName()} to continue`,
        viewport.width / 2,
        viewport.height / 2 + 95,
        true,
      );
    }
    engine.stop();
    engine.setGameState('pause');
  },
  resumeGame(first = false) {
    if (engine.properties.gameState === 'pause') {
      viewport.resetTextLayer();
    }
    engine.setGameState('playing');
    engine.start();
  },
};
