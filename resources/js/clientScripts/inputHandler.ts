import { ModuleTester, addModuleTester } from './../devtools/ModuleTester';
import { Character } from './../gamepieces/Character';
import { tutorial } from './tutorial';
import { itemTitle } from '../utilities/itemTitle';
import { Game } from '../advclient';
import { GameLogger } from '../utilities/GameLogger';
import type { BuildingName } from '@/types/Building';
import { Buildings, isVuePage } from '@/types/Building';
import { GamePieces } from './gamePieces';
import { Building } from '../gamepieces/Building';
import { setUpTabList } from '../utilities/tabs';
import stockpileModule from '../buildingScripts/stockpile';
import MineModule from '../buildingScripts/mine';
import CropsModule from '../buildingScripts/crops';
import merchantModule from '../buildingScripts/merchant';
import smithyModule from '../buildingScripts/smithy';
import archeryShopModule from '../buildingScripts/archeryshop';
import { gameEventBus } from '@/gameEventsBus';
import { buildingDataPreloader } from '@/ui/services/buildingDataPreloader';
import { reportError } from '@/ui/errorReporting';
import type { GameInput } from '@/clientScripts/advclientControls';
import { useMapStore } from '@/ui/stores/MapStore';

function shouldSkipImport(building: string) {
  return ['stockpile', 'mine', 'crops', 'merchant', 'workforcelodge'].includes(
    building,
  );
}

interface BuildingAssetsTypes {
  stylesheets?: string[];
  script?: string;
}
type BuildingAssetsRecord = Record<Buildings, BuildingAssetsTypes>;

interface IInputHandler {
  buildingAssetsRecord: BuildingAssetsRecord;
  buildingMatch: undefined | Building;
  buildingMatchUIChanged: boolean;
  checkBuilding(mouseinputX?: number, mouseinputY?: number): void;
  interactBuilding(): void;
  currentBuildingModule: any;
  isCurrentBuildingDefaultExport: boolean;
  fetchBuilding(building: string);
  characterMatch: undefined | Character;
  characterMatchUIChanged: boolean;
  checkCharacter(): void;
  interactCharacter(): void;
  handleInput(input: GameInput): void;
}

