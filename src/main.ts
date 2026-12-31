import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './style.css';
import type { RunScene } from './game/RunScene';
import { COMBO_FOR_SHIELD, MAX_LIVES, Session, TIMES, TRACK_LENGTH, isCorrect } from './game/session';
import { isMuted, sfx, toggleMute, unlockAudio } from './game/sfx';
import { drawHero, type HeroId } from './game/sprites';
import { openStage } from './game/stage';
import { SUBJECTS } from './subjects';
import type { Question, Subject } from './subjects/types';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const screens = ['screen-hero', 'screen-subject', 'screen-play'];
const show = (id: string) => screens.forEach((s) => ($(s).hidden = s !== id));

let hero: HeroId = 'girl';
let subject: Subject = SUBJECTS[0];
let session: Session;
let pick: ((choice: string) => void) | undefined;

const shoeVariant = (position: number) => (position < 5 ? 0 : position < 10 ? 1 : 2);

function renderHud(s: Session) {
  const fill = (el: HTMLElement, total: number, cls: (i: number) => string) =>
    el.replaceChildren(...Array.from({ length: total }, (_, i) => Object.assign(document.createElement('i'), { className: cls(i) })));
  fill($('lives'), MAX_LIVES, (i) => (i < s.lives ? 'heart' : 'heart off'));
  $('lives').ariaLabel = `${s.lives} vies`;
  fill($('combo'), COMBO_FOR_SHIELD, (i) => (i < s.combo ? 'pip on' : 'pip'));
  $('combo').classList.toggle('ready', s.shieldReady);
  $('combo').ariaLabel = s.shieldReady ? 'Bouclier prêt' : `Combo ${s.combo} sur ${COMBO_FOR_SHIELD}`;
  $('progress').textContent = `🏁 ${s.position}/${TRACK_LENGTH}`;
}

function renderTimer(left: number, shield: boolean) {
  $('timer').style.transform = `scaleX(${left})`;
  $('timer').className = shield ? 'shield' : left < 0.35 ? 'low' : '';
}

function renderQuestion(instruction: string, prompt: string, correction = false) {
  $('instruction').textContent = instruction;
  $('prompt').textContent = prompt;
  document.querySelector('.question')!.classList.toggle('correction', correction);
}

const buttons = () => [...$('choices').querySelectorAll<HTMLButtonElement>('button')];

function renderChoices(choices: string[]) {
  $('choices').replaceChildren(
    ...choices.map((choice, i) => {
      const button = document.createElement('button');
      button.className = 'choice';
      button.dataset.choice = choice;
      const key = document.createElement('kbd');
      key.textContent = String(i + 1);
      button.append(key, choice);
      button.onclick = () => submit(choice);
      return button;
    }),
  );
}

/** Appelé pendant le toucher du joueur : c'est le seul moment où un iPad accepte d'ouvrir le clavier. */
function submit(choice: string) {
  if (!pick) return;
  if (session.typesAfter(choice)) typed.focus();
  else typed.blur();
  pick(choice);
}

/** Attend un clic ou la fin du compte à rebours (`null`). */
async function waitAnswer(scene: RunScene, timeout: Promise<void>): Promise<string | null> {
  const clicked = new Promise<string>((resolve) => (pick = resolve));
  const choice = await Promise.race([clicked, timeout.then(() => null)]);
  pick = undefined;
  scene.stopCountdown();
  return choice;
}

const typed = $<HTMLInputElement>('typed');

function clearTyped() {
  typed.value = '';
  typed.className = '';
}

function lock(question: Question, choice: string | null) {
  // Le champ reste actif : le désactiver fermerait le clavier du téléphone.
  typed.className = choice !== null && isCorrect(question, choice) ? 'good' : 'bad';
  for (const b of buttons()) {
    b.disabled = true;
    if (b.dataset.choice === question.answer) b.classList.add('good');
    else if (b.dataset.choice === choice) b.classList.add('bad');
  }
}

