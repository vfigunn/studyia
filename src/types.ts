/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface KeyConcept {
  term: string;
  definition: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  subtopics: string[];
  contentLoaded?: boolean;
  contentMarkdown?: string;
  keyConcepts?: KeyConcept[];
  flashcards?: Flashcard[];
}

export interface Course {
  title: string;
  description: string;
  modules: Module[];
}

export interface SourceFile {
  name: string;
  size: string;
  type: string;
  textLength: number;
}

export interface Notebook {
  id: string;
  title: string;
  description: string;
  sources: SourceFile[];
  textMaterial: string;
  topic?: string;
  createdAt: string;
  course?: Course;
  quizAttempts: QuizAttempt[];
  type?: "study" | "reader";
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  moduleId: string;
  moduleTitle: string;
  difficulty: "Básico" | "Intermedio" | "Avanzado";
  score: number;
  total: number;
  date: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}
