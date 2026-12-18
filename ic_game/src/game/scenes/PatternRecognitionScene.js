import Phaser from "phaser";
import { LEVEL_CONFIGS, COLOR_SYMBOLS } from "../data/PatternRecognitionLevels";
import {
  AnswerSlot,
  AnswerStatus,
  NO_ANSWER,
  TrayArrangement,
  evaluateAnswer,
  findTraySlotAt,
  isOverSlot,
  prepareLevelConfig,
} from "../logic/PatternRecognitionRules";
import {
  computeColumns,
  computeGridPositions,
  getCellWidth,
  getCompactCellWidth,
} from "../utils/gridLayout";
import { assetKey, getThemeForLevel } from "../utils/patternTheme";
import AudioManager from "../managers/AudioManager";
import i18n from "../../i18n";

import connectAudio from "../../assets/audio/connect.mp3";
import errorAudio from "../../assets/audio/error.mp3";
import winAudio from "../../assets/audio/success_guitar.mp3";
import swipeAudio from "../../assets/audio/swipe.mp3";
import stampAudio from "../../assets/audio/stamp.mp3";
import scene1Clean from "../../assets/images/scene1_clean.png";
import scene1CleanNight from "../../assets/images/scene1_clean_night.png";
import defaultCloudSprite from "../../assets/images/cloud.png";

const t = i18n.global.t;

const MAX_OPTIONS_PER_ROW = 5;
const COMPACT_WIDTH_BREAKPOINT = 540;
const COMPACT_MAX_PER_ROW = 3;
const HIT_AREA_SCALE = 1.35;
const DRAG_SCALE = 1.15;
const DEPTH_CLOUDS = -11;
const DEPTH_BACKGROUND = -10;
const DEPTH_DIMMER = -9;
const DEPTH_DRAGGING = 10;
const MOVE_MS = 160;
const SVG_TEXTURE_SIZE = 128;
const SPRITE_TYPES = ["rotation", "color"];

const SKY_COLOR = "#87ceeb";
const BG_DIM_ALPHA = 0.2;

const CLOUD_CONFIG = {
  count: 3,
  baseSpeed: 4,
  alpha: 0.6,
  minScale: 0.9,
  maxScale: 3.1,
};

const POST_IT_BG = 0xfef9c3;
const POST_IT_TAPE = 0xfde047;
const POST_IT_BORDER = 0xeab308;

const WHITE_POST_IT_BG = 0xf8fafc;
const WHITE_POST_IT_TAPE = 0xe2e8f0;
const WHITE_POST_IT_BORDER = 0xcbd5e1;

const FONT_MAIN = '"Space Grotesk", system-ui, -apple-system, sans-serif';

/**
 * Cena principal do jogo de Reconhecimento de Padrões.
 */
export default class PatternRecognitionScene extends Phaser.Scene {
  /**
   * @param {Function} onWinCallback Callback executado ao acertar a resposta.
   * @param {Function} onErrorCallback Callback executado em caso de erro na resposta.
   * @param {Function} [onSlotChangeCallback] Callback executado quando o estado do slot muda.
   * @param {Function} [onStepChangeCallback] Callback executado ao avançar sub-etapas de transformação.
   */
  constructor(
    onWinCallback,
    onErrorCallback,
    onSlotChangeCallback,
    onStepChangeCallback,
  ) {
    super("PatternRecognitionScene");
    this.onWinCallback = onWinCallback;
    this.onErrorCallback = onErrorCallback;
    this.onSlotChangeCallback = onSlotChangeCallback;
    this.onStepChangeCallback = onStepChangeCallback;

    this.slot = new AnswerSlot();
    this.tray = new TrayArrangement();
    this.currentStepIndex = 0;
    this.levelObjects = [];
    this.taskObjects = [];
    this.options = [];
    this.traySlots = [];
    this.clouds = [];
    this.slotInfo = null;
    this.slotHot = false;
    this.hoveredTrayIndex = NO_ANSWER;
    this.isDragging = false;
    this.isSolved = false;
    this.isTransitioning = false;

    this.theme = null;
    this.music = null;
    this.loadToken = 0;
    this.attemptedAssets = new Set();
    this.isShutdown = false;
    this.isInputLocked = false;

    this.handlePause = () => this.music?.pause();
    this.handleResume = () => this.music?.resume();
  }

  // --- LIFECYCLE ---------------------------------------------------------

  preload() {
    this.load.image("scene1_clean", scene1Clean);
    this.load.image("scene1_clean_night", scene1CleanNight);
    this.load.image("cloud_sprite", defaultCloudSprite);
    this.load.audio("connect", connectAudio);
    this.load.audio("error", errorAudio);
    this.load.audio("win", winAudio);
    this.load.audio("swipe", swipeAudio);
    this.load.audio("stamp", stampAudio);

    // Formas geométricas para fases de rotação e transformação
    const SHAPE_NAMES = [
      "triangle",
      "arrow",
      "t_shape",
      "l_shape",
      "chevron",
      "semicircle",
      "wedge",
      "pointer",
      "split_square",
      "split_circle",
      "split_shield",
      "split_diamond",
      "split_triangle",
    ];
    SHAPE_NAMES.forEach((shape) => {
      this.load.svg(
        `shape-${shape}`,
        `assets/pattern/placeholder/${shape}.svg`,
        {
          width: SVG_TEXTURE_SIZE,
          height: SVG_TEXTURE_SIZE,
        },
      );
    });
  }

  create() {
    this.isShutdown = false;
    AudioManager.init(this);
    this.setInputLocked(Boolean(this.registry.get("inputLocked")));

    // Permite distinguir um toque rápido (auto-drag) de um arraste manual
    this.input.dragDistanceThreshold = 10;

    this.input.on("dragstart", this.onDragStart, this);
    this.input.on("drag", this.onDrag, this);
    this.input.on("dragend", this.onDragEnd, this);
    this.scale.on("resize", this.onResize, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.handlePause);
    this.events.on(Phaser.Scenes.Events.RESUME, this.handleResume);
    this.events.once("shutdown", this.onShutdown, this);

    this.initClouds();
    this.loadLevel();
  }

