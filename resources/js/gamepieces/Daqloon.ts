import type { Delta, Drawable } from '../types/gamepieces/Drawable';
import { BaseAxios } from '../ajax';
import { Item } from './Item';
import viewport from '../clientScripts/viewport';
import { getRandomInteger } from '../utilities/getRandomInteger';
import { GamePieces } from '../clientScripts/gamePieces';
import {
  MovingGameObject,
  type DirectionBlockedCheck,
} from './MovingGameObject';
import { AssetPaths } from '../clientScripts/ImagePath';
import { Sprite } from '@/engine/Sprite';

export class Daqloon extends MovingGameObject implements Drawable {
  ANIM_IDLE_DURATION = 0.167; // ~6 frames/sec  — spawn / death / idle cycle
  ANIM_ATTACK_DURATION = 0.1; // 10 frames/sec  — attack animation
  ANIM_WANDER_DURATION = 0.5; // 2 frames/sec   — idle direction repick
  id: number;
  index = 1;
  attackDamage = 0;
  defence = 10;
  x: number;
  y: number;
  width = 54;
  height = 54;
  diameterUp: number;
  diameterLeft: number;
  diameterDown: number;
  diameterRight: number;
  drawX = 0;
  drawY = 0;
  spriteXIndex = 0;
  spriteYIndex = 2;
  sprite: Sprite;
  src = '';
  type = 'daqloon';
  visible = true;
  noCollision = true;
  oldX = 0;
  oldY = 0;
  up: DirectionBlockedCheck;
  right: DirectionBlockedCheck;
  down: DirectionBlockedCheck;
  left: DirectionBlockedCheck;
  controlsUp = false;
  controlsRight = false;
  controlsDown = false;
  controlsLeft = false;
  health: number;
  maxHealth = 100;
  movementSpeed = 60;
  currentAnimation: string = 'idle';
  speedX = 0;
  speedY = 0;
  dead = false;
  attack = false;
  cooldown = false;
  spawn = true;
  nearbyPlayer = true;
  moveX = 0;
  hitMessageTimer = -1;
  animTimer = 0;
  wanderTimer = 0;
  recentlyHit = false;
  // TODO: Fix object
  fighting_area = null;

  constructor(id: number, x: number, y: number, fighting_area: object) {
    super();
    this.id = id;
    this.x = x;
    this.y = y;

    this.diameterUp = y;
    this.diameterLeft = x;
    this.diameterDown = x + this.height;
    this.diameterRight = x + this.width;
    this.fighting_area = fighting_area;

    this.health = 10;
    this.drawX = Math.round(this.x - viewport.offsetX);
    this.drawY = Math.round(this.y - viewport.offsetY);
    this.sprite = new Sprite(
      160,
      64,
      AssetPaths.getImagePath('daqloon sprite.png'),
    );
  }

  setDiameter() {
    this.diameterUp = this.y;
    this.diameterLeft = this.x;
    this.diameterDown = this.y + this.height;
    this.diameterRight = this.x + this.width;
  }

  resetDirections() {
    this.up = '';
    this.right = '';
    this.down = '';
    this.left = '';
  }

  hit(direction: string) {
    if (this.dead) return false;
    if (direction === 'up') {
      this.y -= 10;
      this.drawY -= 10;
    } else {
      this.drawY += 10;
      this.y += 10;
    }
    this.setDiameter();
    this.calculateNewPosition();
    this.setStartAnimationPoint('damage');
    // Defer the paint to this entity's next draw() call (part of the unified
    // GamePieces.drawWorld() pass) instead of painting immediately — an
    // immediate paint here would be wiped by that frame's drawBackground().
    this.recentlyHit = true;

    const damage = getRandomInteger(0, GamePieces.player.attackDamage);
    this.health -= damage;
    this.hitMessageTimer = 0;
    // Scale by viewport.zoom (text layer isn't zoom-scaled like the world layer). Land the number beside the body, randomly to its left or right.

    const { x, y } = this.calculateHitTextCoordinates();
    viewport.drawText(
      '18px Times New Roman',
      '#FFFFFF',
      damage,
      x * viewport.zoom,
      y * viewport.zoom,
      true,
    );
    if (this.health <= 0) {
      this.spriteXIndex = 0;
      this.dead = true;
    }
  }
  /**
   * Ask the server to roll a drop and spawn it where the daqloon died.
   * The server answers with no item when nothing dropped.
   */
  async dropLoot() {
    const { x, y, drawX, drawY } = this;
    const response = await BaseAxios.post<{ data: { item?: string } }>(
      '/fighting/progress',
      {},
    );
    const src = response.data.item;
    if (src === undefined) return;

    const item = new Item({
      x,
      y,
      drawX,
      drawY,
      src,
      width: 24,
      height: 24,
      frameWidth: 32,
      frameHeight: 32,
    });
    GamePieces.items.push(item);
    void GamePieces.loadSprites([
      { sprite: item.spriteObject.image, id: item.id },
    ]);
  }
  calculateHitTextCoordinates() {
    let leftOrRightOf = getRandomInteger(0, 1) === 0 ? -1 : 1;
    let middleX = this.drawX - GamePieces.player.xMovement + this.width / 2;
    let x =
      middleX +
      leftOrRightOf * getRandomInteger(this.width / 3, this.width / 2);
    let y = this.drawY - GamePieces.player.yMovement + this.height / 3;

    return { x, y };
  }
  locater() {
    let direction = 'Located ';
    // Find locater;
    if (GamePieces.player.ypos < this.y) {
      direction += 'south';
      if (GamePieces.player.xpos - this.x > -200) {
        direction += ', east';
      } else if (GamePieces.player.xpos - this.x < 200) {
        direction += ', west';
      }
    } else {
      direction += 'north';
      if (GamePieces.player.xpos < this.x) {
        direction += ', east';
      } else if (GamePieces.player.xpos > this.x) {
        direction += ', west';
      }
    }
    if (
      this.fighting_area.diameterUp > GamePieces.player.ypos ||
      this.fighting_area.diameterDown < GamePieces.player.ypos ||
      this.fighting_area.diameterRight < GamePieces.player.xpos ||
      this.fighting_area.diameterLeft > GamePieces.player.xpos
    ) {
      direction = 'Not in daqloon area';
    }
    // TODO: This causes performance issues. Need to find a better way to do this.
    // HUD.elements.huntedLocator.innerHTML = direction;
  }

