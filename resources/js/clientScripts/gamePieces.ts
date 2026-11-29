import { inputHandler } from './inputHandler';
import type { GameObject } from '../types/gamepieces/GameObject';
import { BaseStaticGameObject } from '../gamepieces/BaseStaticGameObject';
import { Building } from '../gamepieces/Building';
import type { ICharacter } from '../gamepieces/Character';
import { Character } from '../gamepieces/Character';
import type { IDaqloonFightingArea } from '../gamepieces/DaqloonFightingArea';
import { DaqloonFightingArea } from '../gamepieces/DaqloonFightingArea';
import type { Daqloon } from '../gamepieces/Daqloon';
import { Player } from '../gamepieces/Player';
import viewport from './viewport';
import { SpatialGrid } from '@/engine/SpatialGrid';
import type { Item } from '../gamepieces/Item';
import type { StaticGameObject } from '../types/gamepieces/StaticGameObject';
import type { WorldMapData } from '../types/Advclient';
import { HUD } from './HUD';
import { addModuleTester } from '@/devtools/ModuleTester';
import type { Delta, Drawable } from '../types/gamepieces/Drawable';
import { SpriteLoadError } from '@/engine/Sprite';
import type { Sprite } from '@/engine/Sprite';
import { EventEmitter } from '@/engine/EventEmitter';
import type { GamePiecesEvents } from '@/types/gamepieces/GamePiecesEvents';

export type gameObjectTypes = Character | Building | BaseStaticGameObject;
export type gridObjectTypes = gameObjectTypes | Daqloon;

let draw = false;

