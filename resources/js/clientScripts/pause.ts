import { controls } from './controls';
import type { Game } from '../advclient';
import viewport from './viewport';

let engine: typeof Game;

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
      (controls.playerUp ||
        controls.playerRight ||
        controls.playerDown ||
        controls.playerLeft) &&
      engine.properties.device == 'pc' &&
      engine.properties.gameState === 'playing'
    ) {
      return false;
    } else if (
      document.getElementById('control_button').style.top !== '25%' &&
      document.getElementById('control_button').style.display != 'none' &&
      engine.properties.device == 'mobile' &&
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
        'Press P to continue',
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