  drawHealthBar(x: number, y: number) {
    if (this.health <= 0) return false;
    const remainingHealth = 100 - this.health;
    if (this.health !== 100) {
      viewport.drawDaqloonHealthbar('#4d0000', x + 5, y - 20, 0.35 * 100, 10);
    }
    viewport.drawDaqloonHealthbar('red', x + 5, y - 20, 0.35 * this.health, 10);
  }

  public drawOnCanvas(delta: Delta) {
    viewport.drawWorldSprite(
      this.sprite,
      this.spriteXIndex * 32,
      this.spriteYIndex * 32,
      32 * viewport.scale,
      32 * viewport.scale,
      this.drawX - GamePieces.player.xMovement,
      this.drawY - GamePieces.player.yMovement,
      this.width,
      this.height,
    );
    if (GamePieces.player.attackedBy === this.id || this.recentlyHit) {
      this.locater();
      this.drawHealthBar(
        this.drawX - GamePieces.player.xMovement * viewport.scale,
        this.drawY - GamePieces.player.yMovement * viewport.scale,
      );
      this.recentlyHit = false;
    }
    if (this.hitMessageTimer !== -1) {
      this.hitMessageTimer += delta;
      if (this.hitMessageTimer > 0.167) {
        this.hitMessageTimer = -1;
        viewport.resetTextLayer();
      }
    }
    this.resetDirections();
  }

  draw(delta: Delta) {
    // TODO: This detection is way too low
    if (
      (Math.abs(this.diameterLeft - GamePieces.player.xpos) < 20 ||
        Math.abs(this.diameterRight - GamePieces.player.xpos) < 20) &&
      Math.abs(
        this.diameterUp + this.height / 2 - GamePieces.player.diameterUp,
      ) < 20 &&
      !this.attack &&
      !this.cooldown &&
      !this.spawn
    ) {
      this.attack = true;
      this.cooldown = true;
      if (GamePieces.player.combatActions.block) {
        console.log('BLOCKED');
        viewport.drawText(
          '18px Times New Roman',
          '#FFFFFF',
          'BLOCKED',
          20,
          viewport.height / 2,
        );
      } else {
        GamePieces.player.takeDamage(0);
      }
    }
    // If health is over 10 calculateMovement
    if (this.health > 0) {
      this.calculateMovement(delta);
    }
    this.animTimer += delta;
    if (this.currentAnimation === 'damage') {
      this.setStartAnimationPoint('idle');
    } else if (this.spawn && !this.dead) {
      if (this.animTimer >= this.ANIM_IDLE_DURATION) {
        this.animTimer = 0;
        if (this.spriteXIndex >= 2) {
          this.spriteYIndex = 2;
          this.spawn = false;
          this.health = 10;
          GamePieces.daqloon_fighting_area.findHuntingDaqloon();
          this.setStartAnimationPoint('idle');
        } else {
          this.spriteXIndex++;
        }
      }
    } else if (this.dead && this.animTimer >= this.ANIM_IDLE_DURATION) {
      this.animTimer = 0;
      // If spriteXIndex is 5, the death animation is complete
      this.setStartAnimationPoint('death');
      if (this.spriteXIndex == 5) {
        this.spriteXIndex = 3;
        this.dropLoot().catch((error: unknown) => {
          console.error('Failed to roll loot', error);
        });
        this.dead = false;
        this.spawn = true;
        this.setStartAnimationPoint('spawn');
      }
      this.spriteXIndex++;
    } else if (
      this.animTimer >= this.ANIM_ATTACK_DURATION &&
      this.attack &&
      !this.dead &&
      !this.spawn
    ) {
      this.animTimer = 0;
      // Set start xIndex for attack animation. The > 6 guard catches a stray
      // index (e.g. 7, left by the damage frame) so it restarts the attack
      // cleanly instead of incrementing past the sheet forever.
      if (this.spriteXIndex < 5 || this.spriteXIndex > 6) {
        this.spriteXIndex = 5;
        setTimeout(() => {
          this.cooldown = false;
        }, 3000);
      } else {
        // Quit attack animation and set cooldown
        if (this.spriteXIndex === 6) {
          this.spriteXIndex = 1;
          this.attack = false;
        } else {
          this.spriteXIndex++;
        }
      }
    } else if (
      this.animTimer >= this.ANIM_IDLE_DURATION &&
      !this.dead &&
      !this.spawn &&
      !this.attack
    ) {
      this.animTimer = 0;
      this.spriteXIndex++;
      if (this.spriteXIndex > 4) {
        this.spriteXIndex = 1;
      }
    }

    this.drawOnCanvas(delta);
  }

