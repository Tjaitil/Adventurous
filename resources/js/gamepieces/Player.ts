import type { Delta, Drawable } from '../types/gamepieces/Drawable';
import { canvasTextHeader } from '../clientScripts/canvasText';
import { Game } from '../advclient';
import {
  input,
  type Control,
  type GameInput,
} from '@/clientScripts/advclientControls';
import viewport from '../clientScripts/viewport';
import { GamePieces } from '../clientScripts/gamePieces';
import { AssetPaths } from '../clientScripts/ImagePath';
import {
  MovingGameObject,
  type DirectionBlockedCheck,
} from './MovingGameObject';
import { addModuleTester } from '@/devtools/ModuleTester';
import { Sprite } from '@/engine/Sprite';
import { gameEventBus } from '@/gameEventsBus';

export class Player extends MovingGameObject implements Drawable {
  id = 0;
  ANIM_WALK_DURATION = 0.167; // ~6 frames/sec  — standard walk/idle cycle
  ANIM_ATTACK_DURATION = 0.033; // ~30 frames/sec — snappy attack steps
  ANIM_HURT_DURATION = 0.15; // 150ms — how long the damage sprite stays up
  width = 36;
  height = 36;
  speedX = 0;
  speedY = 0;
  speed = 1.5;
  /** The x-coordinate of the player's spawn position on the current map. */
  x = 0;
  /* The y-coordinate of the player's spawn position on the current map. */
  y = 0;
  travel = false;
  attack = false;
  xMovement = 0;
  yMovement = 0;
  drawX: 0;
  drawY: 0;
  src: '';
  sprite: Sprite;
  headSprite: Sprite;
  bodySprite: Sprite;
  legsSprite: Sprite;
  spriteAttack: Sprite;
  type: 'player';
  visible: true;
  // xTracker and yTracker used for tracking x and y l
  xTracker = 0;
  yTracker = 0;
  up: DirectionBlockedCheck;
  left: DirectionBlockedCheck;
  down: DirectionBlockedCheck;
  right: DirectionBlockedCheck;
  playerSize = 38;
  diameterUp = this.y + 0;
  diameterRight = this.x + this.width - 5;
  diameterDown = this.y + 28;
  diameterLeft = this.x + 5;
  // xpos and ypos is the position of the player in the world
  xpos: number;
  ypos: number;
  oldXbase = 0;
  oldYbase = 0;
  animationEnd = true;
  attackedBy = -1;
  hunted = false;
  loopIndex = 0;
  animTimer = 0;
  counter = 0;
  direction = 'none';
  loopArray = [0, 1, 0, 2];
  indexX = 32;
  indexY = 0;
  index = 0;
  attackLoop = 0;
  lastAttack = 0;
  attackSpeed = 10;
  combat = false;
  attackDamage = 10;
  cooldown = 0;
  combatActions = {
    attack: false,
    block: false,
  };
  combatActionsAnimationStarted = {
    attack: false,
    block: false,
  };
  isInCombatAction = false;
  cooldowns = {
    block: 0,
  };
  movementSpeed = 60;
  currentAnimation: string = 'idle';
  health = 100;
  regenerateCoundown = false;
  newDirection: string;
  // imageFix to adjust character sprite not being in 32 x 32 format
  imageFix = 0;
  noCollision = true;
  ranged = false;
  // Seconds since the last hit (-1 = not hurt). draw() shows the hurt sprite while it runs, then clears it after ANIM_HURT_DURATION.
  hurtTimer = -1;

  constructor() {
    super();
    this.sprite = new Sprite(
      96,
      128,
      AssetPaths.getImagePath('character1.png'),
    );
    this.spriteAttack = new Sprite(
      114,
      32,
      AssetPaths.getImagePath('character attack2.png'),
    );
    this.headSprite = new Sprite(
      32,
      224,
      AssetPaths.getImagePath('character head.png'),
    );
    this.bodySprite = new Sprite(
      32,
      224,
      AssetPaths.getImagePath('character body.png'),
    );
    this.legsSprite = new Sprite(
      32,
      224,
      AssetPaths.getImagePath('character legs.png'),
    );
  }

  get sprites(): Sprite[] {
    return [
      this.sprite,
      this.spriteAttack,
      this.headSprite,
      this.bodySprite,
      this.legsSprite,
    ];
  }

  setup() {
    // this.setHuntedStatus(false);
    this.draw(0);
    this.diameterUp = this.y;
    this.diameterRight = this.x + this.width - 5;
    this.diameterDown = this.y + 28;
    this.diameterLeft = this.x + 5;
  }