export const inputHandler: IInputHandler = {
  /** Runs the actions for the controls which act on the world */
  handleInput(input) {
    if (input.isPressed('PLAYER_START_CONVERSATION')) {
      this.interactCharacter();
    }
    if (input.isPressed('PLAYER_ENTER_BUILDING')) {
      this.interactBuilding();
    }
    if (input.isPressed('PLAYER_OPEN_MAP')) {
      useMapStore().toggleMapVisibility(true);
    }
  },
  buildingAssetsRecord: {
    [Buildings.BAKERY]: {},
    [Buildings.STOCKPILE]: {},
    [Buildings.TRAVELBUREAU]: {},
    [Buildings.SMITHY]: {},
    [Buildings.MINE]: {
      script: 'mine',
    },
    [Buildings.CROPS]: {
      script: 'crops',
    },
    [Buildings.ZINSSTORE]: {},
    [Buildings.MERCHANT]: {
      script: 'merchant',
    },
    [Buildings.WORKFORCELODGE]: {},
    [Buildings.ARCHERYSHOP]: {},
    [Buildings.ARMORY]: {},
  },
  buildingMatch: <undefined | Building>undefined,
  buildingMatchUIChanged: false,
  checkBuilding(mouseinputX = 0, mouseinputY = 0) {
    this.buildingMatch = undefined;
    const px = GamePieces.player.xpos;
    const py = GamePieces.player.ypos;
    const candidates = GamePieces.spatialGrid.query(
      px - 200,
      py - 200,
      px + 200,
      py + 200,
    );
    for (let i = 0, n = candidates.length; i < n; i++) {
      const object = candidates[i];
      if (!(object instanceof Building) || object.type !== 'building') continue;
      if (!object.isInteractive) continue;
      if (
        py > object.diameterUp &&
        py < object.diameterDown &&
        px > object.diameterLeft &&
        px < object.diameterRight &&
        Math.abs(py - object.diameterDown) < 32
      ) {
        this.buildingMatch = object;
        break;
      }
    }
    if (this.buildingMatch) {
      const buildingName = this.buildingMatch.displayName;
      gameEventBus.emit('HUD_BUILDING_PROMPT_UPDATE', { buildingName });
      this.buildingMatchUIChanged = true;
    } else if (this.buildingMatchUIChanged) {
      gameEventBus.emit('HUD_BUILDING_PROMPT_UPDATE', { buildingName: null });
      this.buildingMatchUIChanged = false;
    }
  },
  /** Enters the building the player is standing by, if any */
  interactBuilding() {
    if (Game.properties.inBuilding) return;
    if (tutorial.onGoing) {
      GameLogger.addMessage(
        'This building can not be accessed on tutorial island',
        true,
      );
      return;
    }
    if (this.buildingMatch) {
      this.fetchBuilding(this.buildingMatch.displayName);
    }
  },
  mapBuildingName(name: string) {
    let buildingName;
    switch (name) {
      case 'adventure base':
      case 'adventures base desert':
        buildingName = 'adventures';
        break;
      case 'stockpile desert':
        buildingName = 'stockpile';
        break;
      case 'merchant desert':
        buildingName = 'merchant';
        break;
      default:
        buildingName = name;
        break;
    }
    return buildingName;
  },
  currentBuildingModule: undefined,
  isCurrentBuildingDefaultExport: false,

  async fetchBuilding(building: BuildingName) {
    Game.properties.inBuilding = true;
    Game.properties.building = building;

    gameEventBus.emit('CONVERSATION_END_REQUESTED', null);

    if (isVuePage(building)) {
      gameEventBus.emit('RENDER_BUILDING', {
        building: building,
      });
      return;
    }

    gameEventBus.emit('RENDER_BUILDING', { loading: true });
    let response:
      | string
      | ReturnType<typeof buildingDataPreloader.getBuildingCache>;

    const cache = buildingDataPreloader.getBuildingCache(building);
    if (cache !== undefined && 'view' in cache) {
      response = cache.view;
    } else {
      const buildingResponse = await fetch('/' + building)
        .then(response => {
          if (!response.ok) {
            return Promise.reject(
              `Building ${building} could not be retrieved: ` +
                response.statusText,
            );
          }
          return response.text();
        })
        .catch((error: unknown) => {
          let message = 'Unknown error';
          if (error instanceof Error) {
            message = error.message;
          }
          reportError(
            new Error(
              `Building ${building} could not be retrieved: ` + message,
            ),
          );
          return '';
        });
      response = buildingResponse;
    }

    let script: string = '';
    let css;
    let html: string;
    let link;
    let skipImport;
    if (this.buildingAssetsRecord[building]) {
      const buildingName = building;
      if ('script' in this.buildingAssetsRecord[buildingName]) {
        script = this.buildingAssetsRecord[buildingName].script;
      } else {
        skipImport = true;
      }
      css = this.buildingAssetsRecord[buildingName].stylesheets;
      html = response;
    } else {
      const dataArray = response.split('|');
      css = dataArray[0].trim();
      script = dataArray[1];
      html = dataArray[2];
    }

    // Support this until all buildings are updated
    if (css && (css.length > 2 || css !== '#')) {
      link = document.createElement('link');
      link.type = 'text/css';
      link.rel = 'stylesheet';
      link.href = 'public/css/' + css;
      document.getElementsByTagName('head')[0].appendChild(link);
    }

    gameEventBus.emit('RENDER_BUILDING', {
      building: building,
      content: html,
    });

    itemTitle.addItemClassEvents();
    const src = '/public/dist/js/buildingScripts/';
    if (skipImport == false && script.length === 0) {
      GameLogger.addMessage('Building could not be retrieved', true);
      return;
    }
    if (!shouldSkipImport(building)) {
      await import(src + script).then(data => {
        setUpTabList();
        if (typeof this.currentBuildingModule.default === 'function') {
          const classInstance = new this.currentBuildingModule.default();
          new ModuleTester(classInstance, Game.properties.building, {
            defaultExport: false,
          });
        } else if (this.currentBuildingModule.default.init) {
          this.currentBuildingModule.default.init();
          new ModuleTester(
            this.currentBuildingModule,
            Game.properties.building,
            { defaultExport: true },
          );
        }
        this.currentBuildingModule = data;
      });
    } else {
      // Make sure DOM is loaded before initializing building module
      await new Promise(resolve => setTimeout(resolve, 300));
      switch (building) {
        case 'archeryshop':
          this.currentBuildingModule = archeryShopModule;
          this.currentBuildingModule.init();
          break;
        case 'stockpile':
          this.currentBuildingModule = stockpileModule;
          this.currentBuildingModule.init();
          break;
        case 'travelbureau':
          this.currentBuildingModule = travelBureauModule;
          this.currentBuildingModule.init();
          break;
        case 'bakery':
          this.currentBuildingModule = bakeryModule;
          this.currentBuildingModule.init();
          break;
        case 'mine':
          this.currentBuildingModule = new MineModule();
          break;
        case 'crops':
          this.currentBuildingModule = new CropsModule();
          break;
        case 'zinsstore':
          this.currentBuildingModule = zinsStoreModule;
          this.currentBuildingModule.init();
          break;

        case 'smithy':
          this.currentBuildingModule = smithyModule;
          this.currentBuildingModule.init();
          break;
      }
      if (import.meta.env.DEV) {
        new ModuleTester(this.currentBuildingModule, Game.properties.building, {
          defaultExport: this.isCurrentBuildingDefaultExport,
        });
      }
    }
    return;
  },
  characterMatch: <undefined | Character>undefined,
  characterMatchUIChanged: false,
  checkCharacter() {
    this.characterMatch = undefined;
    const px = GamePieces.player.xpos;
    const py = GamePieces.player.ypos;
    const candidates = GamePieces.spatialGrid.query(
      px - 32,
      py - 32,
      px + 32,
      py + 32,
    );
    for (let i = 0, n = candidates.length; i < n; i++) {
      const obj = candidates[i];
      if (!(obj instanceof Character) || !obj.hasConversation) continue;
      if (Math.abs(px - obj.x) < 32 && Math.abs(py - obj.y) < 32) {
        this.characterMatch = obj;
        break;
      }
    }

    if (this.characterMatch) {
      gameEventBus.emit('HUD_CONVERSATION_PROMPT_UPDATE', {
        characterName: this.characterMatch.displayName,
      });
      this.characterMatchUIChanged = true;
    } else if (this.characterMatchUIChanged) {
      gameEventBus.emit('HUD_CONVERSATION_PROMPT_UPDATE', {
        characterName: null,
      });
      this.characterMatchUIChanged = false;
    }
  },
  interactCharacter() {
    if (this.characterMatch === undefined) return;
    if (!this.characterMatch.hasConversation) return;

    if (this.characterMatch.src.split('.png')[0] === 'hassen') {
      tutorial.checkStep();
    } else if (
      tutorial.onGoing &&
      this.characterMatch.src.includes('tutorial_sailor')
    ) {
      GameLogger.addMessage(
        'That person is not interested in talking to you now',
        true,
      );
    } else {
      gameEventBus.emit('CONVERSATION_STARTED', {
        displayName: this.characterMatch.displayName,
      });
    }
  },
};

addModuleTester(inputHandler, 'inputHandler');