  private calculateNewPosition() {
    this.collisionCheck(GamePieces.spatialGrid);
    GamePieces.spatialGrid.remove(this);
    this.x += this.speedX;
    this.drawX += this.speedX;
    this.y += this.speedY;
    this.drawY += this.speedY;
    this.setDiameter();
    GamePieces.spatialGrid.insert(this);
  }

  private calculateMovement(delta: Delta) {
    const distanceX = GamePieces.player.xpos - this.x;
    const distanceY = GamePieces.player.ypos - this.y;

    // Variables to determine how much a daqloon should move if it is able to
    const move = this.movementSpeed * delta;
    if (
      Math.abs(distanceX) < 250 ||
      Math.abs(distanceY) < 250 ||
      GamePieces.player.attackedBy === this.id
    ) {
      this.nearbyPlayer = true;

      if (distanceX > 6 && this.x + 1 < this.fighting_area.diameterRight) {
        if (this.right !== 'blocked') {
          this.speedX = move;
        }
      } else if (
        distanceX < -6 &&
        this.x - 1 > this.fighting_area.diameterLeft
      ) {
        if (this.left !== 'blocked') {
          this.speedX = -move;
        }
      }
      if (distanceY > 6 && this.y + 1 < this.fighting_area.diameterDown) {
        if (this.down !== 'blocked') {
          this.speedY = move;
        }
      } else if (distanceY < -6 && this.y - 1 > this.fighting_area.diameterUp) {
        if (this.up !== 'blocked') {
          this.speedY = -move;
        }
      }

      // If player ypos is greater than y pos of the NPC set the spriteYIndex to 0
      if (this.diameterUp < GamePieces.player.diameterUp + 30) {
        this.spriteYIndex = 0;
      } else {
        this.spriteYIndex = 1;
      }
    } else {
      this.wanderTimer += delta;
      if (this.wanderTimer >= this.ANIM_WANDER_DURATION) {
        this.wanderTimer = 0;
        this.spriteYIndex = getRandomInteger(0, 1);
        this.moveX = getRandomInteger(0, 2);
      }
      switch (this.spriteYIndex) {
        case 0:
          if (this.y < this.fighting_area.diameterDown) {
            this.speedY = move;
          } else {
            this.speedY = 0;
          }
          break;
        case 1:
          if (this.y > this.fighting_area.diameterUp) {
            this.speedY = -move;
          } else {
            this.speedY = 0;
          }
          break;
      }
      switch (this.moveX) {
        case 0:
          break;
        case 1:
          if (this.x > this.fighting_area.diameterLeft) {
            this.speedX = -move;
          }
          break;
        case 2:
          if (this.x < this.fighting_area.diameterRight) {
            this.speedX = move;
          }
          break;
      }
    }

    this.calculateNewPosition();
  }

  setStartAnimationPoint(
    type: 'spawn' | 'death' | 'attack' | 'damage' | 'idle',
  ) {
    if (type === 'damage' && this.currentAnimation !== 'damage') {
      this.currentAnimation = 'damage';
      this.spriteXIndex = 7;
    } else if (type === 'spawn' && this.currentAnimation !== 'spawn') {
      this.currentAnimation = 'spawn';
      this.spriteXIndex = 0;
      this.spriteYIndex = 2;
    } else if (type === 'death' && this.currentAnimation !== 'death') {
      this.currentAnimation = 'death';
      this.spriteXIndex = 3;
      this.spriteYIndex = 2;
    } else if (type === 'attack' && this.currentAnimation !== 'attack') {
      this.currentAnimation = 'attack';
      this.spriteXIndex = 5;
      this.spriteYIndex = 2;
    } else if (type === 'idle' && this.currentAnimation !== 'idle') {
      this.currentAnimation = 'idle';
    }
  }
}
