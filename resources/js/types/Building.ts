import type CropsModule from '@/buildingScripts/crops';
import type merchantModule from '@/buildingScripts/merchant';
import type MineModule from '@/buildingScripts/mine';

type BuildingModuleMapping = {
  bakery: null;
  travelbureau: null;
  stockpile: null;
  mine: MineModule;
  crops: CropsModule;
  zinsstore: null;
  merchant: typeof merchantModule;
  workforcelodge: null;
  smithy: null;
  archeryshop: null;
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

export type VuePage =
  | 'armory'
  | 'workforcelodge'
  | 'stockpile'
  | 'smithy'
  | 'bakery'
  | 'archeryshop'
  | 'travelbureau'
  | 'zinsstore';

export function isVuePage(page: BuildingName): page is VuePage {
  return [
    'armory',
    'workforcelodge',
    'smithy',
    'bakery',
    'archeryshop',
    'travelbureau',
    'zinsstore',
    'stockpile',
  ].includes(page);
}
