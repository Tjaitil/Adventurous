import type archeryShopModule from '@/buildingScripts/archeryshop';
import type bakeryModule from '@/buildingScripts/bakery';
import type CropsModule from '@/buildingScripts/crops';
import type merchantModule from '@/buildingScripts/merchant';
import type MineModule from '@/buildingScripts/mine';
import type smithyModule from '@/buildingScripts/smithy';
import type travelBureauModule from '@/buildingScripts/travelbureau';
import type zinsStoreModule from '@/buildingScripts/zinsstore';

type BuildingModuleMapping = {
  bakery: typeof bakeryModule;
  travelbureau: typeof travelBureauModule;
  stockpile: null;
  mine: MineModule;
  crops: CropsModule;
  zinsstore: typeof zinsStoreModule;
  merchant: typeof merchantModule;
  workforcelodge: null;
  smithy: typeof smithyModule;
  archeryshop: typeof archeryShopModule;
  armory: null;
};

export const Buildings = {
  BAKERY: 'bakery',
  TRAVELBUREAU: 'travelbureau',
  STOCKPILE: 'stockpile',
  MINE: 'mine',
  CROPS: 'crops',
  ZINSSTORE: 'zinsstore',
  MERCHANT: 'merchant',
  WORKFORCELODGE: 'workforcelodge',
  SMITHY: 'smithy',
  ARCHERYSHOP: 'archeryshop',
  ARMORY: 'armory',
} as const;

export type Buildings = (typeof Buildings)[keyof typeof Buildings];

export type BuildingName = keyof BuildingModuleMapping;

export type VuePage = 'armory' | 'stockpile' | 'workforcelodge';

export function isVuePage(page: BuildingName): page is VuePage {
  return page === 'armory' || page === 'stockpile' || page === 'workforcelodge';
}