  /**
   * Atualiza continuamente o deslocamento das nuvens no céu exterior.
   * @param {number} time
   * @param {number} delta
   */
  update(time, delta) {
    if (this.isShutdown || !this.clouds.length) return;
    const { width, height } = this.scale;
    const deltaSeconds = delta / 1000;

    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      cloud.x += cloud.speed * deltaSeconds;

      if (cloud.x > width + cloud.displayWidth) {
        cloud.x = -cloud.displayWidth;
        cloud.y = Phaser.Math.Between(height * 0.04, height * 0.26);
        cloud.speed =
          CLOUD_CONFIG.baseSpeed * Phaser.Math.FloatBetween(0.7, 1.4);
      }
    }
  }

  onShutdown() {
    this.isShutdown = true;
    this.input.off("dragstart", this.onDragStart, this);
    this.input.off("drag", this.onDrag, this);
    this.input.off("dragend", this.onDragEnd, this);
    this.scale.off("resize", this.onResize, this);
    this.events.off(Phaser.Scenes.Events.PAUSE, this.handlePause);
    this.events.off(Phaser.Scenes.Events.RESUME, this.handleResume);
    this.stopMusic();
    this.destroyClouds();
    this.destroyLevelObjects();
  }

  // --- ESTADO DO NÍVEL ---------------------------------------------------

  /**
   * Determina se o cenário deve ser renderizado no modo noturno.
   * Apenas a Etapa 2 (fases 11 a 20) pode ser noturna conforme a escolha do jogador.
   * @returns {boolean}
   */
  isNightMode() {
    const level = this.registry.get("level") ?? 1;
    if (level <= 10 || level > 20) return false;
    const stage2TimeOfDay = this.registry.get("stage2TimeOfDay") ?? "night";
    return stage2TimeOfDay !== "day";
  }

  loadLevel({ animateIn = false } = {}) {
    const level = this.registry.get("level") ?? 1;
    const registryLevelData = this.registry.get("levelData");
    const rawConfig =
      LEVEL_CONFIGS[Math.min(level - 1, LEVEL_CONFIGS.length - 1)];
    this.levelData = registryLevelData || prepareLevelConfig(rawConfig);
    this.currentStepIndex = 0;
    this.slot.clear();
    this.tray.reset(this.levelData.answerOptions.length);
    this.isDragging = false;
    this.isSolved = false;
    this.onSlotChangeCallback?.({ isSlotFilled: false, isInteracting: false });
    this.onStepChangeCallback?.({ stepIndex: 0, completedStep: 0 });

    this.theme = getThemeForLevel(level);

    const isNight = this.isNightMode();
    const currentBgColor = isNight
      ? this.theme.backgroundColor || "#101820"
      : SKY_COLOR;
    this.cameras.main.setBackgroundColor(currentBgColor);

    const token = ++this.loadToken;
    this.ensureThemeAssets(this.theme, () => {
      if (token !== this.loadToken || this.isShutdown) return;
      this.applyMusic();
      this.renderLevel({ animateIn });
    });
  }

  resetLevel({ animateIn = false } = {}) {
    this.loadLevel({ animateIn });
  }

  /**
   * @param {Phaser.Structs.Size} gameSize
   */
  onResize(gameSize) {
    this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
    this.isDragging = false;
    this.initClouds();
    this.renderLevel({ animateIn: false });
  }

  // --- NUVENS EM MOVIMENTO -----------------------------------------------

  /**
   * Inicializa o pool de nuvens posicionadas no céu exterior.
   */
  initClouds() {
    this.destroyClouds();
    const { width, height } = this.scale;
    const isNight = this.isNightMode();

    if (this.textures.exists("cloud_sprite")) {
      this.textures
        .get("cloud_sprite")
        ?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

    for (let i = 0; i < CLOUD_CONFIG.count; i++) {
      const x = Phaser.Math.Between(-50, width);
      const y = Phaser.Math.Between(height * 0.04, height * 0.26);
      const cloud = this.add.image(x, y, "cloud_sprite");
      const scale = Phaser.Math.FloatBetween(
        CLOUD_CONFIG.minScale,
        CLOUD_CONFIG.maxScale,
      );

      cloud.setScale(scale);
      cloud.setAlpha(isNight ? 0.35 : CLOUD_CONFIG.alpha);
      if (isNight) {
        cloud.setTint(0xc7d2fe);
      }
      cloud.setDepth(DEPTH_CLOUDS);
      cloud.speed = CLOUD_CONFIG.baseSpeed * Phaser.Math.FloatBetween(0.7, 1.4);

      this.clouds.push(cloud);
    }
  }

  destroyClouds() {
    this.clouds.forEach((cloud) => cloud.destroy());
    this.clouds = [];
  }

  // --- TEMA E ASSETS -----------------------------------------------------

  /**
   * @param {Object} theme
   * @param {Function} onReady
   */
  ensureThemeAssets(theme, onReady) {
    const queued = this.queueThemeAssets(theme);
    if (queued === 0) {
      onReady();
      return;
    }
    this.load.once(Phaser.Loader.Events.COMPLETE, onReady);
    this.load.start();
  }

  /**
   * @param {Object} theme
   * @returns {number} Itens na fila.
   */
  queueThemeAssets(theme) {
    let queued = 0;

    const enqueue = (key, alreadyLoaded, addToLoader) => {
      if (alreadyLoaded || this.attemptedAssets.has(key)) return;
      this.attemptedAssets.add(key);
      addToLoader();
      queued++;
    };

    const addTexture = (key, url) => {
      if (/\.svg(\?.*)?$/i.test(url)) {
        this.load.svg(key, url, {
          width: SVG_TEXTURE_SIZE,
          height: SVG_TEXTURE_SIZE,
        });
      } else {
        this.load.image(key, url);
      }
    };

    if (theme.backgroundImage) {
      const key = assetKey(theme.id, "bg");
      enqueue(key, this.textures.exists(key), () =>
        addTexture(key, theme.backgroundImage),
      );
    }

    SPRITE_TYPES.forEach((type) => {
      const url = theme.dragSprites[type];
      if (!url) return;
      const key = assetKey(theme.id, `sprite-${type}`);
      enqueue(key, this.textures.exists(key), () => addTexture(key, url));
    });

    if (theme.music) {
      const key = assetKey(theme.id, "music");
      enqueue(key, this.cache.audio.exists(key), () =>
        this.load.audio(key, theme.music.url),
      );
    }

    return queued;
  }

  applyMusic() {
    const { id, music } = this.theme;
    const key = assetKey(id, "music");

    if (this.music && this.music.key !== key) this.stopMusic();
    if (!music || !this.cache.audio.exists(key)) return;

    if (!this.music) {
      this.music = this.sound.add(key, {
        loop: true,
        volume: music.volume * AudioManager.globalVolume,
      });
    }
    if (!this.music.isPlaying) this.music.play();
  }

  stopMusic() {
    if (!this.music) return;
    this.music.stop();
    this.music.destroy();
    this.music = null;
  }

  /**
   * @returns {string|null}
   */
  getDragSpriteKey() {
    const key = assetKey(this.theme.id, `sprite-${this.levelData.type}`);
    return this.textures.exists(key) ? key : null;
  }

  // --- RENDER ------------------------------------------------------------

  /**
   * @template T
   * @param {T} gameObject
   * @returns {T}
   */
  track(gameObject) {
    this.levelObjects.push(gameObject);
    return gameObject;
  }

  /**
   * Rastreia objetos específicos da tarefa atual (para swipe e animação de entrada).
   * @template T
   * @param {T} gameObject
   * @returns {T}
   */
  trackTask(gameObject) {
    this.taskObjects.push(gameObject);
    this.track(gameObject);
    return gameObject;
  }

  destroyLevelObjects() {
    this.levelObjects.forEach((obj) => {
      this.tweens.killTweensOf(obj);
      obj.destroy();
    });
    this.levelObjects = [];
    this.taskObjects = [];
    this.options = [];
    this.traySlots = [];
    this.slotInfo = null;
    this.slotHot = false;
    this.hoveredTrayIndex = NO_ANSWER;
  }

  /**
   * Cria e anima o carimbo visual "APROVADO" que bate rápido sobre a tarefa.
   * @param {number} x
   * @param {number} y
   * @returns {Phaser.GameObjects.Container}
   */
  showApprovedStamp(x, y) {
    const stampContainer = this.add.container(x, y);
    stampContainer.setDepth(25);
    stampContainer.setAngle(-8);

    const stampW = 204;
    const stampH = 56;

    // Borda externa do carimbo
    const border = this.add.graphics();
    border.lineStyle(3.5, 0x10b981, 0.95);
    border.strokeRoundedRect(-stampW / 2, -stampH / 2, stampW, stampH, 8);

    // Borda interna dupla
    const innerBorder = this.add.graphics();
    innerBorder.lineStyle(1.5, 0x10b981, 0.7);
    innerBorder.strokeRoundedRect(
      -stampW / 2 + 5,
      -stampH / 2 + 5,
      stampW - 10,
      stampH - 10,
      5,
    );

    // Texto APROVADO
    const text = this.add
      .text(0, 0, "★ APROVADO ★", {
        fontSize: "20px",
        fontFamily: FONT_MAIN,
        fontStyle: "bold",
        fill: "#10b981",
        stroke: "#064e3b",
        strokeThickness: 1,
      })
      .setOrigin(0.5);

    stampContainer.add([border, innerBorder, text]);
    stampContainer.setScale(2.5);
    stampContainer.setAlpha(0);

    this.trackTask(stampContainer);

    this.tweens.add({
      targets: stampContainer,
      scale: 1,
      alpha: 1,
      duration: 140,
      ease: "Back.easeOut",
      easeParams: [1.7],
      onComplete: () => {
        this.cameras.main.shake(70, 0.0035);
      },
    });

    return stampContainer;
  }

  /**
   * Efeito de transição física: arrasta a tarefa concluída para a esquerda para abrir espaço.
   * @param {Function} onComplete
   */
  swipeAwayCurrentTask(onComplete) {
    AudioManager.play("swipe", { volume: 0.65 });
    const { width } = this.scale;
    const shiftX = width + 140;

    this.tweens.add({
      targets: this.taskObjects,
      x: `-=${shiftX}`,
      alpha: 0,
      duration: 240,
      ease: "Cubic.easeIn",
      onComplete: () => {
        this.destroyLevelObjects();
        onComplete?.();
      },
    });
  }

  renderLevel({ animateIn = false } = {}) {
    this.destroyLevelObjects();

    const { width, height } = this.scale;
    const baseSize = Math.min(width, height);
    this.boardLayout = this.computeBoardLayout(width, height, baseSize);

    this.drawBackground(width, height);
    this.drawSequence(width, height, baseSize);
    this.drawSlot(width, height, baseSize);
    this.drawOptions(width, height, baseSize);
    this.drawConfirmButton(width, height, baseSize);

    if (animateIn && this.taskObjects.length > 0) {
      const shiftX = width + 140;
      this.isTransitioning = true;
      this.taskObjects.forEach((obj) => {
        obj.x += shiftX;
        obj.setAlpha(0);
      });

      this.tweens.add({
        targets: this.taskObjects,
        x: `-=${shiftX}`,
        alpha: 1,
        duration: 260,
        ease: "Cubic.easeOut",
        onComplete: () => {
          this.isTransitioning = false;
        },
      });
    }
  }

  drawBackground(width, height) {
    const isNight = this.isNightMode();
    const bgKey = isNight ? "scene1_clean_night" : "scene1_clean";
    let bgRendered = false;

    if (this.textures.exists(bgKey)) {
      const texture = this.textures.get(bgKey);
      if (texture) {
        texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
      const image = this.track(
        this.add.image(width / 2, height / 2, bgKey).setDepth(DEPTH_BACKGROUND),
      );
      image.setScale(Math.max(width / image.width, height / image.height));
      bgRendered = true;
    } else {
      const key = assetKey(this.theme.id, "bg");
      if (this.theme.backgroundImage && this.textures.exists(key)) {
        this.textures.get(key)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
        const image = this.track(
          this.add.image(width / 2, height / 2, key).setDepth(DEPTH_BACKGROUND),
        );
        image.setScale(Math.max(width / image.width, height / image.height));
        bgRendered = true;
      }
    }

    if (bgRendered && BG_DIM_ALPHA > 0) {
      this.track(
        this.add
          .rectangle(
            width / 2,
            height / 2,
            width,
            height,
            0x000000,
            BG_DIM_ALPHA,
          )
          .setDepth(DEPTH_DIMMER),
      );
    }

    // Camadas de céu atrás das nuvens (-11) e das janelas do escritório (-10)
    this.duskSunsetOverlay = this.track(
      this.add
        .rectangle(width / 2, height / 2, width, height, 0xf97316, 0)
        .setDepth(DEPTH_CLOUDS - 0.2),
    );
    this.duskTwilightOverlay = this.track(
      this.add
        .rectangle(width / 2, height / 2, width, height, 0x1e1b4b, 0)
        .setDepth(DEPTH_CLOUDS - 0.1),
    );
    // Sutil escurecimento interno da sala apenas no entardecer final
    this.duskRoomOverlay = this.track(
      this.add
        .rectangle(width / 2, height / 2, width, height, 0x0f172a, 0)
        .setDepth(DEPTH_DIMMER + 0.1),
    );
    this.setDuskProgress(this.registry.get("duskProgress") ?? 0, {
      immediate: true,
    });
  }

  /**
   * Atualiza gradualmente a tonalidade do céu nas janelas durante a Etapa 2:
   * 0.0 (azul claro) -> 0.5 (pôr do sol alaranjado) -> 1.0 (entardecer ~18:00).
   */
  setDuskProgress(progress, { immediate = false } = {}) {
    const p = Phaser.Math.Clamp(Number(progress) || 0, 0, 1);
    const sunsetAlpha =
      p <= 0.5 ? (p / 0.5) * 0.85 : 0.85 - ((p - 0.5) / 0.5) * 0.55;
    const twilightAlpha = p <= 0.35 ? 0 : ((p - 0.35) / 0.65) * 0.88;
    const roomAlpha = p <= 0.6 ? 0 : ((p - 0.6) / 0.4) * 0.16;

    if (Array.isArray(this.clouds)) {
      this.clouds.forEach((cloud) => {
        if (!cloud || cloud.scene !== this) return;
        if (p < 0.25) {
          cloud.clearTint();
        } else if (p < 0.72) {
          cloud.setTint(0xfed7aa);
        } else {
          cloud.setTint(0xc7d2fe);
        }
      });
    }

    if (
      !this.duskSunsetOverlay ||
      !this.duskTwilightOverlay ||
      !this.duskRoomOverlay
    ) {
      return;
    }

    if (immediate || !this.tweens) {
      this.duskSunsetOverlay.setAlpha(sunsetAlpha);
      this.duskTwilightOverlay.setAlpha(twilightAlpha);
      this.duskRoomOverlay.setAlpha(roomAlpha);
      return;
    }

    this.tweens.killTweensOf([
      this.duskSunsetOverlay,
      this.duskTwilightOverlay,
      this.duskRoomOverlay,
    ]);
    this.tweens.add({
      targets: this.duskSunsetOverlay,
      alpha: sunsetAlpha,
      duration: 750,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: this.duskTwilightOverlay,
      alpha: twilightAlpha,
      duration: 750,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: this.duskRoomOverlay,
      alpha: roomAlpha,
      duration: 750,
      ease: "Sine.easeInOut",
    });
  }

  getActiveStep() {
    if (!Array.isArray(this.levelData?.steps)) return null;
    return this.levelData.steps[this.currentStepIndex] ?? null;
  }

  /**
   * Calcula dimensões e posições responsivas do tabuleiro para aproveitar a
   * largura e altura de telas mobile sem sobrepor HUD, microcopy ou botão Confirmar.
   */
  computeBoardLayout(width, height, baseSize) {
    const isCompact = width < COMPACT_WIDTH_BREAKPOINT;
    const padX = isCompact ? Math.min(20, width * 0.04) : null;
    const topSafeY = isCompact ? Math.max(height * 0.22, 132) : height * 0.24;
    const confirmBtnHeight = Math.max(46, baseSize * 0.12);
    const confirmBtnTop = height * 0.89 - confirmBtnHeight / 2;
    const bottomSafeY = Math.min(height * 0.79, confirmBtnTop - 16);
    const usableHeight = Math.max(180, bottomSafeY - topSafeY);

    const isTransformation =
      this.levelData?.type === "transformation" ||
      Boolean(this.levelData?.baseShape !== undefined);

    const activeStep = this.getActiveStep();
    const fullSeq = this.levelData?.fullSequence;
    const totalItems = Array.isArray(fullSeq)
      ? fullSeq.length
      : this.levelData?.sequence
        ? this.levelData.sequence.length + 1
        : 4;
    const missingIndex = Number.isInteger(activeStep?.missingIndex)
      ? activeStep.missingIndex
      : Number.isInteger(this.levelData?.missingIndex)
        ? this.levelData.missingIndex
        : totalItems - 1;

    let sequenceLayout;
    let seqZoneHeight;

    if (isTransformation) {
      seqZoneHeight = usableHeight * 0.42;
      const tileSize = Math.min(
        baseSize * (isCompact ? 0.24 : 0.19),
        width * (isCompact ? 0.28 : 0.24),
        seqZoneHeight * 0.85,
      );
      const slotSize = Math.min(
        tileSize * 1.08,
        width * (isCompact ? 0.3 : 0.26),
        seqZoneHeight * 0.9,
      );
      sequenceLayout = {
        rows: 1,
        totalItems: 2,
        missingIndex: 1,
        tileSize,
        slotSize,
        y: topSafeY + seqZoneHeight * 0.5,
        positions: [],
      };
    } else {
      const seqPadX = isCompact ? Math.min(12, width * 0.03) : null;
      const seqCols = totalItems;
      const seqRows = 1;
      const seqCellW = isCompact
        ? getCompactCellWidth(width, seqCols, seqPadX)
        : getCellWidth(width, seqCols);

      seqZoneHeight = usableHeight * 0.36;
      const maxTileFromWidth = seqCellW * 0.88;
      const maxTileFromHeight = seqZoneHeight * 0.85;
      const tileSize = Math.min(
        baseSize * (isCompact ? 0.24 : 0.185),
        maxTileFromWidth,
        maxTileFromHeight,
      );
      const slotSize = Math.min(tileSize * 1.06, seqCellW * 0.92);
      const seqStep = Math.min(seqCellW, tileSize * 1.14);
      const seqStartY = topSafeY + seqZoneHeight * 0.5;

      const positions = computeGridPositions({
        count: totalItems,
        columns: seqCols,
        width,
        startY: seqStartY,
        rowGap: 0,
        horizontalPadding: seqPadX,
        cellStep: seqStep,
      });

      sequenceLayout = {
        rows: seqRows,
        totalItems,
        missingIndex,
        tileSize,
        slotSize,
        positions,
      };
    }

    const optCount = this.levelData?.answerOptions?.length || 0;
    const optMaxPerRow = isCompact ? COMPACT_MAX_PER_ROW : MAX_OPTIONS_PER_ROW;
    const optCols = computeColumns(optCount, optMaxPerRow);
    const optRows = Math.ceil(optCount / Math.max(1, optCols));
    const optCellW = isCompact
      ? getCompactCellWidth(width, optCols, padX)
      : getCellWidth(width, optCols);

    const optZoneTop =
      topSafeY + seqZoneHeight + Math.max(12, usableHeight * 0.04);
    const optZoneHeight = Math.max(80, bottomSafeY - optZoneTop);
    const maxBoxFromWidth = optCellW * (isCompact ? 0.86 : 0.9);
    const maxBoxFromHeight =
      optZoneHeight / (optRows + 0.16 * Math.max(0, optRows - 1));
    const boxSize = Math.min(
      baseSize * (isCompact ? 0.24 : 0.18),
      maxBoxFromWidth,
      maxBoxFromHeight,
    );
    const optStep = Math.min(optCellW, boxSize * 1.16);
    const optRowGap = boxSize * 1.16;
    const optBlockHeight = boxSize + (optRows - 1) * optRowGap;
    const optStartY =
      optZoneTop +
      Math.max(boxSize / 2, (optZoneHeight - optBlockHeight) / 2 + boxSize / 2);

    const optPositions = computeGridPositions({
      count: optCount,
      columns: optCols,
      width,
      startY: optStartY,
      rowGap: optRowGap,
      horizontalPadding: padX,
      cellStep: optStep,
    });

    return {
      isCompact,
      sequence: sequenceLayout,
      options: {
        rows: optRows,
        columns: optCols,
        boxSize,
        positions: optPositions,
      },
    };
  }

  drawSequence(width, height, baseSize) {
    const isTransformation =
      this.levelData.type === "transformation" ||
      Boolean(this.levelData.baseShape !== undefined);
    const seqLayout =
      this.boardLayout?.sequence ||
      this.computeBoardLayout(width, height, baseSize).sequence;

    if (isTransformation) {
      const y = seqLayout.y;
      const tileSize = seqLayout.tileSize;
      const baseX = width * (this.boardLayout?.isCompact ? 0.3 : 0.35);
      const arrowX = width * 0.5;
      const activeStep = this.getActiveStep();
      const isChainedStep = this.currentStepIndex > 0;

      // Sombra e Post-it da Forma Base (ou Resultado da etapa anterior)
      this.trackTask(
        this.add.rectangle(
          baseX + 2,
          y + 3,
          tileSize,
          tileSize,
          0x000000,
          0.25,
        ),
      );

      this.basePostItBox = this.trackTask(
        this.add
          .rectangle(baseX, y, tileSize, tileSize, POST_IT_BG)
          .setStrokeStyle(
            isChainedStep ? 2.5 : 1.5,
            isChainedStep ? 0x10b981 : POST_IT_BORDER,
            isChainedStep ? 0.95 : 0.6,
          ),
      );

      const stripH = tileSize * 0.18;
      this.trackTask(
        this.add.rectangle(
          baseX,
          y - tileSize / 2 + stripH / 2,
          tileSize,
          stripH,
          isChainedStep ? 0x6ee7b7 : POST_IT_TAPE,
          0.85,
        ),
      );

      const baseValue = activeStep?.baseShape ??
        this.levelData.baseShape ?? {
          angle: 0,
          flipX: false,
          flipY: false,
        };
      this.trackTask(
        this.createShape(baseX, y + stripH * 0.2, baseValue, tileSize),
      );

      const baseLabelText = isChainedStep
        ? t("pattern.label_step_result", { step: this.currentStepIndex })
        : t("pattern.label_original");

      // Rótulo da forma original ou do resultado intermediário
      this.trackTask(
        this.add
          .text(baseX, y + tileSize / 2 + 10, baseLabelText, {
            fontFamily: FONT_MAIN,
            fontSize: `${Math.max(12, baseSize * 0.028)}px`,
            fill: isChainedStep ? "#34d399" : "#cbd5e1",
            stroke: "#0f172a",
            strokeThickness: 2.5,
            fontStyle: "bold",
          })
          .setOrigin(0.5, 0),
      );

      // Seta indicativa ➜
      this.trackTask(
        this.add
          .text(arrowX, y, "➜", {
            fontFamily: FONT_MAIN,
            fontSize: `${Math.max(26, baseSize * 0.065)}px`,
            fill: isChainedStep ? "#34d399" : "#38bdf8",
            stroke: "#0f172a",
            strokeThickness: 2,
            fontStyle: "bold",
          })
          .setOrigin(0.5),
      );
      return;
    }

    const { missingIndex, tileSize, positions, rows } = seqLayout;
    const items = Array.isArray(this.levelData.fullSequence)
      ? this.levelData.fullSequence
      : this.levelData.sequence;

    const steps = Array.isArray(this.levelData.steps)
      ? this.levelData.steps
      : [];
    const pendingStepMap = new Map();
    const solvedIndices = new Set();
    steps.forEach((step, idx) => {
      if (!Number.isInteger(step?.missingIndex)) return;
      if (idx < this.currentStepIndex) {
        solvedIndices.add(step.missingIndex);
      } else if (idx > this.currentStepIndex) {
        pendingStepMap.set(step.missingIndex, idx + 1);
      }
    });

    items.forEach((value, i) => {
      if (i === missingIndex) return;
      const pos = positions[i];
      if (!pos) return;
      const { x, y } = pos;

      if (pendingStepMap.has(i)) {
        const pendingSize = seqLayout.slotSize;
        this.trackTask(
          this.add.rectangle(
            x + 2,
            y + 3,
            pendingSize,
            pendingSize,
            0x000000,
            0.22,
          ),
        );
        this.trackTask(
          this.add
            .rectangle(
              x,
              y,
              pendingSize,
              pendingSize,
              this.theme.ui.slotBg,
              0.72,
            )
            .setStrokeStyle(1.5, this.theme.ui.slotBorder, 0.6),
        );
        this.trackTask(
          this.add
            .text(x, y, `?${pendingStepMap.get(i)}`, {
              fontFamily: FONT_MAIN,
              fontSize: `${Math.max(16, pendingSize * 0.34)}px`,
              fill: this.theme.text.hint,
              fontStyle: "bold",
            })
            .setOrigin(0.5)
            .setAlpha(0.65),
        );
        return;
      }

      const isStepSolved = solvedIndices.has(i);
      this.trackTask(
        this.add.rectangle(x + 2, y + 3, tileSize, tileSize, 0x000000, 0.25),
      );

      this.trackTask(
        this.add
          .rectangle(x, y, tileSize, tileSize, POST_IT_BG)
          .setStrokeStyle(
            isStepSolved ? 2.5 : 1.5,
            isStepSolved ? 0x10b981 : POST_IT_BORDER,
            isStepSolved ? 0.95 : 0.6,
          ),
      );

      const stripH = tileSize * 0.18;
      this.trackTask(
        this.add.rectangle(
          x,
          y - tileSize / 2 + stripH / 2,
          tileSize,
          stripH,
          isStepSolved ? 0x6ee7b7 : POST_IT_TAPE,
          0.85,
        ),
      );

      // Quando a sequência quebra em 2 linhas no mobile, numera cada quadro para indicar a ordem
      if (rows > 1) {
        this.trackTask(
          this.add
            .text(
              x - tileSize / 2 + 5,
              y - tileSize / 2 + stripH / 2,
              String(i + 1),
              {
                fontFamily: FONT_MAIN,
                fontSize: `${Math.max(10, Math.round(tileSize * 0.16))}px`,
                fill: "#713f12",
                fontStyle: "bold",
              },
            )
            .setOrigin(0, 0.5),
        );
      }

      this.trackTask(this.createShape(x, y + stripH * 0.2, value, tileSize));
    });
  }

  drawSlot(width, height, baseSize) {
    const isTransformation =
      this.levelData.type === "transformation" ||
      Boolean(this.levelData.baseShape !== undefined);
    const seqLayout =
      this.boardLayout?.sequence ||
      this.computeBoardLayout(width, height, baseSize).sequence;

    let x, y, size;
    if (isTransformation) {
      x = width * (this.boardLayout?.isCompact ? 0.7 : 0.65);
      y = seqLayout.y;
      size = seqLayout.slotSize;
    } else {
      const slotPos = seqLayout.positions[seqLayout.missingIndex];
      x = slotPos?.x ?? width / 2;
      y = slotPos?.y ?? height * 0.35;
      size = seqLayout.slotSize;
    }

    this.trackTask(
      this.add.rectangle(x + 2, y + 3, size, size, 0x000000, 0.35),
    );

    this.slotBox = this.trackTask(
      this.add
        .rectangle(x, y, size, size, this.theme.ui.slotBg)
        .setStrokeStyle(2.5, this.theme.ui.slotBorder),
    );

    if (!isTransformation && seqLayout.rows > 1) {
      this.trackTask(
        this.add
          .text(
            x - size / 2 + 6,
            y - size / 2 + 5,
            String(seqLayout.missingIndex + 1),
            {
              fontFamily: FONT_MAIN,
              fontSize: `${Math.max(10, Math.round(size * 0.15))}px`,
              fill: this.theme.text.hint,
              fontStyle: "bold",
            },
          )
          .setOrigin(0, 0),
      );
    }

    this.questionMark = this.trackTask(
      this.add
        .text(x, y, "?", {
          fontFamily: FONT_MAIN,
          fontSize: `${Math.max(24, size * 0.42)}px`,
          fill: this.theme.text.hint,
          fontStyle: "bold",
        })
        .setOrigin(0.5),
    );

    if (isTransformation) {
      const hasSteps = Array.isArray(this.levelData.steps);
      const slotLabel = hasSteps
        ? this.currentStepIndex < this.levelData.steps.length - 1
          ? t("pattern.label_step_result", { step: this.currentStepIndex + 1 })
          : t("pattern.label_final_result")
        : t("pattern.label_result");

      this.trackTask(
        this.add
          .text(x, y + size / 2 + 10, slotLabel, {
            fontFamily: FONT_MAIN,
            fontSize: `${Math.max(12, baseSize * 0.028)}px`,
            fill: "#38bdf8",
            stroke: "#0f172a",
            strokeThickness: 2.5,
            fontStyle: "bold",
          })
          .setOrigin(0.5, 0),
      );
    }

    this.slotInfo = { x, y, size, tileSize: seqLayout.tileSize };
    this.updateSlotVisuals();
  }

  drawOptions(width, height, baseSize) {
    const values = this.levelData.answerOptions;
    const optLayout =
      this.boardLayout?.options ||
      this.computeBoardLayout(width, height, baseSize).options;
    const { boxSize, positions } = optLayout;

    this.traySlots = positions.map((pos) => {
      const box = this.trackTask(
        this.add
          .rectangle(pos.x, pos.y, boxSize, boxSize, 0x000000, 0.18)
          .setStrokeStyle(1.5, 0xffffff, 0.25),
      );
      return { x: pos.x, y: pos.y, size: boxSize, box };
    });

    this.options = values.map((value, index) => {
      const traySlotIndex = this.tray.getSlotOf(index);
      const home = positions[traySlotIndex >= 0 ? traySlotIndex : index];
      return this.createOption(value, index, home, boxSize);
    });

    if (!this.slot.isEmpty) {
      const piece = this.options[this.slot.occupant];
      if (piece) {
        piece.setPosition(this.slotInfo.x, this.slotInfo.y);
        piece.setScale(this.getSlotPieceScale(piece));
        this.setPiecePostItStyle(piece, true);
      }
    }
  }

  /**
   * @param {*} value
   * @param {number} index
   * @param {{x: number, y: number}} home
   * @param {number} boxSize
   * @returns {Phaser.GameObjects.Container}
   */
  createOption(value, index, home, boxSize) {
    const stripH = boxSize * 0.18;
    const tileShadow = this.add.rectangle(
      2,
      3,
      boxSize,
      boxSize,
      0x000000,
      0.28,
    );
    const tileBg = this.add
      .rectangle(0, 0, boxSize, boxSize, WHITE_POST_IT_BG)
      .setStrokeStyle(1.5, WHITE_POST_IT_BORDER, 0.6);
    const tileTape = this.add.rectangle(
      0,
      -boxSize / 2 + stripH / 2,
      boxSize,
      stripH,
      WHITE_POST_IT_TAPE,
      0.85,
    );
    const shape = this.createShape(0, stripH * 0.2, value, boxSize);

    const hit = boxSize * HIT_AREA_SCALE;
    const piece = this.add.container(home.x, home.y, [
      tileShadow,
      tileBg,
      tileTape,
      shape,
    ]);
    piece.setSize(hit, hit);
    piece.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, hit, hit),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      draggable: true,
      useHandCursor: true,
    });
    piece.setData({
      optionIndex: index,
      boxSize,
      home,
      tileShadow,
      tileBg,
      tileTape,
      downX: 0,
      downY: 0,
      didDrag: false,
    });

    piece.on("pointerdown", (pointer) => {
      if (this.isInputLocked || this.isTransitioning || this.isSolved) return;
      piece.setData("downX", pointer.x);
      piece.setData("downY", pointer.y);
      piece.setData("didDrag", false);
    });

    piece.on("pointerup", (pointer) => {
      if (
        this.isInputLocked ||
        this.isTransitioning ||
        this.isSolved ||
        this.isDragging
      ) {
        return;
      }
      const dist = Phaser.Math.Distance.Between(
        piece.getData("downX") ?? pointer.x,
        piece.getData("downY") ?? pointer.y,
        pointer.x,
        pointer.y,
      );
      if (!piece.getData("didDrag") && dist < 12) {
        this.handlePieceTap(piece);
      }
    });

    return this.trackTask(piece);
  }

  /**
   * @param {number} x
  /**
   * Resolve a textura SVG da forma geométrica configurada na fase atual.
   * @returns {string|null}
   */
  getShapeSpriteKey() {
    const shape = this.levelData?.shape || "triangle";
    const key = `shape-${shape}`;
    return this.textures.exists(key) ? key : null;
  }

  /**
   * Desenha o símbolo geométrico de acessibilidade (Alto Contraste) para daltonismo.
   * @param {Phaser.GameObjects.Graphics} gfx
   * @param {number} x
   * @param {number} y
   * @param {number} size
   * @param {string} symId
   */
  drawColorSymbolGraphic(gfx, x, y, size, symId, symbolColor = 0x0f172a) {
    const s = size * 0.44;
    gfx.lineStyle(2, symbolColor, 0.95);
    gfx.fillStyle(symbolColor, 1);

    switch (symId) {
      case "triangle_up": {
        const points = [
          { x: x, y: y - s * 1.05 },
          { x: x + s * 0.95, y: y + s * 0.8 },
          { x: x - s * 0.95, y: y + s * 0.8 },
        ];
        gfx.fillPoints(points, true);
        gfx.strokePoints(points, true);
        break;
      }
      case "triangle_down": {
        const points = [
          { x: x, y: y + s * 1.05 },
          { x: x + s * 0.95, y: y - s * 0.8 },
          { x: x - s * 0.95, y: y - s * 0.8 },
        ];
        gfx.fillPoints(points, true);
        gfx.strokePoints(points, true);
        break;
      }
      case "cross": {
        const w = s * 0.45;
        // Barras cruzadas com contorno
        gfx.fillRect(x - w / 2, y - s, w, s * 2);
        gfx.strokeRect(x - w / 2, y - s, w, s * 2);
        gfx.fillRect(x - s, y - w / 2, s * 2, w);
        gfx.strokeRect(x - s, y - w / 2, s * 2, w);
        // Preenche o centro para limpar linhas internas
        gfx.fillRect(x - w / 2 + 1, y - w / 2 + 1, w - 2, w - 2);
        break;
      }
      case "square": {
        const side = s * 1.5;
        gfx.fillRect(x - side / 2, y - side / 2, side, side);
        gfx.strokeRect(x - side / 2, y - side / 2, side, side);
        break;
      }
      case "diamond": {
        const points = [
          { x: x, y: y - s * 1.05 },
          { x: x + s * 0.9, y: y },
          { x: x, y: y + s * 1.05 },
          { x: x - s * 0.9, y: y },
        ];
        gfx.fillPoints(points, true);
        gfx.strokePoints(points, true);
        break;
      }
      default:
        break;
    }
  }

  /**
   * Desenha um mostrador de relógio analógico minimalista (12 marcações + ponteiro)
   * garantindo leitura sem ambiguidade para rotações múltiplas de 30°.
   */
  createClockHandShape(x, y, angleDeg, cardSize) {
    const r = cardSize * 0.37;
    const dial = this.add.circle(0, 0, r, 0xffffff, 1);
    dial.setStrokeStyle(Math.max(1.8, cardSize * 0.03), 0x1e293b, 0.92);

    const ticks = this.add.graphics();
    for (let i = 0; i < 12; i++) {
      const rad = ((-90 + i * 30) * Math.PI) / 180;
      const isCardinal = i % 3 === 0;
      const innerR = r * (isCardinal ? 0.72 : 0.81);
      const outerR = r * 0.94;
      ticks.lineStyle(
        isCardinal
          ? Math.max(2, cardSize * 0.032)
          : Math.max(1, cardSize * 0.018),
        i === 0 ? 0xd97706 : isCardinal ? 0x0f172a : 0x64748b,
        1,
      );
      ticks.lineBetween(
        Math.cos(rad) * innerR,
        Math.sin(rad) * innerR,
        Math.cos(rad) * outerR,
        Math.sin(rad) * outerR,
      );
    }

    const handContainer = this.add.container(0, 0);
    const handGfx = this.add.graphics();
    const handLen = r * 0.66;
    const shaftW = Math.max(2.6, r * 0.14);
    handGfx.fillStyle(0x0284c7, 1);
    handGfx.fillRoundedRect(
      -shaftW / 2,
      -handLen * 0.8,
      shaftW,
      handLen * 0.85,
      2,
    );
    const headW = Math.max(5, r * 0.28);
    handGfx.fillTriangle(
      0,
      -handLen * 1.05,
      -headW,
      -handLen * 0.56,
      headW,
      -handLen * 0.56,
    );
    handContainer.add(handGfx);
    handContainer.setAngle(angleDeg);

    const pivot = this.add.circle(0, 0, Math.max(2.8, r * 0.14), 0x0f172a, 1);
    const children = [dial, ticks, handContainer, pivot];

    if (cardSize >= 56) {
      const twelveLabel = this.add
        .text(0, -r * 0.55, "12", {
          fontFamily: FONT_MAIN,
          fontSize: `${Math.max(8, Math.round(r * 0.34))}px`,
          fill: "#b45309",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      children.splice(2, 0, twelveLabel);
    }

    return this.add.container(x, y, children);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {*} value
   * @param {number} cardSize
   * @returns {Phaser.GameObjects.GameObject}
   */
  createShape(x, y, value, cardSize) {
    const r = cardSize * 0.36;
    const isRotation = this.levelData.type === "rotation";
    const isTransformation = this.levelData.type === "transformation";

    if (isRotation || isTransformation) {
      const angle =
        typeof value === "object" ? (value.angle ?? 0) : Number(value) || 0;

      if (this.levelData.shape === "clock_hand") {
        return this.createClockHandShape(x, y, angle, cardSize);
      }

      const shapeKey = this.getShapeSpriteKey();
      if (shapeKey) {
        const size = r * 1.6;
        const sprite = this.add
          .image(x, y, shapeKey)
          .setDisplaySize(size, size);

        const flipX = typeof value === "object" ? Boolean(value.flipX) : false;
        const flipY = typeof value === "object" ? Boolean(value.flipY) : false;

        sprite.setAngle(angle);
        sprite.setFlip(flipX, flipY);

        const isSplitShape = this.levelData.shape?.startsWith("split_");
        const hasOwnColors = this.levelData.shape === "pointer" || isSplitShape;
        if (!(this.levelData.preserveColors && hasOwnColors) && !isSplitShape) {
          sprite.setTint(this.theme.ui.shape);
        }
        return sprite;
      }

      const triangle = this.add.triangle(
        x,
        y,
        0,
        r * 1.6,
        r * 1.6,
        r * 1.6,
        r * 0.8,
        0,
        this.theme.ui.shape,
      );
      triangle.setAngle(angle);
      return triangle;
    }

    if (this.levelData.type === "color") {
      const isHybrid =
        value && typeof value === "object" && Number.isFinite(value.angle);
      const colorVal = isHybrid ? value.color : value;
      const symInfo = COLOR_SYMBOLS[colorVal];
      const circleRadius = isHybrid ? r * 0.88 : r;
      const circle = this.add.circle(0, 0, circleRadius, colorVal);
      // Borda sutil de alto contraste ao redor do círculo colorido
      circle.setStrokeStyle(2, 0xffffff, 0.45);

      const containerChildren = [circle];

      const showSymbols = Boolean(this.registry.get("colorSymbolsEnabled"));
      if (showSymbols && symInfo?.id) {
        const gfx = this.add.graphics();
        this.drawColorSymbolGraphic(
          gfx,
          0,
          0,
          circleRadius,
          symInfo.id,
          symInfo.symbolColor,
        );
        containerChildren.push(gfx);
      }

      if (isHybrid) {
        const pointerGroup = this.add.container(0, 0);
        const pointerGfx = this.add.graphics();
        const tipY = -circleRadius * 1.18;
        const baseY = -circleRadius * 0.62;
        const halfW = Math.max(4, circleRadius * 0.3);
        pointerGfx.fillStyle(0x0f172a, 1);
        pointerGfx.lineStyle(1.8, 0xffffff, 0.95);
        const pts = [
          { x: 0, y: tipY },
          { x: -halfW, y: baseY },
          { x: halfW, y: baseY },
        ];
        pointerGfx.fillPoints(pts, true);
        pointerGfx.strokePoints(pts, true);
        pointerGroup.add(pointerGfx);
        pointerGroup.setAngle(value.angle);
        containerChildren.push(pointerGroup);
      }

      return this.add.container(x, y, containerChildren);
    }

    const spriteKey = this.getDragSpriteKey();
    if (spriteKey) {
      const size = r * 2;
      const sprite = this.add.image(x, y, spriteKey).setDisplaySize(size, size);
      sprite.setTint(value);
      return sprite;
    }

    return this.add.circle(x, y, r, value);
  }

  drawConfirmButton(width, height, baseSize) {
    const { button, buttonPressed, buttonBorder } = this.theme.ui;
    const btnWidth = Math.min(260, width * 0.75);
    const btnHeight = Math.max(46, baseSize * 0.12);
    const btnX = width / 2;
    const btnY = height * 0.89;
    const radius = 8;
    const lipDepth = 4;

    const drawRoundedButton = (gfx, fillColor, strokeColor) => {
      gfx.clear();
      gfx.fillStyle(fillColor, 1);
      gfx.fillRoundedRect(
        -btnWidth / 2,
        -btnHeight / 2,
        btnWidth,
        btnHeight,
        radius,
      );
      if (strokeColor !== undefined) {
        gfx.lineStyle(2, strokeColor, 1);
        gfx.strokeRoundedRect(
          -btnWidth / 2,
          -btnHeight / 2,
          btnWidth,
          btnHeight,
          radius,
        );
      }
    };

    // Degrau 3D sólido (#0f766e) combinando com .btn-tactile
    const btnLip = this.trackTask(this.add.graphics());
    btnLip.setPosition(btnX, btnY + lipDepth);
    drawRoundedButton(btnLip, buttonBorder);

    const btnBg = this.trackTask(this.add.graphics());
    btnBg.setPosition(btnX, btnY);
    drawRoundedButton(btnBg, button, buttonBorder);
    btnBg.setInteractive(
      new Phaser.Geom.Rectangle(
        -btnWidth / 2,
        -btnHeight / 2,
        btnWidth,
        btnHeight,
      ),
      Phaser.Geom.Rectangle.Contains,
    );
    if (btnBg.input) {
      btnBg.input.cursor = "pointer";
    }

    const btnText = this.trackTask(
      this.add
        .text(btnX, btnY, t("global.buttons.confirm"), {
          fontFamily: FONT_MAIN,
          fontSize: `${Math.max(17, Math.min(20, baseSize * 0.048))}px`,
          fill: this.theme.text.button,
          fontStyle: "bold",
        })
        .setOrigin(0.5),
    );

    const release = () => {
      drawRoundedButton(btnBg, button, buttonBorder);
      btnBg.setY(btnY);
      btnText.setY(btnY);
    };

    btnBg.on("pointerover", () => {
      if (this.isInputLocked) return;
      drawRoundedButton(btnBg, buttonPressed, buttonBorder);
      btnBg.setY(btnY - 1);
      btnText.setY(btnY - 1);
    });

    btnBg.on("pointerdown", () => {
      if (this.isInputLocked) return;
      drawRoundedButton(btnBg, buttonPressed, buttonBorder);
      btnBg.setY(btnY + 3);
      btnText.setY(btnY + 3);
      this.checkAnswer();
    });
    btnBg.on("pointerup", release);
    btnBg.on("pointerout", release);
  }

  // --- DRAG & DROP -------------------------------------------------------

  /**
   * Bloqueia ou desbloqueia toda a entrada da cena (usado quando um tutorial ou modal está aberto).
   * @param {boolean} locked
   */
  /**
   * Retorna os retângulos exatos (em coordenadas do canvas) dos post-its da sequência
   * e dos post-its brancos de opções para alinhar o tutorial Spotlight.
   */
  getTutorialBounds() {
    const layout = this.boardLayout;
    if (!layout) return null;

    const canvasRect = this.game?.canvas?.getBoundingClientRect?.();
    const scaleX =
      canvasRect && this.scale?.width ? canvasRect.width / this.scale.width : 1;
    const scaleY =
      canvasRect && this.scale?.height
        ? canvasRect.height / this.scale.height
        : 1;
    const offsetX = canvasRect?.left || 0;
    const offsetY = canvasRect?.top || 0;

    const toBox = (positions, size) => {
      if (!Array.isArray(positions) || positions.length === 0 || !size) {
        return null;
      }
      const half = size / 2;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const pos of positions) {
        minX = Math.min(minX, pos.x - half);
        minY = Math.min(minY, pos.y - half);
        maxX = Math.max(maxX, pos.x + half);
        maxY = Math.max(maxY, pos.y + half);
      }
      return {
        left: `${Math.round(offsetX + minX * scaleX)}px`,
        top: `${Math.round(offsetY + minY * scaleY)}px`,
        width: `${Math.round((maxX - minX) * scaleX)}px`,
        height: `${Math.round((maxY - minY) * scaleY)}px`,
      };
    };

    let referencePositions = layout.sequence?.positions;
    if (!referencePositions && layout.sequence?.y != null) {
      const w = this.scale?.width || 400;
      const baseX = w * (layout.isCompact ? 0.3 : 0.35);
      const slotX = w * (layout.isCompact ? 0.72 : 0.65);
      referencePositions = [
        { x: baseX, y: layout.sequence.y },
        { x: slotX, y: layout.sequence.y },
      ];
    }

    return {
      reference: toBox(referencePositions, layout.sequence?.tileSize),
      options: toBox(layout.options?.positions, layout.options?.boxSize),
    };
  }

  setInputLocked(locked) {
    this.isInputLocked = Boolean(locked);
    if (this.input) {
      this.input.enabled = !this.isInputLocked;
    }

    if (this.isInputLocked && this.isDragging) {
      this.isDragging = false;
      this.setSlotHighlight(false);
      this.setTraySlotHighlight(NO_ANSWER);
      this.options.forEach((piece, index) => {
        piece.setDepth(0);
        const shadow = piece.getData("tileShadow");
        if (shadow) shadow.setPosition(2, 3);
        if (this.slot.occupant === index && this.slotInfo) {
          piece.setPosition(this.slotInfo.x, this.slotInfo.y);
          piece.setScale(1);
          this.setPiecePostItStyle(piece, true);
        } else {
          this.sendHome(piece, 0);
        }
      });
    }
  }

  /**
   * Altera a paleta da peça entre post-it amarelo e branco.
   * @param {Phaser.GameObjects.Container} piece
   * @param {boolean} isPlacedInSlot
   */
  setPiecePostItStyle(piece, isPlacedInSlot) {
    const tileBg = piece.getData("tileBg");
    const tileTape = piece.getData("tileTape");
    if (!tileBg || !tileTape) return;

    if (isPlacedInSlot) {
      tileBg.setFillStyle(POST_IT_BG);
      tileBg.setStrokeStyle(1.5, POST_IT_BORDER, 0.6);
      tileTape.setFillStyle(POST_IT_TAPE, 0.85);
    } else {
      tileBg.setFillStyle(WHITE_POST_IT_BG);
      tileBg.setStrokeStyle(1.5, WHITE_POST_IT_BORDER, 0.6);
      tileTape.setFillStyle(WHITE_POST_IT_TAPE, 0.85);
    }
  }

  isOption(gameObject) {
    return this.options.includes(gameObject);
  }

  isPieceOverSlot(piece) {
    const { x, y, size } = this.slotInfo;
    return isOverSlot(piece.x, piece.y, x, y, size);
  }

  onDragStart(pointer, piece) {
    if (this.isInputLocked || this.isTransitioning || !this.isOption(piece)) {
      return;
    }

    piece.setData("didDrag", true);
    this.isDragging = true;
    this.tweens.killTweensOf(piece);
    this.slot.release(piece.getData("optionIndex"));
    this.updateSlotVisuals();
    this.onSlotChangeCallback?.({
      isSlotFilled: !this.slot.isEmpty,
      isInteracting: true,
    });

    this.setPiecePostItStyle(piece, false);

    piece.setDepth(DEPTH_DRAGGING);
    piece.setScale(DRAG_SCALE);

    const shadow = piece.getData("tileShadow");
    if (shadow) shadow.setPosition(4, 6);

    AudioManager.play("connect", { volume: 0.5 });
  }

  /**
   * Ao dar um toque/clique sem arrastar, realiza o "auto-arrastamento" da peça até o slot '?'
   * (ou devolve para a origem se ela já estiver no slot). O jogador ainda confirma no botão.
   * @param {Phaser.GameObjects.Container} piece
   */
  handlePieceTap(piece) {
    if (
      this.isInputLocked ||
      this.isTransitioning ||
      this.isSolved ||
      !this.isOption(piece)
    ) {
      return;
    }

    const optionIndex = piece.getData("optionIndex");
    if (this.slot.occupant === optionIndex) {
      // Já estava no slot: devolve suavemente para a bandeja
      this.slot.release(optionIndex);
      this.sendHome(piece, 220);
      this.updateSlotVisuals();
      AudioManager.play("swipe", { volume: 0.45 });
      this.onSlotChangeCallback?.({
        isSlotFilled: !this.slot.isEmpty,
        isInteracting: false,
      });
      return;
    }

    // Estava na bandeja: voa automaticamente até o slot '?'
    this.dropIntoSlot(piece, { duration: 240 });
    this.onSlotChangeCallback?.({
      isSlotFilled: !this.slot.isEmpty,
      isInteracting: false,
    });
  }

  onDrag(pointer, piece, dragX, dragY) {
    if (this.isInputLocked || !this.isOption(piece)) return;

    piece.setPosition(dragX, dragY);
    if (this.isPieceOverSlot(piece)) {
      this.setSlotHighlight(true);
      this.setTraySlotHighlight(NO_ANSWER);
      return;
    }

    this.setSlotHighlight(false);
    const currentTrayIndex = this.tray.getSlotOf(piece.getData("optionIndex"));
    const hoveredIndex = findTraySlotAt(piece.x, piece.y, this.traySlots);
    this.setTraySlotHighlight(
      hoveredIndex !== currentTrayIndex ? hoveredIndex : NO_ANSWER,
    );
  }

  onDragEnd(pointer, piece) {
    if (this.isInputLocked || !this.isOption(piece)) return;

    this.isDragging = false;
    this.setSlotHighlight(false);
    this.setTraySlotHighlight(NO_ANSWER);
    piece.setDepth(0);

    const shadow = piece.getData("tileShadow");
    if (shadow) shadow.setPosition(2, 3);

    if (this.isPieceOverSlot(piece)) {
      this.dropIntoSlot(piece);
    } else {
      const currentTrayIndex = this.tray.getSlotOf(
        piece.getData("optionIndex"),
      );
      const targetTrayIndex = findTraySlotAt(piece.x, piece.y, this.traySlots);

      if (
        targetTrayIndex !== NO_ANSWER &&
        currentTrayIndex !== NO_ANSWER &&
        targetTrayIndex !== currentTrayIndex
      ) {
        this.swapTrayPositions(piece, currentTrayIndex, targetTrayIndex);
      } else {
        this.sendHome(piece);
      }
    }

    this.onSlotChangeCallback?.({
      isSlotFilled: !this.slot.isEmpty,
      isInteracting: false,
    });
  }

  /**
   * Reorganiza a posição de uma nota branca na bandeja, trocando-a com a
   * nota (ou espaço vazio) do slot de destino.
   */
  swapTrayPositions(piece, fromSlotIndex, toSlotIndex) {
    const originSlot = this.traySlots[fromSlotIndex];
    const targetSlot = this.traySlots[toSlotIndex];
    if (!originSlot || !targetSlot) {
      this.sendHome(piece);
      return;
    }

    const displacedOptionIndex = this.tray.moveOrSwap(
      fromSlotIndex,
      toSlotIndex,
    );

    piece.setData("home", { x: targetSlot.x, y: targetSlot.y });
    this.sendHome(piece);

    if (displacedOptionIndex !== NO_ANSWER) {
      const displacedPiece = this.options[displacedOptionIndex];
      if (displacedPiece) {
        displacedPiece.setData("home", { x: originSlot.x, y: originSlot.y });
        if (this.slot.occupant !== displacedOptionIndex) {
          this.sendHome(displacedPiece);
        }
      }
    }

    AudioManager.play("swipe", { volume: 0.4 });
  }

  getSlotPieceScale(piece) {
    const boxSize = piece?.getData("boxSize");
    const targetSize = this.slotInfo?.tileSize || this.slotInfo?.size;
    if (!boxSize || !targetSize) return 1;
    return targetSize / boxSize;
  }

  dropIntoSlot(piece, { duration = MOVE_MS } = {}) {
    const displacedIndex = this.slot.place(piece.getData("optionIndex"));

    if (displacedIndex !== NO_ANSWER) {
      const displacedPiece = this.options[displacedIndex];
      if (displacedPiece) {
        this.setPiecePostItStyle(displacedPiece, false);
        this.sendHome(displacedPiece, duration);
      }
    }

    this.setPiecePostItStyle(piece, true);
    this.moveTo(
      piece,
      this.slotInfo.x,
      this.slotInfo.y,
      duration,
      this.getSlotPieceScale(piece),
    );
    this.updateSlotVisuals();
    AudioManager.play("connect");
  }

  sendHome(piece, duration = MOVE_MS) {
    this.setPiecePostItStyle(piece, false);
    const { x, y } = piece.getData("home");
    this.moveTo(piece, x, y, duration, 1);
  }

  moveTo(piece, x, y, duration = MOVE_MS, scale = 1) {
    this.tweens.killTweensOf(piece);
    piece.setDepth(DEPTH_DRAGGING);
    this.tweens.add({
      targets: piece,
      x,
      y,
      scale,
      duration,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (!this.isDragging) {
          piece.setDepth(0);
        }
      },
    });
  }

  setSlotHighlight(isHot) {
    if (!this.slotBox || this.slotHot === isHot) return;
    this.slotHot = isHot;
    this.slotBox.setStrokeStyle(
      isHot ? 3.5 : 2.5,
      isHot ? this.theme.ui.optionBorderActive : this.theme.ui.slotBorder,
    );
  }

  setTraySlotHighlight(trayIndex) {
    if (this.hoveredTrayIndex === trayIndex) return;

    const prevBox = this.traySlots[this.hoveredTrayIndex]?.box;
    if (prevBox) {
      prevBox.setFillStyle(0x000000, 0.18);
      prevBox.setStrokeStyle(1.5, 0xffffff, 0.25);
    }

    this.hoveredTrayIndex = trayIndex;

    const nextBox = this.traySlots[trayIndex]?.box;
    if (nextBox) {
      nextBox.setFillStyle(0x38bdf8, 0.18);
      nextBox.setStrokeStyle(2.5, this.theme.ui.optionBorderActive, 0.9);
    }
  }

  updateSlotVisuals() {
    this.questionMark?.setVisible(this.slot.isEmpty);
  }

  // --- RESULTADO ---------------------------------------------------------

  checkAnswer() {
    if (
      this.isInputLocked ||
      this.isTransitioning ||
      this.isDragging ||
      this.isSolved
    ) {
      return;
    }

    const activeStep = this.getActiveStep();
    const targetCorrectIndex =
      activeStep?.correctOptionIndex ?? this.levelData.correctOptionIndex;

    const alwaysRight = Boolean(this.registry.get("alwaysRight"));
    const status = alwaysRight
      ? AnswerStatus.CORRECT
      : evaluateAnswer(this.slot.occupant, targetCorrectIndex);

    if (status === AnswerStatus.CORRECT) {
      const hasNextStep =
        Array.isArray(this.levelData.steps) &&
        this.currentStepIndex < this.levelData.steps.length - 1;

      if (hasNextStep) {
        this.isTransitioning = true;
        const completedStepNum = this.currentStepIndex + 1;
        AudioManager.play("stamp", { volume: 0.35 });

        this.onStepChangeCallback?.({
          stepIndex: this.currentStepIndex + 1,
          completedStep: completedStepNum,
        });

        const occupantPiece = this.options[this.slot.occupant];
        const { width, height } = this.scale;
        const isTransformation =
          this.levelData.type === "transformation" ||
          Boolean(this.levelData.baseShape !== undefined);
        const targetBaseX = isTransformation
          ? width * 0.35
          : (this.slotInfo?.x ?? width * 0.5);
        const targetBaseY = isTransformation
          ? height * 0.36
          : (this.slotInfo?.y ?? height * 0.36);

        if (occupantPiece) {
          occupantPiece.setDepth(DEPTH_DRAGGING);
          this.tweens.add({
            targets: occupantPiece,
            x: targetBaseX,
            y: targetBaseY,
            scale: 1.08,
            duration: isTransformation ? 320 : 220,
            ease: "Cubic.easeInOut",
            onComplete: () => {
              this.currentStepIndex += 1;
              this.slot.clear();
              this.isTransitioning = false;
              this.onSlotChangeCallback?.({
                isSlotFilled: false,
                isInteracting: false,
              });
              this.renderLevel({ animateIn: false });
            },
          });
        } else {
          this.currentStepIndex += 1;
          this.slot.clear();
          this.isTransitioning = false;
          this.onSlotChangeCallback?.({
            isSlotFilled: false,
            isInteracting: false,
          });
          this.renderLevel({ animateIn: false });
        }
        return;
      }

      if (Array.isArray(this.levelData.steps)) {
        this.onStepChangeCallback?.({
          stepIndex: this.levelData.steps.length,
          completedStep: this.currentStepIndex + 1,
        });
      }

      this.isSolved = true;
      this.isTransitioning = true;
      const level = this.registry.get("level") ?? 1;
      const totalLevels = this.registry.get("totalLevels") ?? 10;
      const stageLevel =
        this.registry.get("stageLevel") ?? ((level - 1) % totalLevels) + 1;
      const isGroupComplete = stageLevel >= totalLevels;

      const occupantPiece = this.options[this.slot.occupant];
      if (occupantPiece) {
        this.tweens.add({
          targets: occupantPiece,
          scale: 1.14,
          duration: 120,
          yoyo: true,
          ease: "Quad.easeOut",
        });
      }

      const { width, height } = this.scale;
      const stampX = this.slotInfo
        ? Math.min(this.slotInfo.x, width - 110)
        : width / 2;
      const stampY = this.slotInfo ? this.slotInfo.y : height * 0.33;
      this.showApprovedStamp(stampX, stampY);

      if (isGroupComplete) {
        AudioManager.play("win");
        this.time.delayedCall(500, () => {
          this.isTransitioning = false;
          this.onWinCallback?.({ isGroupComplete: true });
        });
      } else {
        // Guitarra suave e sutil para acertos intermediários
        AudioManager.play("stamp", { volume: 0.35 });

        // Pausa breve para visualizar o carimbo APROVADO antes do swipe físico
        this.time.delayedCall(260, () => {
          this.swipeAwayCurrentTask(() => {
            this.isTransitioning = false;
            this.onWinCallback?.({ isGroupComplete: false });
          });
        });
      }
      return;
    }

    AudioManager.play("error");

    if (status === AnswerStatus.EMPTY) {
      this.cameras.main.shake(150, 0.01);
      this.onErrorCallback?.(t("pattern.err_select_first"), {
        isMistake: false,
      });
    } else {
      this.cameras.main.shake(200, 0.015);
      this.onErrorCallback?.(t("pattern.err_incorrect"), {
        isMistake: true,
      });

      if (!this.slot.isEmpty) {
        const wrongPiece = this.options[this.slot.occupant];
        if (wrongPiece) {
          this.setPiecePostItStyle(wrongPiece, false);
        }
      }
    }
  }
}
