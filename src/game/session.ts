import type { Question, QuestionKind } from '../subjects/types';

export const TRACK_LENGTH = 20;
export const MAX_LIVES = 5;
export const COMBO_FOR_SHIELD = 5;
export const ANSWER_MS = 8000;
export const SHIELD_MS = 5000;

export interface Round {
  question: Question;
  choices: string[];
}

export type Outcome = 'correct' | 'shield' | 'hit';

export function kindsAt(position: number): QuestionKind[] {
  if (position < 5) return ['vocabulary'];
  if (position < 10) return ['vocabulary', 'gap'];
  return ['vocabulary', 'gap', 'sentence'];
}

/** Règles d'une partie, sans affichage. */
export class Session {
  /** Nombre de monstres franchis. */
  position = 0;
  lives = MAX_LIVES;
  combo = 0;
  bestCombo = 0;
  /** Questions ratées, y compris celles rattrapées grâce au bouclier. */
  errors = 0;
  round!: Round;
  private pool: Question[];
  private onSecondChance = false;

  constructor(questions: Question[], private readonly random: () => number = Math.random) {
    this.pool = [...questions];
  }

  get shieldReady() {
    return this.combo >= COMBO_FOR_SHIELD;
  }
  get won() {
    return this.position >= TRACK_LENGTH;
  }
  get lost() {
    return this.lives <= 0;
  }

  /** Tire une question du pool parmi celles autorisées à cette position. */
  nextRound(): Round {
    const kinds = kindsAt(this.position);
    const allowed = this.pool.filter((q) => kinds.includes(q.kind));
    const fresh = allowed.filter((q) => q !== this.round?.question);
    const question = this.shuffle(fresh.length ? fresh : allowed)[0];
    if (!question) throw new Error(`Plus de question disponible à la position ${this.position}`);
    const traps = this.shuffle(question.traps).slice(0, 3);
    this.onSecondChance = false;
    this.round = { question, choices: this.shuffle([question.answer, ...traps]) };
    return this.round;
  }

  /** `null` = temps écoulé. */
  answer(choice: string | null): Outcome {
    const { question } = this.round;
    if (choice === question.answer) {
      this.pool = this.pool.filter((q) => q !== question);
      this.position++;
      // Une 2e chance réussie fait passer le monstre, mais ne relance pas le combo.
      if (!this.onSecondChance) this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      return 'correct';
    }
    if (!this.onSecondChance) this.errors++;
    const shielded = this.shieldReady;
    this.combo = 0;
    if (shielded) {
      this.onSecondChance = true;
      return 'shield';
    }
    this.lives--;
    this.position = Math.max(0, this.position - 1);
    return 'hit';
  }

  private shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}
