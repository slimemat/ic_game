import Phaser from "phaser";
import AudioManager from "../managers/AudioManager";

import connectAudio from "../../assets/audio/connect.mp3";
import errorAudio from "../../assets/audio/error.mp3";
import winAudio from "../../assets/audio/success_guitar.mp3";
import stampAudio from "../../assets/audio/stamp.mp3";
import replySfxAudio from "../../assets/audio/reply_sfx.mp3";
import scene1Clean from "../../assets/images/scene1_clean.png";
import scene1CleanNight from "../../assets/images/scene1_clean_night.png";
import defaultCloudSprite from "../../assets/images/cloud.png";

const DEPTH_CLOUDS = -11;
const DEPTH_BACKGROUND = -10;
const DEPTH_DIMMER = -9;
const BG_DIM_ALPHA = 0.22;
const SKY_COLOR = "#87ceeb";
const NIGHT_SKY_COLOR = "#101820";

const CLOUD_CONFIG = {
  count: 3,
  baseSpeed: 4,
  alpha: 0.6,
  minScale: 0.9,
  maxScale: 3.1,
};

/**
 * Cena de fundo do Detetive de Charadas:
 * Mantém o mesmo cenário pixel art do escritório e céu animado (dia/noite)
 * dos demais mini-jogos, deixando a grade lógica e as pistas na camada Vue
 * para máxima nitidez, acessibilidade e responsividade mobile.
 */
export default class CharadeGameScene extends Phaser.Scene {
  constructor(onReady) {
    super("CharadeGameScene");
    this.onReady = onReady;
    this.nightTheme = false;
    this.clouds = [];
    this.sceneObjects = [];
    this.isShutdown = false;
  }

  preload() {
    this.load.image("scene1_clean", scene1Clean);
    this.load.image("scene1_clean_night", scene1CleanNight);
    this.load.image("cloud_sprite", defaultCloudSprite);
    this.load.audio("connect", connectAudio);
    this.load.audio("error", errorAudio);
    this.load.audio("win", winAudio);
    this.load.audio("stamp", stampAudio);
    this.load.audio("reply_sfx", replySfxAudio);
  }

  create() {
    this.isShutdown = false;
    AudioManager.init(this);
    this.nightTheme = Boolean(this.registry.get("nightTheme"));

    this.scale.on("resize", this.onResize, this);
    this.events.once("shutdown", this.onShutdown, this);

    this.renderBackdrop();

    if (this.onReady) {
      this.onReady(this);
    }
  }

  update(_time, delta) {
    if (this.isShutdown || !this.clouds.length) return;
    const width = this.scale.width;
    const dt = delta / 1000;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.displayWidth / 2 > width + 20) {
        cloud.x = -cloud.displayWidth / 2 - 20;
      }
    }
  }

  onResize(gameSize) {
    if (this.isShutdown) return;
    this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
    this.renderBackdrop();
  }

  onShutdown() {
    this.isShutdown = true;
    this.scale.off("resize", this.onResize, this);
    this.clearBackdrop();
  }

  setNightTheme(isNight) {
    const next = Boolean(isNight);
    if (this.nightTheme === next && this.sceneObjects.length > 0) return;
    this.nightTheme = next;
    this.renderBackdrop();
  }

  clearBackdrop() {
    this.sceneObjects.forEach((obj) => obj.destroy());
    this.sceneObjects = [];
    this.clouds = [];
  }

  renderBackdrop() {
    if (this.isShutdown) return;
    this.clearBackdrop();

    const { width, height } = this.scale;
    const isNight = this.nightTheme;
    const bgKey = isNight ? "scene1_clean_night" : "scene1_clean";

    this.cameras.main.setBackgroundColor(isNight ? NIGHT_SKY_COLOR : SKY_COLOR);

    if (this.textures.exists(bgKey)) {
      this.textures.get(bgKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

    if (this.textures.exists("cloud_sprite")) {
      const cloudTex = this.textures.get("cloud_sprite");
      cloudTex.setFilter(Phaser.Textures.FilterMode.NEAREST);

      for (let i = 0; i < CLOUD_CONFIG.count; i++) {
        const cx = (width / CLOUD_CONFIG.count) * i + width * 0.15;
        const cy = height * (0.14 + (i % 2) * 0.12);
        const scale =
          CLOUD_CONFIG.minScale +
          (i / CLOUD_CONFIG.count) *
            (CLOUD_CONFIG.maxScale - CLOUD_CONFIG.minScale);

        const cloud = this.add
          .image(cx, cy, "cloud_sprite")
          .setDepth(DEPTH_CLOUDS)
          .setAlpha(isNight ? 0.35 : CLOUD_CONFIG.alpha)
          .setScale(scale);

        if (isNight) {
          cloud.setTint(0xc7d2fe);
        }

        cloud.speed = CLOUD_CONFIG.baseSpeed * (1 + i * 0.35);
        this.clouds.push(cloud);
        this.sceneObjects.push(cloud);
      }
    }

    if (this.textures.exists(bgKey)) {
      const bg = this.add
        .image(width / 2, height / 2, bgKey)
        .setDepth(DEPTH_BACKGROUND);
      bg.setScale(Math.max(width / bg.width, height / bg.height));
      this.sceneObjects.push(bg);
    }

    const dimmer = this.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, BG_DIM_ALPHA)
      .setDepth(DEPTH_DIMMER);
    this.sceneObjects.push(dimmer);
  }
}
