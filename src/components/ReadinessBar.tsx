import type { BriefLetterGrade } from '../engine/grader';

export interface SolveProgressEvent {
  id: string;
  draftId: string;
  label: string;
  answer: string;
  questionAsked?: string;
  beforeScore: number;
  afterScore: number;
  beforeLetter: BriefLetterGrade;
  afterLetter: BriefLetterGrade;
}
