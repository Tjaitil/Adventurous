import { BaseStaticGameObject } from './BaseStaticGameObject';
import viewport from '../clientScripts/viewport';
import type { IBuildingGameObject } from '../types/gamepieces/GameObject';

export class Building
  extends BaseStaticGameObject
  implements IBuildingGameObject
{
  public displayName: string;
  public isInteractive: boolean;

  constructor(initBuildingData: IBuildingGameObject) {
    super(initBuildingData);
    this.type = 'building';
    this.width = initBuildingData.width * viewport.scale;
    this.height = initBuildingData.height * viewport.scale;
    this.displayName = initBuildingData.displayName;
    this.isInteractive = initBuildingData.isInteractive;
  }
}
