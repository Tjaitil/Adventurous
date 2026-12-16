export const WarriorStatus = {
  IDLE: 'Idle',
  RESTING: 'Resting',
  ON_ADVENTURE: 'On Adventure',
  TRAINING: 'Training',
  ON_MISSION: 'On Mission',
} as const;

export type WarriorStatus = (typeof WarriorStatus)[keyof typeof WarriorStatus];
