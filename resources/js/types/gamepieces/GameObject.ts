/** Properties from json maps */
export interface GameObject {
  id: number;
  src: string;
  diameterUp: number;
  diameterLeft: number;
  diameterRight: number;
  diameterDown: number;
  x: number;
  y: number;
  width: number;
  height: number;
  noCollision: boolean;
  type: GameObjectType;
  visible: boolean;
  gid?: number;
  /** Clockwise degrees around the Tiled origin */
  rotation?: number;
  /** Box of the rotated object, null when the object is not rotated */
  xRotated?: number | null;
  yRotated?: number | null;
  widthRotated?: number | null;
  heightRotated?: number | null;
  /** Mirror applied before the rotation */
  flipX?: boolean;
  flipY?: boolean;
}

export type GameObjectType =
  | 'building'
  | 'character'
  | 'object'
  | 'start_point'
  | 'teleport'
  | ''
  | 'conversation';

/**
 * Custom properties for our game engine
 */
export type AdvClientMapProperties = {
  sprite: HTMLImageElement;
  src: string;
  drawX: number;
  drawY: number;
};

export type AdvGameObject = GameObject & AdvClientMapProperties;

export type StaticGameObject = GameObject &
  AdvClientMapProperties & {
    type: 'start_point' | 'teleport' | '' | 'conversation';
  };

export type IBuildingGameObject = GameObject &
  AdvClientMapProperties & {
    type: 'building';
    id: number;
    displayName: string;
    isInteractive: boolean;
  };

export type ICharacterGameObject = GameObject &
  AdvClientMapProperties & {
    type: 'character';
    displayName: string;
    isInteractive: boolean;
    hasConversation: boolean;
  };