  load(xbase, ybase, nearestDaqloon) {
    this.xMovement = 0;
    this.yMovement = 0;
    this.attackedBy = nearestDaqloon;
    this.x = this.xpos = xbase;
    this.y = this.ypos = ybase;
    this.diameterUp = this.y + 20;
    this.diameterRight = this.x + this.width;
    this.diameterDown = this.y + this.height;
    this.diameterLeft = this.x;
    this.setup();
    gameEventBus.emit('PLAYER_HEALTH_UPDATE', { health: this.health });
  }

  setIsInCombatAction(status) {
    this.isInCombatAction = status;
  }

  checkPosition() {
    if (
      this.ypos > 3170 ||
      (this.ypos < 3100 && this.ypos < 10) ||
      this.xpos > 3170 ||
      (this.xpos < 3170 && this.xpos < 10)
    ) {
      return true;
    } else {
      return false;
    }
  }

  takeDamage(damage) {
    if (isNaN(damage) || damage === 0) return false;
    // Start the hurt-flash window; draw() renders it (a paint here would be wiped by this frame's drawBackground()).
    this.hurtTimer = 0;
    this.health -= damage;
    if (this.health < 0) this.health = 0;

    // Player died
    if (this.health <= 0) {
      canvasTextHeader.setDraw('You died!', 2);

      this.health = 100;
      this.events.emit('death');
    }
    gameEventBus.emit('PLAYER_HEALTH_UPDATE', {
      health: this.health,
    });
  }

  drawHead() {
    viewport.drawPlayer({
      img: this.headSprite,
      spriteX: this.indexX * this.loopIndex,
      spriteY: 0,
      sWidth: 32,
      sHeight: 32,
      width: this.playerSize,
      height: this.playerSize,
    });
  }

  drawBody() {
    viewport.drawPlayer({
      img: this.bodySprite,
      spriteX: this.indexX * this.loopIndex,
      spriteY: 0,
      sWidth: 32,
      sHeight: 32,
      width: this.playerSize,
      height: this.playerSize,
    });
  }

  drawLegs() {
    viewport.drawPlayer({
      img: this.legsSprite,
      spriteX: this.indexX * this.loopIndex,
      spriteY: 0,
      sWidth: 32,
      sHeight: 32,
      width: this.playerSize,
      height: this.playerSize,
    });
  }

  draw(delta: Delta) {
    // this.drawLegs();
    // this.drawBody();
    // this.drawHead();

    // Advanced here, not in newPos(): draw() runs every tick, newPos() does not.
    if (this.hurtTimer !== -1) {
      this.hurtTimer += delta;
      if (this.hurtTimer >= this.ANIM_HURT_DURATION) {
        this.hurtTimer = -1;
      }
    }

    let drawImage = this.sprite;
    let spriteX;
    let spriteY;

    // Determine which image and calculate spriteX and spriteY there after
    if (this.hurtTimer !== -1) {
      drawImage = this.spriteAttack;
      // +10 is the same horizontal inset (imageFix) the down-facing attack
      // frames use — row 1 here is the down-facing art. Without it the sprite
      // is grabbed ~10px off-centre and the player appears to jump sideways.
      spriteX = 41 * 2 + 10;
      spriteY = 38 * 1;
    } else if (this.combat) {
      drawImage = this.spriteAttack;
      spriteX = 41 * this.loopIndex + this.imageFix;
      spriteY = 38 * this.indexY;
    } else {
      drawImage = this.sprite;
      spriteX = this.indexX * this.loopIndex;
      spriteY = this.indexY;
    }

    viewport.drawPlayer({
      img: drawImage,
      spriteX,
      spriteY,
      sWidth: 32,
      sHeight: 32,
      width: this.playerSize,
      height: this.playerSize,
    });
  }

  drawCooldown() {
    this.cooldown -= 3;
    viewport.drawAttackCoolDown(this.cooldown);
  }

  drawBlock() {
    this.cooldowns.block -= 3;
    viewport.drawBlockCoolDown(this.cooldowns.block);
  }

  setHuntedStatus(status: boolean) {
    this.hunted = status;
    gameEventBus.emit('PLAYER_HUNTED_UPDATE', {
      isHunted: this.hunted,
    });
  }