async function play() {
  show('screen-play');
  $('screen-play').classList.remove('over');
  $('end').hidden = true;
  const scene = await openStage($('stage'));
  session = new Session(subject.questions);
  if (import.meta.env.DEV) Object.assign(window, { session });
  scene.reset(hero);

  while (!session.won && !session.lost) {
    const { question, choices, input } = session.nextRound();
    renderHud(session);
    renderQuestion(question.instruction, question.prompt);
    renderChoices(input === 'choice' ? choices : []);
    clearTyped();
    document.querySelector('.panel')!.classList.toggle('typing', input === 'type');
    if (input === 'type') typed.focus();
    else typed.blur();

    let choice = await waitAnswer(
      scene,
      scene.approach(shoeVariant(session.position), TIMES[input].answer, (left) => renderTimer(left, false)),
    );
    let outcome = session.answer(choice);

    if (outcome === 'shield') {
      sfx.shield();
      renderHud(session);
      const miss = choice === null ? 'Trop lent !' : input === 'type' ? `« ${choice} » : raté !` : 'Raté !';
      renderQuestion(`${miss} 2e chance`, question.prompt);
      if (choice !== null) clearTyped();
      const tried = buttons().find((b) => b.dataset.choice === choice);
      if (tried) {
        tried.disabled = true;
        tried.classList.add('tried');
      }
      renderTimer(1, true);
      choice = await waitAnswer(scene, scene.raiseShield(TIMES[input].shield, (left) => renderTimer(left, true)));
      outcome = session.answer(choice);
    }

    if (outcome === 'correct') {
      lock(question, choice);
      sfx.jump();
      if (session.combo === COMBO_FOR_SHIELD) sfx.shieldReady();
      renderHud(session);
      await scene.jumpOver();
    } else {
      lock(question, choice);
      renderQuestion(choice === null ? 'Trop lent !' : 'Raté !', question.correction, true);
      await scene.kicked(session.position > 0 ? shoeVariant(session.position) : null, () => {
        sfx.kick();
        renderHud(session);
      });
    }
  }

  typed.blur();
  if (session.won) {
    sfx.win();
    await scene.finish();
  } else {
    sfx.gameOver();
    await scene.fall();
  }
  $('end-title').textContent = session.won ? 'Bravo !' : 'Game over';
  $('end-errors').textContent = `Erreurs : ${session.errors}`;
  $('end-combo').textContent = `Meilleur combo : ${session.bestCombo}`;
  $('screen-play').classList.add('over');
  $('end').hidden = false;
  $('replay').focus();
}

for (const button of document.querySelectorAll<HTMLButtonElement>('.hero')) {
  const id = button.dataset.hero as HeroId;
  button.append(drawHero(id, 'idle'));
  button.onclick = () => {
    hero = id;
    unlockAudio();
    sfx.click();
    show('screen-subject');
  };
}

$('subjects').append(
  ...SUBJECTS.map((s) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    const icon = document.createElement('span');
    icon.textContent = s.icon;
    tile.append(icon, s.title);
    tile.onclick = () => {
      subject = s;
      sfx.click();
      void play();
    };
    return tile;
  }),
);

// Toucher « OK » ne doit pas prendre le focus : le clavier de la tablette se refermerait.
$('typing').querySelector('button')!.addEventListener('mousedown', (e) => e.preventDefault());

$('typing').onsubmit = (e) => {
  e.preventDefault();
  const text = typed.value.trim();
  if (text) submit(text);
};

typed.onfocus = () => (typed.placeholder = 'Ta réponse');
typed.onblur = () => (typed.placeholder = 'Touche ici pour écrire');

// Quand le clavier du téléphone s'ouvre, tout le jeu se réduit pour rester visible.
const viewport = window.visualViewport;
if (viewport) {
  const fit = () => {
    document.documentElement.style.setProperty('--app-height', `${viewport.height}px`);
    scrollTo(0, 0);
  };
  viewport.addEventListener('resize', fit);
  fit();
}

$('replay').onclick = () => void play();
$('change-hero').onclick = () => show('screen-hero');
$('mute').onclick = () => {
  toggleMute();
  $('mute').textContent = isMuted() ? '🔇' : '🔊';
  $('mute').ariaLabel = isMuted() ? 'Remettre le son' : 'Couper le son';
};

addEventListener('keydown', (e) => {
  if (e.repeat || !pick) return;
  const button = buttons()[Number(e.key) - 1];
  if (!button || button.disabled) return;
  // Sinon le chiffre s'écrirait dans le champ si la question suivante est au clavier.
  e.preventDefault();
  button.click();
});
