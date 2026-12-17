export const REWARD_PERMISSIONS = [
  'rewards.rules.write',
  'rewards.killswitch.write',
  'rewards.settlement.requeue',
] as const;

export type RewardPermission = (typeof REWARD_PERMISSIONS)[number];
