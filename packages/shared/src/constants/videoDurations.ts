export const SCENE_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const SCENE_DURATION_OPTIONS = [3, 5, 7, 10] as const;
export const TARGET_DURATION_OPTIONS = [15, 30, 45, 60] as const;

export type SceneCountOption = (typeof SCENE_COUNT_OPTIONS)[number];
export type SceneDurationOption = (typeof SCENE_DURATION_OPTIONS)[number];
export type TargetDurationOption = (typeof TARGET_DURATION_OPTIONS)[number];
