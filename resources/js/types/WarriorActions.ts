export const WarriorActions = {
  REST_WARRIOR: 'rest',
  OFF_REST_WARRIOR: 'off rest',
  HEAL_WARRIOR: 'heal',
  TRANSFER_WARRIOR: 'transfer',
  START_TRAINING: 'start training',
  CHANGE_WARRIOR_TYPE: 'change type',
} as const;

export type WarriorActions =
  (typeof WarriorActions)[keyof typeof WarriorActions];
