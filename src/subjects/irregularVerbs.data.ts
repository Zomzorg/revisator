/**
 * Verbes de la fiche de cours. Pour corriger ou compléter, tout est ici.
 * Les pièges ne doivent jamais être une forme correcte du verbe.
 */
export interface Sentence {
  /** ____ marque le trou. */
  text: string;
  answer: string;
  traps: string[];
  /** Verbe en français pour cette phrase ; par défaut, `fr` sans les parenthèses. */
  fr?: string;
  /** Autres formes correctes, acceptées au clavier. */
  alsoAccepted?: string[];
}

export interface Verb {
  fr: string;
  base: string;
  past: string;
  participle: string;
  pastTraps: string[];
  participleTraps: string[];
  sentences: Sentence[];
}

type Phrases = { past: string; participle: string; pastFr?: string; participleFr?: string; pastAlso?: string[] };

function verb(
  fr: string,
  forms: [string, string, string],
  pastTraps: string[],
  participleTraps: string[],
  phrases: Phrases,
): Verb {
  const [base, past, participle] = forms;
  return {
    fr, base, past, participle, pastTraps, participleTraps,
    sentences: [
      { text: phrases.past, answer: past, traps: pastTraps, fr: phrases.pastFr, alsoAccepted: phrases.pastAlso },
      { text: phrases.participle, answer: participle, traps: participleTraps, fr: phrases.participleFr },
    ],
  };
}

/** Prétérit et participe passé identiques : mêmes pièges pour les deux. */
function sameForms(fr: string, base: string, form: string, traps: string[], phrases: Phrases): Verb {
  return verb(fr, [base, form, form], traps, traps, phrases);
}

export const VERBS: Verb[] = [
  {
    fr: 'être',
    base: 'be',
    past: 'was/were',
    participle: 'been',
    pastTraps: ['been', 'is/are', 'beed'],
    participleTraps: ['was', 'were', 'beed'],
    sentences: [
      { text: 'Yesterday, she ____ (be) very happy.', answer: 'was', traps: ['were', 'been', 'beed'] },
      { text: 'Last night, they ____ (be) at home.', answer: 'were', traps: ['was', 'been', 'beed'] },
      { text: 'I have never ____ (be) to London.', answer: 'been', traps: ['was', 'were', 'beed'] },
    ],
  },
  verb('faire (ses devoirs)', ['do', 'did', 'done'], ['done', 'doed', 'dided'], ['did', 'doed', 'doned'], {
    past: 'Yesterday, I ____ (do) my homework.',
    participle: 'She has already ____ (do) the dishes.',
  }),
  verb('aller', ['go', 'went', 'gone'], ['gone', 'goed', 'wented'], ['went', 'goed', 'goned'], {
    past: 'Last summer, we ____ (go) to the beach.',
    participle: 'Tom is not here. He has ____ (go) home.',
  }),
  verb('boire', ['drink', 'drank', 'drunk'], ['drunk', 'drinked', 'dranked'], ['drank', 'drinked', 'drunked'], {
    past: 'This morning, he ____ (drink) a glass of milk.',
    participle: 'Who has ____ (drink) my orange juice?',
  }),
  verb('chanter', ['sing', 'sang', 'sung'], ['songed', 'singed', 'sanged'], ['sang', 'singed', 'sunged'], {
    past: 'Last night, they ____ (sing) a pirate song.',
    pastAlso: ['sung'],
    participle: 'She has ____ (sing) this song many times.',
  }),
  sameForms('perdre', 'lose', 'lost', ['losed', 'loosed', 'losted'], {
    past: 'Yesterday, I ____ (lose) my keys.',
    participle: 'Oh no! I have ____ (lose) my phone.',
  }),
  sameForms('se battre', 'fight', 'fought', ['fighted', 'foughted', 'faught'], {
    past: 'The pirates ____ (fight) for the treasure last week.',
    participle: 'They have ____ (fight) many times.',
  }),
  sameForms('dormir', 'sleep', 'slept', ['sleeped', 'slepted', 'sleept'], {
    past: 'Last night, I ____ (sleep) for ten hours.',
    participle: 'Have you ever ____ (sleep) in a hammock?',
  }),
  sameForms('passer (du temps) / dépenser (de l’argent)', 'spend', 'spent', ['spended', 'spented', 'spant'], {
    past: 'Yesterday, she ____ (spend) all her money.',
    pastFr: 'dépenser',
    participle: 'We have ____ (spend) three days here.',
    participleFr: 'passer',
  }),
  sameForms('gagner (un match)', 'win', 'won', ['winned', 'wan', 'wonned'], {
    past: 'Last Saturday, our team ____ (win) the match.',
    participle: 'Look! I have ____ (win) a prize!',
  }),
  sameForms('trouver', 'find', 'found', ['finded', 'founded', 'fond'], {
    past: 'Yesterday, the pirate ____ (find) a treasure.',
    participle: 'I have ____ (find) your glasses!',
  }),
  sameForms('tirer (au canon, au but)', 'shoot', 'shot', ['shooted', 'shotted', 'shooten'], {
    past: 'A minute ago, the pirate ____ (shoot) a cannonball.',
    participle: 'The player has ____ (shoot) the ball into the goal.',
  }),
  verb('casser', ['break', 'broke', 'broken'], ['broken', 'breaked', 'broked'], ['broke', 'breaked', 'broked'], {
    past: 'Yesterday, he ____ (break) a window.',
    participle: 'Who has ____ (break) this chair?',
  }),
  verb('porter (des vêtements)', ['wear', 'wore', 'worn'], ['worn', 'weared', 'wored'], ['wore', 'weared', 'worned'], {
    past: 'At the party last night, she ____ (wear) a pink dress.',
    participle: 'I have never ____ (wear) a pirate hat.',
  }),
  verb('dessiner', ['draw', 'drew', 'drawn'], ['drawn', 'drawed', 'drewed'], ['drew', 'drawed', 'drawned'], {
    past: 'Yesterday, I ____ (draw) a map.',
    participle: 'He has ____ (draw) a beautiful ship.',
  }),
  verb('manger', ['eat', 'ate', 'eaten'], ['eaten', 'eated', 'ated'], ['ate', 'eated', 'aten'], {
    past: 'Yesterday, we ____ (eat) pizza.',
    participle: 'Have you ever ____ (eat) snails?',
  }),
  verb('voler (dérober)', ['steal', 'stole', 'stolen'], ['stolen', 'stealed', 'stoled'], ['stole', 'stealed', 'stoled'], {
    past: 'Last night, a thief ____ (steal) the gold.',
    participle: 'Someone has ____ (steal) my bike!',
  }),
];