  regenerateHealth() {
    if (this.health <= 0) return;
    const newHealth = this.health + 10;
    if (newHealth > 100) {
      this.health = 100;
    } else {
      this.health = newHealth;
    }
    gameEventBus.emit('PLAYER_HEALTH_UPDATE', {
      health: this.health,
    });

    this.regenerateCoundown = false;
  }
  /** Applies the controls used since the last frame */
  handleInput(controls: GameInput, inBuilding: boolean) {
    const isUsed = (control: Control) =>
      controls.isPressed(control) || controls.isHeld(control);

    if (controls.isPressed('PLAYER_TOGGLE_ATTACK_MODE')) {
      this.combat = !this.combat;
    }
    if (isUsed('PLAYER_ATTACK') && this.cooldown <= 0 && this.combat) {
      this.combatActions.attack = true;
      this.attack = true;
    }
    if (isUsed('PLAYER_BLOCK') && this.cooldowns.block <= 0) {
      this.combatActions.block = true;
    }

    // Clear any stale velocity so the player doesn't drift while blocked
    this.speedX = 0;
    this.speedY = 0;
    if (inBuilding) return;

    if (controls.isHeld('PLAYER_MOVE_LEFT')) {
      this.speedX = -this.speed;
    } else if (controls.isHeld('PLAYER_MOVE_RIGHT')) {
      this.speedX = this.speed;
    }
    if (controls.isHeld('PLAYER_MOVE_UP')) {
      this.speedY = -this.speed;
    } else if (controls.isHeld('PLAYER_MOVE_DOWN')) {
      this.speedY = this.speed;
    }
  }

  newPos(delta: Delta, newPos = true) {
    if (this.health < 100 && !this.regenerateCoundown) {
      this.regenerateCoundown = true;
      setTimeout(() => {
        this.regenerateHealth();
      }, 7000);
    }
    this.up = '';
    this.left = '';
    this.down = '';
    this.right = '';
    //drawing starts at x (diameterLeft) and y (diameterUp) line
    if (newPos) {
      this.xpos = this.x + this.xMovement;
      this.ypos = this.y + this.yMovement;
      this.diameterUp = this.ypos + 20;
      this.diameterRight = this.xpos + this.width - 4;
      this.diameterDown = this.ypos + this.height;
      this.diameterLeft = this.xpos + 4;
    }
    this.animTimer += delta;
    if (this.combat) {
      let newDirection = 'none';
      if (input.isHeld('PLAYER_MOVE_DOWN')) {
        newDirection = 'down';
        this.direction = 'down';
        this.indexY = 0;
        this.imageFix = 10;
      } else if (input.isHeld('PLAYER_MOVE_UP')) {
        newDirection = 'up';
        this.direction = 'up';
        this.indexY = 2;
        this.imageFix = 5;
      }
      // If direction direction is left or right then draw sprite heading down
      if (
        (newDirection === 'undefined' || newDirection == 'none') &&
        (input.isHeld('PLAYER_MOVE_RIGHT') || input.isHeld('PLAYER_MOVE_LEFT'))
      ) {
        if (this.direction === 'up') {
          this.indexY = 2;
          this.imageFix = 5;
        } else {
          this.indexY = 0;
          this.imageFix = 10;
        }
      }
      if (
        this.attack &&
        this.animTimer >= this.ANIM_ATTACK_DURATION &&
        this.cooldown <= 0
      ) {
        this.animTimer = 0;
        this.indexY += 1;
        if (this.attackLoop === 0) {
          this.loopIndex = 0;
          let direction;
          for (let i = 0; i < GamePieces.daqloon.length; i++) {
            if (
              (this.direction === 'up' &&
                GamePieces.daqloon[i].y < this.ypos &&
                Math.abs(GamePieces.daqloon[i].x - this.xpos) < 30 &&
                Math.abs(GamePieces.daqloon[i].y - this.ypos) < 30) ||
              (this.direction === 'down' &&
                Math.abs(GamePieces.daqloon[i].x - this.xpos) < 64 &&
                Math.abs(GamePieces.daqloon[i].y - this.ypos + 32) < 60)
            ) {
              if (this.direction === 'down') {
                direction = 'down';
              } else {
                direction = 'up';
              }
              GamePieces.daqloon[i].hit(direction);
            }
          }
          this.attackLoop++;
        } else {
          // Second and final attack frame. draw() now runs after newPos()
          // (from GamePieces.drawWorld()), so loopIndex must already hold the
          // frame index to render this tick, not the next one.
          this.loopIndex = 1;
          this.attack = false;
          this.cooldown = 100;
          this.attackLoop = 0;
        }
      } else if (this.animTimer >= this.ANIM_WALK_DURATION && !this.attack) {
        this.animTimer = 0;
        this.loopIndex++;
        if (this.loopIndex > 3) {
          this.loopIndex = 0;
        }
      }
    } else {
      let newdirection = 'none';
      if (
        input.isHeld('PLAYER_MOVE_LEFT') &&
        input.isHeld('PLAYER_MOVE_DOWN')
      ) {
        newdirection = 'left, down';
      }
      if (
        input.isHeld('PLAYER_MOVE_RIGHT') &&
        !input.isHeld('PLAYER_MOVE_UP') &&
        !input.isHeld('PLAYER_MOVE_DOWN')
      ) {
        newdirection = 'right';
        this.indexY = 32;
      }
      if (
        input.isHeld('PLAYER_MOVE_LEFT') &&
        !input.isHeld('PLAYER_MOVE_UP') &&
        !input.isHeld('PLAYER_MOVE_DOWN')
      ) {
        newdirection = 'left';
        this.indexY = 64;
      }
      if (input.isHeld('PLAYER_MOVE_DOWN')) {
        newdirection = 'right, down';
        this.indexY = 0;
      }
      if (input.isHeld('PLAYER_MOVE_UP')) {
        newdirection = 'right, up';
        this.indexY = 96;
      }
      if (
        input.isHeld('PLAYER_MOVE_RIGHT') &&
        !input.isHeld('PLAYER_MOVE_UP') &&
        !input.isHeld('PLAYER_MOVE_DOWN')
      ) {
        newdirection = 'right';
        this.indexY = 32;
      }
      if (
        !input.isHeld('PLAYER_MOVE_UP') &&
        !input.isHeld('PLAYER_MOVE_LEFT') &&
        !input.isHeld('PLAYER_MOVE_RIGHT') &&
        !input.isHeld('PLAYER_MOVE_DOWN')
      ) {
        newdirection = 'none';
      }
      if (
        newdirection != 'none' &&
        (this.oldYbase != this.ypos || this.oldXbase != this.xpos)
      ) {
        if (
          newdirection != 'none' &&
          this.animTimer >= this.ANIM_WALK_DURATION
        ) {
          this.animTimer = 0;
          this.loopIndex++;
        } else if (newdirection != this.direction) {
          this.loopIndex = 1;
          this.direction = newdirection;
          this.loopIndex++;
        }
        if (this.loopIndex == 5 && newdirection != 'none') {
          this.loopIndex = 1;
        }
        this.counter++;
        this.animationEnd = false;
      } else {
        this.loopIndex = 0;
        this.animationEnd = true;
      }
    }
    if (this.cooldown > 0) {
      this.drawCooldown();
    }
    this.oldYbase = this.ypos;
    this.oldXbase = this.xpos;
  }

