import type { Question, QuestionKind } from '../subjects/types';

export const TRACK_LENGTH = 20;
export const MAX_LIVES = 5;
export const COMBO_FOR_SHIELD = 5;

/** Parmi les 5 derniers monstres, combien demandent d'écrire la réponse. */
export const TYPED_COUNT = 3;
export const FINAL_STAGE = 15;

/** `choice` : 4 propositions. `type` : réponse au clavier. */
export type Input = 'choice' | 'type';
export const TIMES: Record<Input, { answer: number; shield: number }> = {
  choice: { answer: 8000, shield: 5000 },
  type: { answer: 15000, shield: 8000 },
};

export interface Round {
  question: Question;
  input: Input;
  choices: string[];
}

export type Outcome = 'correct' | 'shield' | 'hit';

export function kindsAt(position: number, input: Input): QuestionKind[] {
  if (position < 5) return ['vocabulary'];
  if (position < 10) return ['vocabulary', 'gap'];
  if (position < FINAL_STAGE) return ['vocabulary', 'gap', 'sentence'];
  if (input === 'type') return ['sentence', 'sentence-fr'];
  return ['gap', 'sentence', 'sentence-fr'];
}

/** Ignore les majuscules, les espaces en trop et le « to » de l'infinitif. */
const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^to /, '');

export function isCorrect(question: Question, text: string): boolean {
  return [question.answer, ...(question.alsoAccepted ?? [])].some((a) => normalize(a) === normalize(text));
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
  /** Tiré au départ : l'interface doit savoir à l'avance quand ouvrir le clavier. */
  private readonly typedPositions: Set<number>;
  private onSecondChance = false;

  constructor(questions: Question[], private readonly random: () => number = Math.random) {
    this.pool = [...questions];
    const last = Array.from({ length: TRACK_LENGTH - FINAL_STAGE }, (_, i) => FINAL_STAGE + i);
    this.typedPositions = new Set(this.shuffle(last).slice(0, TYPED_COUNT));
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

  inputAt(position: number): Input {
    return this.typedPositions.has(position) ? 'type' : 'choice';
  }

  /** La question qui suivra cette réponse sera-t-elle au clavier ? */
  typesAfter(choice: string): boolean {
    if (isCorrect(this.round.question, choice)) return this.inputAt(this.position + 1) === 'type';
    if (this.shieldReady) return this.round.input === 'type';
    return this.lives > 1 && this.inputAt(this.position - 1) === 'type';
  }

  /** Tire une question du pool parmi celles autorisées à cette position. */
  nextRound(): Round {
    const input = this.inputAt(this.position);
    const kinds = kindsAt(this.position, input);
    const allowed = this.pool.filter((q) => kinds.includes(q.kind));
    const fresh = allowed.filter((q) => q !== this.round?.question);
    const question = this.shuffle(fresh.length ? fresh : allowed)[0];
    if (!question) throw new Error(`Plus de question disponible à la position ${this.position}`);
    const traps = this.shuffle(question.traps).slice(0, 3);
    this.onSecondChance = false;
    this.round = { question, input, choices: this.shuffle([question.answer, ...traps]) };
    return this.round;
  }

  /** `null` = temps écoulé. */
  answer(choice: string | null): Outcome {
    const { question } = this.round;
    if (choice !== null && isCorrect(question, choice)) {
      this.pool = this.pool.filter((q) => q !== question && !(q.group && q.group === question.group));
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
