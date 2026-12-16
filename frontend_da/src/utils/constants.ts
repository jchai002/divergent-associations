// src/utils/constants.ts
export const EXERCISE_TYPES = {
  INDIVIDUAL: 'individual',
  AI: 'ai',
  COACHED_AI: 'coached_ai',
  AUGMENTED_PAIR: 'augmented_pair',
  TEAM: 'team',
  AUGMENTED_TEAM: 'augmented_team',
} as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[keyof typeof EXERCISE_TYPES];

export const EXERCISE_EMOJIS: Record<ExerciseType, string> = {
  individual: '🤔', // Individual
  ai: '🤖', // AI
  coached_ai: '🎛️🤖', // Coached AI
  augmented_pair: '🤔🤖', // Augmented Pair
  team: '🤔🤔', // Team
  augmented_team: '🤔🤔🤖', // Augmented Team
};

// notification types
export const SUCCESS = 'success';
export const ERROR = 'error';

// roles
export const ROLES = {
  STUDENT: 'student',
  INSTRUCTOR: 'instructor',
};

interface ExerciseTypeItem {
  id: ExerciseType;
  labelKey: string;
}

export const EXERCISE_TYPES_ARRAY: ExerciseTypeItem[] = [
  { id: 'individual', labelKey: 'individual_exercise.title' },
  { id: 'ai', labelKey: 'ai_exercise.title' },
  { id: 'coached_ai', labelKey: 'coached_ai_exercise.title' },
  { id: 'augmented_pair', labelKey: 'augmented_pair_exercise.title' },
  { id: 'team', labelKey: 'team_exercise.title' },
  { id: 'augmented_team', labelKey: 'augmented_team_exercise.title' },
];