  determineDirection() {
    this.newDirection = 'none';
    if (input.isHeld('PLAYER_MOVE_LEFT') && input.isHeld('PLAYER_MOVE_DOWN')) {
      this.newDirection = 'left, down';
    }
    if (
      input.isHeld('PLAYER_MOVE_RIGHT') &&
      !input.isHeld('PLAYER_MOVE_UP') &&
      !input.isHeld('PLAYER_MOVE_DOWN')
    ) {
      this.newDirection = 'right';
      this.indexY = 32;
    }
    if (
      input.isHeld('PLAYER_MOVE_LEFT') &&
      !input.isHeld('PLAYER_MOVE_UP') &&
      !input.isHeld('PLAYER_MOVE_DOWN')
    ) {
      this.newDirection = 'left';
      this.indexY = 64;
    }
    if (input.isHeld('PLAYER_MOVE_DOWN')) {
      this.newDirection = 'right, down';
      this.indexY = 0;
    }
    if (input.isHeld('PLAYER_MOVE_UP')) {
      this.newDirection = 'right, up';
      this.indexY = 96;
    }
    if (
      input.isHeld('PLAYER_MOVE_RIGHT') &&
      !input.isHeld('PLAYER_MOVE_UP') &&
      !input.isHeld('PLAYER_MOVE_DOWN')
    ) {
      this.newDirection = 'right';
      this.indexY = 32;
    }
    if (
      !input.isHeld('PLAYER_MOVE_UP') &&
      !input.isHeld('PLAYER_MOVE_LEFT') &&
      !input.isHeld('PLAYER_MOVE_RIGHT') &&
      !input.isHeld('PLAYER_MOVE_DOWN')
    ) {
      this.newDirection = 'none';
    }
  }
}
addModuleTester(Player, 'Player');
