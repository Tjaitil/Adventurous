import { tutorial } from './tutorial';
import { pauseManager } from './pause';
import { inputHandler } from './inputHandler';
import { Game } from '../advclient';
import { GameLogger } from '../utilities/GameLogger';
import { GamePieces } from './gamePieces';

export const controls = {
  playerLeft: false,
  playerUp: false,
  playerRight: false,
  playerDown: false,
  w: null,
  p: null,
  space: null,
  e() {
    function enterBuilding() {
      for (let i = 0; i < GamePieces.buildings.length; i++) {
        const object = GamePieces.buildings[i];
        if (
          GamePieces.player.ypos > object.diameterUp &&
          GamePieces.player.ypos < object.diameterDown &&
          GamePieces.player.xpos > object.diameterLeft &&
          GamePieces.player.xpos < object.diameterRight &&
          Math.abs(GamePieces.player.ypos - object.diameterDown) < 32
        ) {
          if (!Game.properties.inBuilding) {
            inputHandler.fetchBuilding(object.displayName);
          }
          break;
        }
      }
    }
    if (tutorial.onGoing) {
      GameLogger.addMessage(
        'This building can not be accessed on tutorial island',
      );
      GameLogger.logMessages();
    }
    if (!Game.properties.inBuilding) {
      enterBuilding();
    }
  },

  setup() {
    if (
      window.screen.width > 830 ||
      !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent,
      )
    ) {
      document.getElementById('control').style.display = 'none';
    }
    // Set controls
    controls.w = () => {
      inputHandler.interactCharacter();
    };
    controls.p = () => {
      pauseManager.togglePause();
    };

    // Prevent user from scrolling with arrow keys on site
    window.addEventListener(
      'keydown',
      e => {
        // space and arrow keys
        if (
          [32, 37, 38, 39, 40, 67].indexOf(e.keyCode) > -1 ||
          (e.keyCode == 32 && e.target == document.body)
        ) {
          e.preventDefault();
        }
      },
      false,
    );
    window.addEventListener(
      'keydown',
      e => {
        switch (e.keyCode) {
          case 32:
            controls.space();
            break;
          case 37:
            controls.playerLeft = true;
            break;
          case 38:
            controls.playerUp = true;
            break;
          case 39:
            controls.playerRight = true;
            break;
          case 40:
            controls.playerDown = true;
            break;
          case 65:
            // A
            if (GamePieces.player.cooldown <= 0 && GamePieces.player.combat) {
              GamePieces.player.combatActions.attack = true;
              GamePieces.player.attack = true;
            }
            break;
          case 81:
            // Q
            if (GamePieces.player.cooldowns.block <= 0) {
              GamePieces.player.combatActions.block = true;
            }
            break;
          case 67:
            // C
            GamePieces.player.combat = !GamePieces.player.combat;
            break;
          case 87:
            // W
            if (Game.properties.gameState === 'playing') {
              controls.w();
            }
            break;
          case 69:
            // E
            if (Game.properties.gameState === 'playing') {
              controls.e();
            }
            break;
          case 80:
            // P
            if (Game.properties.gameState !== 'conversation') {
              controls.p();
            }
            break;
        }
      },
      false,
    );
    window.addEventListener(
      'keyup',
      function (e) {
        switch (e.keyCode) {
          case 37:
            controls.playerLeft = false;
            break;
          case 38:
            controls.playerUp = false;
            break;
          case 39:
            controls.playerRight = false;
            break;
          case 40:
            controls.playerDown = false;
            break;
        }
      },
      false,
    );
  },
};
