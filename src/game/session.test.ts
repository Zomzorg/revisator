import { describe, expect, it } from 'vitest';
import { SUBJECTS } from '../subjects';
import { Session, TRACK_LENGTH, isCorrect, kindsAt, TYPED_COUNT, type Input } from './session';

const questions = SUBJECTS[0].questions;
const good = (s: Session, n = 1) => {
  for (let i = 0; i < n; i++) {
    s.nextRound();
    s.answer(s.round.question.answer);
  }
};
const bad = (s: Session) => {
  s.nextRound();
  return s.answer('???');
};

describe('questions', () => {
  it('ont un id unique et 3 pièges distincts, jamais égaux à la réponse', () => {
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const q of questions) {
      expect(new Set(q.traps).size, q.id).toBe(q.traps.length);
      expect(q.traps.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.traps, q.id).not.toContain(q.answer);
      if (q.kind !== 'vocabulary') expect(q.prompt, q.id).toContain('____');
    }
  });
});

describe('paliers', () => {
  it('5 dernières : plus de français → anglais, mais des phrases avec le verbe en français', () => {
    for (const mode of ['choice', 'type'] as Input[]) {
      expect(kindsAt(14, mode)).not.toContain('sentence-fr');
      expect(kindsAt(15, mode)).not.toContain('vocabulary');
      expect(kindsAt(15, mode)).toContain('sentence-fr');
    }
  });
  it('typesAfter annonce correctement si la question suivante est au clavier', () => {
    for (let game = 0; game < 300; game++) {
      const s = new Session(questions);
      s.position = 14;
      s.nextRound();
      for (let i = 0; i < 40 && !s.won; i++) {
        const text = Math.random() < 0.6 ? s.round.question.answer : '???';
        const announced = s.typesAfter(text);
        const outcome = s.answer(text);
        if (s.won || s.lost) {
          expect(announced).toBe(false);
          break;
        }
        if (outcome !== 'shield') s.nextRound();
        expect(announced).toBe(s.round.input === 'type');
      }
    }
  });
});

describe('réponse au clavier', () => {
  const find = (id: string) => questions.find((q) => q.id === id)!;
  it('tolère majuscules, espaces et « to », mais pas les fautes', () => {
    expect(isCorrect(find('go-fr'), '  To Go ')).toBe(true);
    expect(isCorrect(find('go-fr'), 'goo')).toBe(false);
    expect(isCorrect(find('sing-sentence-0'), 'sung')).toBe(true);
    expect(isCorrect(find('sing-sentence-1'), 'sang')).toBe(false);
    expect(isCorrect(find('be-sentence-0'), 'were')).toBe(false);
  });
  it('aucun piège n’est accepté comme réponse', () => {
    for (const q of questions) for (const t of q.traps) expect(isCorrect(q, t), `${q.id} : ${t}`).toBe(false);
  });
});

describe('partie', () => {
  it('respecte les paliers, ne repose pas une question réussie et se gagne en 20', () => {
    for (let game = 0; game < 200; game++) {
      const s = new Session(questions);
      const seen = new Set<string>();
      let typedCount = 0;
      while (!s.won) {
        const { question, choices, input } = s.nextRound();
        if (input === 'type') {
          typedCount++;
          expect(s.position).toBeGreaterThanOrEqual(15);
          expect(question.kind).toMatch(/^sentence/);
        }
        expect(kindsAt(s.position, input)).toContain(question.kind);
        expect(seen.has(question.group ?? question.id)).toBe(false);
        expect(new Set(choices).size).toBe(4);
        expect(choices).toContain(question.answer);
        seen.add(question.group ?? question.id);
        s.answer(question.answer);
      }
      expect(typedCount).toBe(TYPED_COUNT);
      expect(seen.size).toBe(TRACK_LENGTH);
      expect(s.bestCombo).toBe(TRACK_LENGTH);
    }
  });

  it('erreur : une vie et un monstre en moins, sans passer sous le départ', () => {
    const s = new Session(questions);
    expect(bad(s)).toBe('hit');
    expect([s.position, s.lives]).toEqual([0, 4]);
    good(s, 3);
    s.nextRound();
    expect(s.answer(null)).toBe('hit');
    expect([s.position, s.lives, s.combo, s.errors]).toEqual([2, 3, 0, 2]);
  });

  it('game over après 5 coups', () => {
    const s = new Session(questions);
    for (let i = 0; i < 5; i++) bad(s);
    expect(s.lost).toBe(true);
  });

  it('bouclier à 5 : 2e chance réussie, sans perte de vie, combo à 0', () => {
    const s = new Session(questions);
    good(s, 5);
    s.nextRound();
    expect(s.answer(null)).toBe('shield');
    expect([s.position, s.lives]).toEqual([5, 5]);
    expect(s.answer(s.round.question.answer)).toBe('correct');
    expect([s.position, s.lives, s.combo, s.errors, s.bestCombo]).toEqual([6, 5, 0, 1, 5]);
    expect(bad(s)).toBe('hit');
  });

  it('2e chance ratée : coup de chaussure, une seule erreur comptée', () => {
    const s = new Session(questions);
    good(s, 10);
    expect(bad(s)).toBe('shield');
    expect(s.answer('???')).toBe('hit');
    expect([s.position, s.lives, s.errors]).toEqual([9, 4, 1]);
  });
});
