// src/interfaces/ExerciseInterfaces.ts
import { ExerciseType } from '~/utils/constants';

export interface ExerciseProps {
    id: string;
}
export interface Exercise {
  id: string;
  exercise_type: ExerciseType;
}
