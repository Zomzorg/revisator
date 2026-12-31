import Phaser from 'phaser';
import * as art from './sprites';

const FEET = 1;
const SHOE_GAP = 11;
const RUN_SPEED = 45;

/** Le décor et les animations. Ne connaît ni les questions ni les règles. */
export class RunScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Sprite;
  private monster!: Phaser.GameObjects.Container;
  private ghost!: Phaser.GameObjects.Container;
  private shield!: Phaser.GameObjects.Image;
  private flag!: Phaser.GameObjects.Image;
  private ground!: Phaser.GameObjects.TileSprite;
  private hills!: Phaser.GameObjects.TileSprite;
  private clouds!: Phaser.GameObjects.TileSprite;
  private bushes!: Phaser.GameObjects.TileSprite;
  private heroId: art.HeroId = 'girl';
  /** Vitesse du décor en px/s ; négative pendant le recul. */
  private speed = 0;
  private countdown?: { elapsed: number; duration: number; approach: boolean; tick(left: number): void; done(): void };

  constructor(private readonly onReady: (scene: RunScene) => void) {
    super('run');
  }

  create() {
    const add = (key: string, el: HTMLCanvasElement) => this.textures.addCanvas(key, el);
    for (const id of ['girl', 'boy'] as const) {
      for (const pose of art.POSES) add(`${id}-${pose}`, art.drawHero(id, pose));
      this.anims.create({
        key: `${id}-run`,
        frames: ['run0', 'run1', 'run2', 'run3'].map((pose) => ({ key: `${id}-${pose}` })),
        frameRate: 9,
        repeat: -1,
      });
    }
    art.SHOE_COLORS.forEach((_, i) => add(`shoe-${i}`, art.drawShoe(i)));
    add('ground', art.drawGround());
    add('hills', art.drawHills());
    add('clouds', art.drawClouds());
    add('bushes', art.drawBushes());
    add('flag', art.drawFlag());
    add('shield', art.drawShield());

    const strip = (key: string) => {
      const { width, height } = this.textures.get(key).getSourceImage();
      return this.add.tileSprite(0, 0, width, height, key).setOrigin(0, 0);
    };
    this.clouds = strip('clouds');
    this.hills = strip('hills');
    this.bushes = strip('bushes');
    this.ground = strip('ground');
    this.flag = this.add.image(0, 0, 'flag').setOrigin(0, 1).setVisible(false);
    this.ghost = this.makeShoes();
    this.monster = this.makeShoes();
    this.hero = this.add.sprite(0, 0, 'girl-idle');
    this.shield = this.add.image(0, 0, 'shield').setVisible(false);

    this.layout();
    this.scale.on('resize', () => this.layout());
    this.onReady(this);
  }

  /** Deux chaussures qui tapent du pied à tour de rôle. */
  private makeShoes() {
    const shoes = [SHOE_GAP, 0].map((x) => this.add.image(x, 0, 'shoe-0').setOrigin(0.5, 1));
    shoes.forEach((shoe, i) =>
      this.tweens.add({ targets: shoe, y: -6, duration: 170, yoyo: true, repeat: -1, repeatDelay: 340, delay: i * 340, ease: 'Quad.out' }),
    );
    return this.add.container(0, 0, shoes).setVisible(false);
  }

  private dress(shoes: Phaser.GameObjects.Container, variant: number) {
    shoes.each((shoe: Phaser.GameObjects.Image) => shoe.setTexture(`shoe-${variant}`));
  }

  private get groundY() {
    return this.scale.height - art.GROUND_H + 2;
  }
  private get homeX() {
    return Math.round(Math.min(this.scale.width * 0.27, 120));
  }
  private get homeY() {
    return this.groundY - art.HERO_H / 2 + FEET;
  }

  private layout() {
    const { width, height } = this.scale;
    const top = height - art.GROUND_H;
    this.clouds.setPosition(0, Math.max(0, top - 122)).setSize(width, this.clouds.height);
    this.hills.setPosition(0, top - this.hills.height).setSize(width, this.hills.height);
    this.bushes.setPosition(0, top - this.bushes.height).setSize(width, this.bushes.height);
    this.ground.setPosition(0, top).setSize(width, this.ground.height);
    this.hero.setPosition(this.homeX, this.homeY);
    this.shield.setPosition(this.homeX, this.homeY + 5);
    for (const shoes of [this.monster, this.ghost]) shoes.y = this.groundY;
    this.flag.y = this.groundY;
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 100);
    const move = (this.speed * dt) / 1000;
    this.ground.tilePositionX += move;
    this.bushes.tilePositionX += move * 0.6;
    this.hills.tilePositionX += move * 0.25;
    this.clouds.tilePositionX += move * 0.08 + dt * 0.002;

    const c = this.countdown;
    if (!c) return;
    c.elapsed += dt;
    const progress = Math.min(1, c.elapsed / c.duration);
    if (c.approach) this.monster.x = Phaser.Math.Linear(this.scale.width + 14, this.homeX + 34, progress);
    c.tick(1 - progress);
    if (progress === 1) {
      this.countdown = undefined;
      c.done();
    }
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }
  private wait(ms: number) {
    return new Promise<void>((resolve) => this.time.delayedCall(ms, resolve));
  }
  private pose(pose: art.Pose) {
    this.hero.anims.stop();
    this.hero.setTexture(`${this.heroId}-${pose}`);
  }
  private run(speed = RUN_SPEED) {
    this.speed = speed;
    this.hero.play(`${this.heroId}-run`, true);
    this.hero.anims.timeScale = speed > RUN_SPEED ? 1.6 : 1;
  }

  reset(heroId: art.HeroId) {
    this.heroId = heroId;
    this.hero.setAngle(0).setVisible(true).setDepth(0);
    for (const o of [this.monster, this.ghost, this.flag, this.shield]) o.setVisible(false);
    this.layout();
    this.run();
  }

  /** Le monstre s'approche et arrive au contact quand le temps est écoulé. */
  approach(variant: number, ms: number, tick: (left: number) => void): Promise<void> {
    this.run();
    this.dress(this.monster, variant);
    this.monster.setAngle(0).setVisible(true).setPosition(this.scale.width + 14, this.groundY);
    return this.startCountdown(ms, true, tick);
  }

  private startCountdown(duration: number, approach: boolean, tick: (left: number) => void) {
    return new Promise<void>((done) => {
      this.countdown = { elapsed: 0, duration, approach, tick, done };
    });
  }
  stopCountdown() {
    this.countdown = undefined;
  }

  private async rush(gap: number) {
    const distance = this.monster.x - (this.homeX + gap);
    if (distance > 1) await this.tween({ targets: this.monster, x: this.homeX + gap, duration: Math.min(450, distance * 5) });
  }

  async jumpOver() {
    this.shield.setVisible(false);
    this.run(RUN_SPEED * 3);
    await this.rush(34);
    this.pose('jump');
    this.tweens.add({ targets: this.hero, y: this.homeY - 44, duration: 310, yoyo: true, ease: 'Quad.out' });
    await this.tween({ targets: this.monster, x: this.homeX - 46, duration: 620 });
    this.run(RUN_SPEED * 2);
    await this.tween({ targets: this.monster, x: -40, duration: Math.max(80, (this.homeX - 6) * 5) });
    this.monster.setVisible(false);
  }

  /** Accroupi sous le bouclier : le monstre rebondit dessus pendant la 2e chance. */
  async raiseShield(ms: number, tick: (left: number) => void) {
    this.speed = 0;
    this.pose('crouch');
    this.shield.setVisible(true).setScale(0.2);
    this.tweens.add({ targets: this.shield, scale: 1, duration: 260, ease: 'Back.out' });
    await this.rush(38);
    this.tweens.add({ targets: this.monster, x: this.homeX + 48, duration: 240, yoyo: true, repeat: Math.floor(ms / 480) - 1 });
    return this.startCountdown(ms, false, tick);
  }

  /** Coup de chaussure : vol plané arrière, et retour au monstre précédent s'il y en a un. */
  async kicked(backToVariant: number | null, onImpact: () => void) {
    this.tweens.killTweensOf(this.monster);
    this.shield.setVisible(false);
    this.speed = 0;
    await this.rush(24);
    await this.tween({ targets: this.monster, angle: 25, x: this.homeX + 16, duration: 110, yoyo: true });
    onImpact();
    this.cameras.main.shake(160, 0.012);
    this.pose('hurt');

    const flight = 1300;
    this.speed = -RUN_SPEED * 3.5;
    this.tweens.add({ targets: this.monster, x: this.scale.width + 40, duration: flight * 0.7 });
    if (backToVariant !== null) {
      this.dress(this.ghost, backToVariant);
      this.ghost.setVisible(true).setPosition(-40, this.groundY);
      this.tweens.add({ targets: this.ghost, x: this.scale.width + 40, duration: flight * 0.8, delay: flight * 0.15 });
    }
    this.tweens.add({ targets: this.hero, y: this.homeY - 48, duration: flight / 2, yoyo: true, ease: 'Quad.out' });
    await this.tween({ targets: this.hero, angle: -1080, duration: flight });
    this.speed = 0;
    this.monster.setVisible(false);
    this.ghost.setVisible(false);
    this.hero.setAngle(-90).setY(this.homeY + 11);
    await this.wait(1500);
    this.hero.setAngle(0).setY(this.homeY);
  }

  async finish() {
    this.run(RUN_SPEED * 2);
    this.flag.setVisible(true).setX(this.scale.width + 10);
    await this.tween({ targets: this.flag, x: this.homeX + 26, duration: 1500 });
    this.speed = 0;
    this.pose('jump');
    await this.tween({ targets: this.hero, y: this.homeY - 26, duration: 230, yoyo: true, repeat: 2, ease: 'Quad.out' });
    this.pose('idle');
  }

  async fall() {
    this.pose('hurt');
    await this.tween({ targets: this.hero, y: this.homeY - 40, duration: 350, ease: 'Quad.out' });
    await this.tween({ targets: this.hero, y: this.scale.height + 40, duration: 550, ease: 'Quad.in' });
    this.hero.setVisible(false);
  }
}
