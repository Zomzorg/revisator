import { VERBS, type Sentence, type Verb } from './irregularVerbs.data';
import type { Question, Subject } from './types';

const GAP = '____';
const pair = (past: string, participle: string) => `${past} … ${participle}`;

function pairTraps(v: Verb): string[] {
  const traps: string[] = [];
  for (const past of [v.past, ...v.pastTraps]) {
    for (const participle of [v.participle, ...v.participleTraps]) {
      if (past !== v.past || participle !== v.participle) traps.push(pair(past, participle));
    }
  }
  return traps;
}

/** Phrase avec le verbe en français : il faut le traduire ET le conjuguer. */
function frenchSentence(v: Verb, s: Sentence, base: Question): Question {
  const isPast = !/\b(has|have)\b/i.test(s.text);
  const at = VERBS.indexOf(v);
  // Des formes correctes d'autres verbes, pour qu'il faille aussi connaître la traduction.
  // « tirer » peut se dire « draw » : ces deux-là ne se piègent pas l'un l'autre.
  const others = [...VERBS.slice(at + 1), ...VERBS.slice(0, at)]
    .filter((o) => o.base !== 'be' && !(v.base === 'shoot' && o.base === 'draw'))
    .slice(0, 3)
    .map((o) => (isPast ? o.past : o.participle));
  return {
    ...base,
    id: base.id.replace('sentence', 'sentence-fr'),
    kind: 'sentence-fr',
    instruction: 'Complète avec le verbe irrégulier',
    prompt: s.text.replace(`(${v.base})`, `(${s.fr ?? v.fr.replace(/ \(.*\)/, '')})`),
    traps: [...s.traps, ...others],
  };
}

function questionsFor(v: Verb): Question[] {
  const correction = `${v.base} / ${v.past} / ${v.participle} = ${v.fr}`;
  const gap = (id: string, prompt: string, answer: string, traps: string[]): Question => ({
    id: `${v.base}-${id}`, kind: 'gap', instruction: `Complète : ${v.fr}`, prompt, answer, traps, correction,
  });
  return [
    {
      id: `${v.base}-fr`,
      kind: 'vocabulary',
      instruction: 'Quel est ce verbe irrégulier en anglais ?',
      prompt: v.fr,
      answer: v.base,
      traps: VERBS.filter((other) => other !== v).map((other) => other.base),
      correction,
    },
    gap('past', `${v.base} / ${GAP} / ${v.participle}`, v.past, v.pastTraps),
    gap('participle', `${v.base} / ${v.past} / ${GAP}`, v.participle, v.participleTraps),
    gap('both', `${v.base} / ${GAP} / ${GAP}`, pair(v.past, v.participle), pairTraps(v)),
    ...v.sentences.flatMap((s, i) => {
      const question: Question = {
        id: `${v.base}-sentence-${i}`,
        group: `${v.base}-sentence-${i}`,
        kind: 'sentence',
        instruction: 'Complète la phrase',
        prompt: s.text,
        answer: s.answer,
        alsoAccepted: s.alsoAccepted,
        traps: s.traps,
        correction,
      };
      return [question, frenchSentence(v, s, question)];
    }),
  ];
}

export const irregularVerbs: Subject = {
  id: 'irregular-verbs',
  title: 'Verbes irréguliers',
  icon: '🇬🇧',
  questions: VERBS.flatMap(questionsFor),
};
