import Phaser from "phaser";
import i18n from "../../i18n";
import { LEVELS, COLORS, toGrid } from "../data/MatrixMirrorLevels";
import AudioManager from "../managers/AudioManager";
import { FONT_MAIN, createPostIt, showApprovedStamp } from "../utils/pixelUi";
import { advanceDuskController, createDuskSkyLayers } from "../utils/duskSky";

import connectAudio from "../../assets/audio/connect.mp3";
import errorAudio from "../../assets/audio/error.mp3";
import winAudio from "../../assets/audio/success_guitar.mp3";
import stampAudio from "../../assets/audio/stamp.mp3";
import scene1Clean from "../../assets/images/scene1_clean.png";
import scene1CleanNight from "../../assets/images/scene1_clean_night.png";
import defaultCloudSprite from "../../assets/images/cloud.png";

const t = i18n.global.t;

const DEPTH_CLOUDS = -11;
const DEPTH_BACKGROUND = -10;
const DEPTH_DIMMER = -9;
const DEPTH_WIN = 10;
const BG_DIM_ALPHA = 0.2;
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
 * Cena do Matrix Mirror: o jogador reproduz, espelhada, a matriz original.
 * Layout empilhado (Original em cima, Espelho no centro, Matriz do Jogador embaixo)
 * para maximizar a área de toque em telas mobile portrait.
 */
export default class MatrixMirrorScene extends Phaser.Scene {
  /**
   * @param {(marked:number,target:number)=>void} onMatchUpdate
   * @param {()=>void} onWin
   * @param {(msg:string,opts:{isMistake:boolean})=>void} [onError]
   */
  constructor(onMatchUpdate, onWin, onError) {
    super("MatrixGameScene");
    this.onMatchUpdate = onMatchUpdate;
    this.onWinCallback = onWin;
    this.onErrorCallback = onError;

    this.levelData = null;
    this.inputGrid = [];
    this.expectedGrid = [];
    this.playerGrid = [];

    this.levelObjects = [];
    this.uiObjects = [];
    this.interactives = [];
    this.labels = [];
    this.cells = [];
    this.clouds = [];

    this.originalContainer = null;
    this.playerContainer = null;
    this.mirrorGlint = null;
    this.layout = null;

    this.isAnimating = false;
    this.isShutdown = false;
    this.isInputLocked = false;
    this.isPainting = false;
    this.paintValue = null;
    this.lastPaintedKey = null;
  }

  // --- LIFECYCLE ---------------------------------------------------------

  preload() {
    this.load.image("scene1_clean", scene1Clean);
    this.load.image("scene1_clean_night", scene1CleanNight);
    this.load.image("cloud_sprite", defaultCloudSprite);
    this.load.audio("connect", connectAudio);
    this.load.audio("error", errorAudio);
    this.load.audio("win", winAudio);
    this.load.audio("stamp", stampAudio);
  }

  create() {
    this.isShutdown = false;
    AudioManager.init(this);
    this.setInputLocked(Boolean(this.registry.get("inputLocked")));

    this.scale.on("resize", this.onResize, this);
    this.input.on("pointermove", this.handlePointerMove, this);
    this.input.on("pointerup", this.handlePointerUp, this);
    this.input.on("pointerupoutside", this.handlePointerUp, this);
    this.events.once("shutdown", this.onShutdown, this);

    this.loadLevel({ animateIn: true });
  }

