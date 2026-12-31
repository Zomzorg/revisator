/** Niveau de difficulté : décide à partir de quel monstre la question peut tomber. */
export type QuestionKind = 'vocabulary' | 'gap' | 'sentence' | 'sentence-fr';

export interface Question {
  id: string;
  kind: QuestionKind;
  /** Consigne courte, au-dessus de la question. */
  instruction: string;
  prompt: string;
  answer: string;
  /** Autres réponses acceptées au clavier. */
  alsoAccepted?: string[];
  /** Variantes d'une même question : en réussir une les retire toutes. */
  group?: string;
  /** Mauvaises réponses possibles : au moins 3, on en tire 3 à chaque affichage. */
  traps: string[];
  /** Rappel de la bonne réponse, affiché après une erreur. */
  correction: string;
}

export interface Subject {
  id: string;
  title: string;
  icon: string;
  questions: Question[];
}