// TODO: Create class
export const GamePieces = {
  nonDrawingTypes: ['figure', 'nc_object', 'start_point', 'daqloon'],
  assets: [],
  events: new EventEmitter<GamePiecesEvents>(),
  items: [] as Item[],
  objects: [] as gameObjectTypes[],
  daqloon: [] as Daqloon[],
  buildings: [] as Building[],
  characters: [] as Character[],
  daqloon_fighting_area: undefined as undefined | DaqloonFightingArea,
  spatialGrid: new SpatialGrid<gridObjectTypes>(),
  player: new Player(),
  reset() {
    this.objects = [];
    this.daqloon = [];
    this.characters = [];
    this.spatialGrid.reset();
    this.daqloon_fighting_area = undefined;
  },
  loadAssets(xbase, ybase, mapData: WorldMapData) {
    console.log(mapData);
    this.player.load(xbase, ybase, null);
    this.loadDaqloonFightingArea(mapData.daqloon_fighting_areas);
    this.loadStaticPieces(mapData.objects);
    void this.loadSprites([
      ...this.player.sprites.map(sprite => ({ sprite, id: this.player.id })),
      ...this.objects.filter(
        object => !this.nonDrawingTypes.includes(object.type),
      ),
      ...this.daqloon,
    ]);
  },
  async loadSprites(pieces: { sprite: Sprite; id: number }[]): Promise<void> {
    await Promise.all(
      pieces.map(({ sprite, id }) =>
        sprite.load().catch((error: unknown) => {
          if (!(error instanceof SpriteLoadError)) {
            throw error;
          }
          this.events.emit('spriteLoadError', {
            src: error.src,
            gamePieceId: id,
          });
        }),
      ),
    );
  },
  loadDaqloonFightingArea(daqloonFightingAreas: IDaqloonFightingArea[]) {
    if (daqloonFightingAreas !== undefined && daqloonFightingAreas.length > 0) {
      this.daqloon_fighting_area = new DaqloonFightingArea(
        daqloonFightingAreas[0],
      );
      this.daqloon = this.daqloon_fighting_area.loadDaqloons();
      this.daqloon_fighting_area.findHuntingDaqloon();
      // checkDaqloon(GamePieces.daqloon_fighting_area.daqloon_amount);
    } else {
      this.daqloon = [];
    }
  },
  loadStaticPieces(initObjects: GameObject[]) {
    GamePieces.objects = [];
    GamePieces.buildings = [];
    GamePieces.characters = [];
    initObjects.forEach(object => {
      let instantiatedObject;

      switch (object.type) {
        case 'character':
          instantiatedObject = new Character(<ICharacter>object);
          this.characters.push(instantiatedObject);
          break;
        case 'building':
          instantiatedObject = new Building(object);
          this.buildings.push(instantiatedObject);
          break;
        default:
          instantiatedObject = new BaseStaticGameObject(
            <StaticGameObject>object,
          );
          break;
      }
      this.objects.push(instantiatedObject);
    });

    GamePieces.objects.sort((a, b) => {
      return a.diameterDown - b.diameterDown;
    });

    this.spatialGrid.reset();
    for (const obj of this.objects) this.spatialGrid.insert(obj);
    for (const daqloon of this.daqloon) this.spatialGrid.insert(daqloon);
  },
  init() {
    GamePieces.drawWorld(0);
  },
  drawWorld(delta: Delta) {
    const margin = 50;
    const staticCandidates = this.spatialGrid
      .query(
        this.player.xpos - viewport.width - margin,
        this.player.ypos - viewport.height - margin,
        this.player.xpos + viewport.width + margin,
        this.player.ypos + viewport.height + margin,
      )
      .filter(obj => !this.nonDrawingTypes.includes(obj.type) && obj.visible);

    const drawable: Drawable[] = [
      ...staticCandidates.map(obj => ({
        diameterDown: obj.diameterDown,
        draw: () =>
          viewport.drawWorldImage(
            obj.sprite,
            obj.type === 'character'
              ? obj.drawX - this.player.xMovement
              : Math.round(obj.drawX - this.player.xMovement),
            obj.type === 'character'
              ? obj.drawY - this.player.yMovement
              : Math.round(obj.drawY - this.player.yMovement),
            obj.widthRotated ?? obj.width,
            obj.heightRotated ?? obj.height,
          ),
      })),
      {
        diameterDown: this.player.diameterDown,
        draw: (delta: Delta) => {
          this.player.draw(delta);
        },
      },
      ...this.daqloon.map(d => ({
        diameterDown: d.diameterDown,
        draw: (delta: Delta) => {
          d.draw(delta);
        },
      })),
      ...this.items.map(i => ({
        diameterDown: i.diameterDown,
        draw: (delta: Delta) => {
          i.draw(delta);
        },
      })),
    ];
    drawable.sort((a, b) => a.diameterDown - b.diameterDown);
    for (const entry of drawable) entry.draw(delta);

    inputHandler.checkCharacter();
    inputHandler.checkBuilding();

    if (draw) {
      addModuleTester(GamePieces.objects, 'GamePieces');
      addModuleTester(staticCandidates, 'visibleObjects');
      for (let i = 0, n = GamePieces.objects.length; i < n; i++) {
        viewport.layer.world.fillStyle = 'red';
        viewport.layer.world.fillRect(
          GamePieces.objects[i].drawX -
            GamePieces.player.xMovement / viewport.scale,
          GamePieces.objects[i].drawY -
            GamePieces.player.yMovement / viewport.scale,
          GamePieces.objects[i].width,
          GamePieces.objects[i].height,
        );
        viewport.layer.world.font = '10px Comic Sans MS';
        viewport.layer.world.fillStyle = 'white';
        viewport.layer.world.fillText(
          i + ' | ' + GamePieces.objects[i].id,
          GamePieces.objects[i].drawX -
            GamePieces.player.xMovement / viewport.scale +
            GamePieces.objects[i].width / 2,
          GamePieces.objects[i].drawY +
            GamePieces.objects[i].height / 2 -
            GamePieces.player.yMovement / viewport.scale,
        );
      }
    }
  },
};
window.addEventListener('load', () => {
  // TODO: This of course be refactored to not rely on setTimeout
  window.setTimeout(() => {
    document
      .getElementById('draw_checkbox')
      .addEventListener('change', event => {
        const element = <HTMLInputElement>event.currentTarget;
        draw = element.checked;
      });
  }, 5000);
});