  update(_time, delta) {
    if (this.isShutdown) return;
    if (!this.isNightMode()) {
      advanceDuskController(this, delta, { locked: this.isInputLocked });
    }

    if (!this.clouds.length) return;
    const width = this.scale.width;
    const dt = delta / 1000;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.displayWidth / 2 > width + 20) {
        cloud.x = -cloud.displayWidth / 2 - 20;
      }
    }
  }

  onShutdown() {
    this.isShutdown = true;
    this.handlePointerUp();
    this.scale.off("resize", this.onResize, this);
    this.input?.off("pointermove", this.handlePointerMove, this);
    this.input?.off("pointerup", this.handlePointerUp, this);
    this.input?.off("pointerupoutside", this.handlePointerUp, this);
    this.destroyLevelObjects();
  }

  setInputLocked(locked) {
    this.isInputLocked = Boolean(locked);
    if (this.isInputLocked) {
      this.handlePointerUp();
    }
    if (this.input) {
      this.input.enabled = !this.isInputLocked;
    }
  }

  /** Redesenha preservando o progresso do jogador (útil em rotação/barra do navegador). */
  onResize(gameSize) {
    if (this.isShutdown || !this.levelData) return;
    this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
    if (this.isAnimating) return;
    this.renderLevel({ animateIn: false });
  }

  // --- ESTADO DO NÍVEL ---------------------------------------------------

  loadLevel({ animateIn = false } = {}) {
    const level = this.registry.get("level") ?? 1;
    this.levelData =
      this.registry.get("levelData") || LEVELS[(level - 1) % LEVELS.length];

    const { rows, cols } = this.levelData.dimensions;
    const isSelectMode = this.isSelectMode();
    this.inputGrid =
      !isSelectMode && this.levelData.input ? toGrid(this.levelData.input) : [];
    this.expectedGrid = toGrid(this.levelData.expected);
    this.playerGrid = Array.from({ length: rows }, () =>
      new Array(cols).fill(0),
    );

    this.isAnimating = false;
    this.cameras.main.setBackgroundColor(
      this.isNightMode() ? NIGHT_SKY_COLOR : SKY_COLOR,
    );
    this.renderLevel({ animateIn });
  }

  isNightMode() {
    if (this.registry.get("storyMode")) return false;
    const level = this.registry.get("level") ?? 1;
    return level >= 11;
  }

  isSelectMode() {
    return this.levelData?.mode === "select";
  }

  resetLevel({ animateIn = true } = {}) {
    this.loadLevel({ animateIn });
  }

  // --- RASTREIO DE OBJETOS ----------------------------------------------

  track(gameObject) {
    this.levelObjects.push(gameObject);
    return gameObject;
  }

  /** Rastreia um objeto de UI (some quando o jogador vence). */
  trackUi(gameObject) {
    this.uiObjects.push(gameObject);
    return this.track(gameObject);
  }

  destroyLevelObjects() {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.levelObjects.forEach((obj) => obj.destroy());
    this.levelObjects = [];
    this.uiObjects = [];
    this.interactives = [];
    this.labels = [];
    this.cells = [];
    this.clouds = [];
    this.originalContainer = null;
    this.playerContainer = null;
    this.mirrorGlint = null;
  }

  // --- RENDER ------------------------------------------------------------

  renderLevel({ animateIn = false } = {}) {
    if (this.isShutdown) return;
    this.destroyLevelObjects();

    const { width, height } = this.scale;
    const baseSize = Math.min(width, height);
    const layout = this.computeLayout(width, height, baseSize);
    this.layout = layout;

    this.drawBackground(width, height);
    this.drawPanels(layout, animateIn);

    this.updateSync();
  }

  /**
   * Layout empilhado (mobile-first):
   * [Matriz Original] em cima | Espelho horizontal no centro | [Sua Matriz] embaixo.
   * Reserva espaço seguro para a HUD Vue no topo e os botões táteis na base.
   */
  computeLayout(width, height, baseSize) {
    const { rows, cols } = this.levelData.dimensions;

    const labelSize = Math.max(12, Math.min(15, baseSize * 0.032));
    const labelH = labelSize + 8;
    const pad = Math.max(6, baseSize * 0.018);
    const sideMargin = Math.max(14, width * 0.05);
    const maxPanelW = Math.min(width - sideMargin * 2, 460);

    const topSafe = Math.max(138, height * 0.2);
    const bottomSafe = Math.min(height - 78, height * 0.875);
    const availTotalH = Math.max(220, bottomSafe - topSafe);

    if (this.isSelectMode()) {
      const availSingleH = Math.max(140, availTotalH - labelH);
      const spacing = Math.max(
        42,
        Math.min(
          (maxPanelW - 2 * pad) / cols,
          (availSingleH - 2 * pad) / rows,
          104,
        ),
      );
      const size = spacing * 0.86;
      const panelW = cols * spacing + 2 * pad;
      const panelH = rows * spacing + 2 * pad;
      const totalBlockH = labelH + panelH;
      const blockTop = topSafe + Math.max(0, (availTotalH - totalBlockH) / 2);
      const bottomLabelY = blockTop + labelH - 4;
      const bottomPanelY = bottomLabelY + 4 + panelH / 2;

      return {
        rows,
        cols,
        spacing,
        size,
        pad,
        labelSize,
        centerX: width / 2,
        panelW,
        panelH,
        bottomLabelY,
        bottomPanelY,
      };
    }

    const mirrorH = Math.max(12, Math.min(18, height * 0.022));
    const mirrorGap = Math.max(5, height * 0.008);

    const availPerPanelH =
      (availTotalH - mirrorH - mirrorGap * 2 - labelH * 2) / 2;

    const minSpacing = rows >= 5 ? 26 : 32;
    const spacing = Math.max(
      minSpacing,
      Math.min(
        (maxPanelW - 2 * pad) / cols,
        (availPerPanelH - 2 * pad) / rows,
        96,
      ),
    );
    const size = spacing * 0.86;
    const panelW = cols * spacing + 2 * pad;
    const panelH = rows * spacing + 2 * pad;

    const totalBlockH = labelH * 2 + panelH * 2 + mirrorH + mirrorGap * 2;
    const blockTop = topSafe + Math.max(0, (availTotalH - totalBlockH) / 2);

    const topLabelY = blockTop + labelH - 4;
    const topPanelY = blockTop + labelH + panelH / 2;
    const mirrorY = topPanelY + panelH / 2 + mirrorGap + mirrorH / 2;
    const bottomLabelY = mirrorY + mirrorH / 2 + mirrorGap + labelH - 4;
    const bottomPanelY = bottomLabelY + 4 + panelH / 2;

    return {
      rows,
      cols,
      spacing,
      size,
      pad,
      labelSize,
      centerX: width / 2,
      panelW,
      panelH,
      topLabelY,
      topPanelY,
      mirrorY,
      mirrorW: Math.max(panelW + pad * 2, Math.min(width * 0.82, 340)),
      mirrorH,
      bottomLabelY,
      bottomPanelY,
    };
  }

  drawBackground(width, height) {
    const isNight = this.isNightMode();
    const bgKey = isNight ? "scene1_clean_night" : "scene1_clean";
    const texture = this.textures.get(bgKey);
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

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
        const cloud = this.track(
          this.add
            .image(cx, cy, "cloud_sprite")
            .setDepth(DEPTH_CLOUDS)
            .setAlpha(isNight ? 0.35 : CLOUD_CONFIG.alpha)
            .setScale(scale),
        );
        if (isNight) {
          cloud.setTint(0xc7d2fe);
        }
        cloud.speed = CLOUD_CONFIG.baseSpeed * (1 + i * 0.35);
        this.clouds.push(cloud);
      }
    }

    const image = this.track(
      this.add.image(width / 2, height / 2, bgKey).setDepth(DEPTH_BACKGROUND),
    );
    image.setScale(Math.max(width / image.width, height / image.height));

    this.track(
      this.add
        .rectangle(width / 2, height / 2, width, height, 0x000000, BG_DIM_ALPHA)
        .setDepth(DEPTH_DIMMER),
    );

    this.duskLayers = isNight
      ? null
      : createDuskSkyLayers(this, width, height, {
          depthClouds: DEPTH_CLOUDS,
          depthDimmer: DEPTH_DIMMER,
        });
  }

  drawPanels(layout, animateIn) {
    const labelStyle = {
      fontFamily: FONT_MAIN,
      fontSize: `${layout.labelSize}px`,
      color: "#e2e8f0",
      stroke: "#0f172a",
      strokeThickness: 3,
      fontStyle: "bold",
      align: "center",
    };

    if (this.isSelectMode()) {
      this.playerContainer = this.track(
        this.add.container(layout.centerX, layout.bottomPanelY),
      );
      this.drawMatrix(
        this.playerContainer,
        this.playerGrid,
        layout,
        COLORS.PLAYER,
        true,
        animateIn,
        { showCoords: true, dimensionTag: true },
      );
      return;
    }

    this.trackUi(
      this.add
        .text(
          layout.centerX,
          layout.topLabelY,
          t("canvas.matrix.original"),
          labelStyle,
        )
        .setOrigin(0.5, 1),
    );

    this.trackUi(
      this.add
        .text(
          layout.centerX,
          layout.bottomLabelY,
          t("canvas.matrix.mirror"),
          labelStyle,
        )
        .setOrigin(0.5, 1),
    );

    this.originalContainer = this.track(
      this.add.container(layout.centerX, layout.topPanelY),
    );
    this.playerContainer = this.track(
      this.add.container(layout.centerX, layout.bottomPanelY),
    );

    this.drawMirror(layout);

    this.drawMatrix(
      this.originalContainer,
      this.inputGrid,
      layout,
      COLORS.ORIGINAL,
      false,
      animateIn,
      { showCoords: true, dimensionTag: true },
    );
    this.drawMatrix(
      this.playerContainer,
      this.playerGrid,
      layout,
      COLORS.PLAYER,
      true,
      animateIn,
      { showCoords: false, dimensionTag: false },
    );
  }

  /** Barra de espelho entre as duas matrizes com indicador do eixo de reflexão. */
  drawMirror(layout) {
    const { centerX, mirrorY, mirrorW: w, mirrorH: h } = layout;
    const axis = this.levelData?.axis || "vertical";
    const axisLabel = t(
      axis === "vertical"
        ? "canvas.matrix.axis_vertical"
        : "canvas.matrix.axis_horizontal",
    );

    const frame = this.add.graphics();
    frame.fillStyle(0xe0f2fe, 0.3);
    frame.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    frame.lineStyle(2.5, 0xffffff, 0.85);
    frame.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
    frame.lineStyle(1.5, 0x7dd3fc, 0.9);
    frame.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 4);

    // Reflexos diagonais do vidro
    frame.lineStyle(2, 0xffffff, 0.38);
    frame.lineBetween(-w * 0.28, h / 2 - 4, -w * 0.22, -h / 2 + 4);
    frame.lineBetween(w * 0.22, h / 2 - 4, w * 0.28, -h / 2 + 4);

    const glint = this.add
      .rectangle(0, 0, w - 6, h - 6, 0xffffff, 1)
      .setAlpha(0);
    this.mirrorGlint = glint;

    const badgeText = this.add
      .text(0, 0, axisLabel, {
        fontFamily: FONT_MAIN,
        fontSize: `${Math.max(10, Math.round(h * 0.56))}px`,
        fontStyle: "bold",
        color: "#38bdf8",
      })
      .setOrigin(0.5);
    const badgeBg = this.add
      .rectangle(
        0,
        0,
        Math.max(76, badgeText.width + 16),
        h + 4,
        0x0f172a,
        0.92,
      )
      .setStrokeStyle(1.5, 0x38bdf8, 0.85);

    this.trackUi(
      this.add.container(centerX, mirrorY, [frame, glint, badgeBg, badgeText]),
    );
  }

  /**
   * Cada célula = slot "afundado" (sempre visível) + post-it (aparece quando ligada)
   * + coordenada opcional + área de toque do tamanho total do espaçamento (sem "zonas mortas").
   */
  drawMatrix(
    container,
    grid,
    layout,
    palette,
    isInteractive,
    animateIn,
    { showCoords = true, dimensionTag = false } = {},
  ) {
    const { rows, cols, spacing, size, pad } = layout;
    const panelW = cols * spacing + pad * 2;
    const panelH = rows * spacing + pad * 2;
    const startX = -(cols * spacing) / 2 + spacing / 2;
    const startY = -(rows * spacing) / 2 + spacing / 2;

    const panel = this.add
      .rectangle(0, 0, panelW, panelH, COLORS.PANEL, COLORS.PANEL_ALPHA)
      .setStrokeStyle(2, 0xffffff, 0.18);
    container.add(panel);

    if (dimensionTag) {
      const subText = `${rows}×${cols}`;
      const placeAtSide = !this.isSelectMode() && panelW < 150;
      const subStyle = {
        fontFamily: FONT_MAIN,
        fontSize: `${Math.max(10, Math.round(layout.labelSize * 0.72))}px`,
        fontStyle: "bold",
        color: "#e2e8f0",
        stroke: "#0f172a",
        strokeThickness: 2,
      };
      const letterStyle = {
        fontFamily: FONT_MAIN,
        fontSize: `${Math.max(12, Math.round(layout.labelSize * 0.95))}px`,
        fontStyle: "bold italic",
        color: "#e2e8f0",
        stroke: "#0f172a",
        strokeThickness: 2,
      };

      let dimLetter;
      let dimSub;
      if (placeAtSide) {
        dimLetter = this.add
          .text(panelW / 2 + 8, -panelH / 2 + 12, "A", letterStyle)
          .setOrigin(0, 1)
          .setAlpha(0.75);
        dimSub = this.add
          .text(
            panelW / 2 + 8 + dimLetter.width + 1,
            -panelH / 2 + 14,
            subText,
            subStyle,
          )
          .setOrigin(0, 1)
          .setAlpha(0.75);
      } else {
        dimSub = this.add
          .text(panelW / 2 - 2, -panelH / 2 - 4, subText, subStyle)
          .setOrigin(1, 1)
          .setAlpha(0.75);
        dimLetter = this.add
          .text(
            panelW / 2 - 2 - dimSub.width - 1,
            -panelH / 2 - 6,
            "A",
            letterStyle,
          )
          .setOrigin(1, 1)
          .setAlpha(0.75);
      }

      container.add([dimLetter, dimSub]);
      this.uiObjects.push(dimLetter, dimSub);
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * spacing;
        const y = startY + r * spacing;

        const slot = this.add
          .rectangle(x, y, size, size, 0x000000, COLORS.SLOT_ALPHA)
          .setStrokeStyle(1.5, 0xffffff, 0.25);

        const piece = createPostIt(this, x, y, size, palette);
        container.add([slot, piece.container]);

        let label = null;
        if (showCoords) {
          label = this.add
            .text(x, y + piece.stripH * 0.2, `${r + 1},${c + 1}`, {
              fontFamily: FONT_MAIN,
              fontSize: `${Math.max(11, size * 0.26)}px`,
              fontStyle: "bold",
              color: COLORS.TEXT_OFF,
            })
            .setOrigin(0.5);
          container.add(label);
          this.labels.push(label);
        }

        const cell = { r, c, x, y, slot, piece, label, isOn: false };
        this.setCellOn(cell, grid[r][c] === 1, {
          animate: animateIn,
          delay: (r * cols + c) * 45,
        });

        if (isInteractive) {
          const hit = this.add
            .rectangle(x, y, spacing, spacing, 0x000000, 0.001)
            .setInteractive({ useHandCursor: true });
          hit.on("pointerdown", () => this.handleCellTap(cell));
          container.add(hit);
          this.interactives.push(hit);
          this.cells.push(cell);
        }
      }
    }
  }

  /** Liga/desliga o post-it de uma célula, com animação opcional. */
  setCellOn(cell, isOn, { animate = true, delay = 0 } = {}) {
    const wasOn = cell.isOn;
    const node = cell.piece.container;
    cell.isOn = isOn;

    this.tweens.killTweensOf(node);
    if (cell.label) {
      cell.label.setColor(isOn ? COLORS.TEXT_ON : COLORS.TEXT_OFF);
    }

    if (isOn) {
      node.setVisible(true);
      if (!animate) {
        node.setScale(1);
        return;
      }
      node.setScale(0);
      this.tweens.add({
        targets: node,
        scale: 1,
        duration: 200,
        delay,
        ease: "Back.easeOut",
      });
      return;
    }

    if (!animate || !wasOn) {
      node.setVisible(false).setScale(0);
      return;
    }
    this.tweens.add({
      targets: node,
      scale: 0,
      duration: 110,
      ease: "Quad.easeIn",
      onComplete: () => node.setVisible(false),
    });
  }

  // --- INTERAÇÃO ---------------------------------------------------------

  handleCellTap(cell) {
    if (this.isAnimating || this.isInputLocked) return;

    const { r, c } = cell;
    const next = this.playerGrid[r][c] === 1 ? 0 : 1;

    this.isPainting = true;
    this.paintValue = next;
    this.lastPaintedKey = `${r},${c}`;

    this.applyCellState(cell, next);
  }

  handlePointerMove(pointer) {
    if (
      !this.isPainting ||
      !pointer.isDown ||
      this.isAnimating ||
      this.isInputLocked ||
      !this.playerContainer ||
      !this.layout
    ) {
      return;
    }

    const localX = pointer.x - this.playerContainer.x;
    const localY = pointer.y - this.playerContainer.y;
    const half = this.layout.spacing / 2;

    const targetCell = this.cells.find(
      (cell) =>
        Math.abs(localX - cell.x) <= half && Math.abs(localY - cell.y) <= half,
    );
    if (!targetCell) return;

    const key = `${targetCell.r},${targetCell.c}`;
    if (key === this.lastPaintedKey) return;
    this.lastPaintedKey = key;

    if (this.playerGrid[targetCell.r][targetCell.c] !== this.paintValue) {
      this.applyCellState(targetCell, this.paintValue);
    }
  }

  handlePointerUp() {
    this.isPainting = false;
    this.paintValue = null;
    this.lastPaintedKey = null;
  }

  applyCellState(cell, next) {
    this.playerGrid[cell.r][cell.c] = next;

    AudioManager.play("connect", { volume: 0.6 });
    this.setCellOn(cell, next === 1);

    this.tweens.add({
      targets: cell.slot,
      scale: 0.9,
      duration: 60,
      yoyo: true,
    });

    this.flashMirror();
    this.updateSync();
  }

  clearPlayer() {
    if (this.isAnimating || this.isInputLocked) return;
    AudioManager.play("connect");

    this.playerGrid.forEach((row) => row.fill(0));
    this.cells.forEach((cell) => this.setCellOn(cell, false));
    this.updateSync();
  }

  // --- RESULTADO ---------------------------------------------------------

  countMarked() {
    let marked = 0;
    for (const row of this.playerGrid) {
      for (const cell of row) {
        if (cell === 1) marked++;
      }
    }
    return marked;
  }

  countTarget() {
    let target = 0;
    for (const row of this.expectedGrid) {
      for (const cell of row) {
        if (cell === 1) target++;
      }
    }
    return target;
  }

  countMatches() {
    const { rows, cols } = this.levelData.dimensions;
    let correct = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.playerGrid[r][c] === this.expectedGrid[r][c]) correct++;
      }
    }
    return { correct, total: rows * cols };
  }

  updateSync() {
    this.onMatchUpdate?.(this.countMarked(), this.countTarget());
  }

  checkAnswer({ alwaysRight = false } = {}) {
    if (this.isAnimating || this.isInputLocked) return;

    if (alwaysRight) {
      this.playWinAnimation();
      return;
    }

    const { correct, total } = this.countMatches();
    if (correct === total) {
      this.playWinAnimation();
      return;
    }

    AudioManager.play("error");
    this.cameras.main.shake(200, 0.015);
    this.onErrorCallback?.(t("matrix.err_incomplete"), { isMistake: true });
  }

  /** Pisca o espelho: reforça a ideia de "reflexo" a cada toque. */
  flashMirror() {
    if (!this.mirrorGlint?.active) return;
    this.tweens.killTweensOf(this.mirrorGlint);
    this.mirrorGlint.setAlpha(0);
    this.tweens.add({
      targets: this.mirrorGlint,
      alpha: 0.5,
      duration: 110,
      yoyo: true,
    });
  }

  pulse(target, scaleX, scaleY = 1.08) {
    this.tweens.add({
      targets: target,
      scaleX,
      scaleY,
      duration: 260,
      yoyo: true,
      ease: "Sine.easeInOut",
    });
  }

  /** O espelho some, os painéis deslizam até o centro e se sobrepõem; depois, o carimbo. */
  playWinAnimation() {
    this.isAnimating = true;

    this.interactives.forEach((obj) => obj.disableInteractive());

    this.tweens.add({
      targets: [...this.uiObjects, ...this.labels],
      alpha: 0,
      duration: 250,
    });

    const { centerX, mirrorY, bottomPanelY } = this.layout;

    if (this.isSelectMode()) {
      this.playerContainer.setDepth(DEPTH_WIN);
      this.pulse(this.playerContainer, 1.06, 1.06);
      this.time.delayedCall(280, () => {
        AudioManager.play("stamp", { volume: 0.5 });
        this.track(
          showApprovedStamp(
            this,
            centerX,
            bottomPanelY,
            `★ ${t("global.modals.victory_tag").toUpperCase()} ★`,
          ),
        );
        this.time.delayedCall(700, () => this.onWinCallback?.());
      });
      return;
    }

    const axis = this.levelData?.axis || "vertical";
    const isVerticalFlip = axis === "vertical";

    this.playerContainer.setAlpha(0.75).setDepth(DEPTH_WIN);

    this.tweens.add({
      targets: this.originalContainer,
      y: mirrorY,
      duration: 900,
      ease: "Cubic.easeInOut",
    });

    this.tweens.add({
      targets: this.playerContainer,
      y: mirrorY,
      scaleX: isVerticalFlip ? 1 : -1,
      scaleY: isVerticalFlip ? -1 : 1,
      duration: 900,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        this.pulse(this.originalContainer, 1.08, 1.08);
        this.pulse(
          this.playerContainer,
          isVerticalFlip ? 1.08 : -1.08,
          isVerticalFlip ? -1.08 : 1.08,
        );

        this.time.delayedCall(300, () => {
          AudioManager.play("stamp", { volume: 0.5 });
          this.track(
            showApprovedStamp(
              this,
              centerX,
              mirrorY,
              `★ ${t("global.modals.victory_tag").toUpperCase()} ★`,
            ),
          );
          this.time.delayedCall(700, () => this.onWinCallback?.());
        });
      },
    });
  }
}
