import Phaser from 'phaser';
import { RunScene } from './RunScene';

const TARGET_HEIGHT = 120;
/** En dessous, le monstre n'aurait plus la place d'arriver. */
const MIN_WIDTH = 165;

/** Taille logique et zoom : un pixel du jeu = un nombre entier de pixels de l'écran. */
function measure(parent: HTMLElement) {
  const ratio = window.devicePixelRatio || 1;
  const w = Math.max(1, parent.clientWidth * ratio);
  const h = Math.max(1, parent.clientHeight * ratio);
  const zoom = Math.max(1, Math.min(Math.round(h / TARGET_HEIGHT), Math.floor(w / MIN_WIDTH)));
  return { width: Math.ceil(w / zoom), height: Math.ceil(h / zoom), css: zoom / ratio };
}

let ready: Promise<RunScene> | undefined;

/** Crée le jeu au premier appel ; `parent` doit déjà être visible. */
export function openStage(parent: HTMLElement): Promise<RunScene> {
  ready ??= new Promise((resolve) => {
    const size = measure(parent);
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: size.width,
      height: size.height,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: '#7ec8f0',
      banner: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE, zoom: size.css },
      scene: new RunScene(resolve),
    });
    new ResizeObserver(() => {
      if (!parent.clientWidth) return;
      const next = measure(parent);
      game.scale.setZoom(next.css);
      game.scale.resize(next.width, next.height);
    }).observe(parent);
  });
  return ready;
}
