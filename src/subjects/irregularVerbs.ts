import { VERBS, type Verb } from './irregularVerbs.data';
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

function questionsFor(v: Verb): Question[] {
  const correction = `${v.base} / ${v.past} / ${v.participle} = ${v.fr}`;
  const gap = (id: string, prompt: string, answer: string, traps: string[]): Question => ({
    id: `${v.base}-${id}`, kind: 'gap', instruction: `Complète : ${v.fr}`, prompt, answer, traps, correction,
  });
  return [
    {
      id: `${v.base}-fr`,
      kind: 'vocabulary',
      instruction: 'Quel est ce verbe en anglais ?',
      prompt: v.fr,
      answer: v.base,
      traps: VERBS.filter((other) => other !== v).map((other) => other.base),
      correction,
    },
    gap('past', `${v.base} / ${GAP} / ${v.participle}`, v.past, v.pastTraps),
    gap('participle', `${v.base} / ${v.past} / ${GAP}`, v.participle, v.participleTraps),
    gap('both', `${v.base} / ${GAP} / ${GAP}`, pair(v.past, v.participle), pairTraps(v)),
    ...v.sentences.map((s, i): Question => ({
      id: `${v.base}-sentence-${i}`,
      kind: 'sentence',
      instruction: 'Complète la phrase',
      prompt: s.text,
      answer: s.answer,
      traps: s.traps,
      correction,
    })),
  ];
}

export const irregularVerbs: Subject = {
  id: 'irregular-verbs',
  title: 'Verbes irréguliers',
  icon: '🇬🇧',
  questions: VERBS.flatMap(questionsFor),
};
