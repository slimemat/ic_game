import Phaser from "phaser";
import { ALL_LEVELS, DAYS, TOTAL_NORMAL } from "../data/pythonBlocks";
import {
  BLOCK_TYPES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CODE_FONT,
  HIGHLIGHT_COLOR,
  HIGHLIGHT_COLOR_HARD,
} from "../data/pythonBlocks/constants";
import {
  calculateResponsiveSceneLayout,
  lineToCode,
  validateLineBlocks,
} from "../logic/pythonBlocksRules";
import { pythonBlocksAudio } from "../../services/pythonBlocksAudio";
import { pythonBlocksConfig } from "../../services/pythonBlocksStorage";
import { isTouchDevice } from "../../utils/pythonBlocksMotion";

const IDLE_TYPING_PROMPT_MS = 2500;
const AUTO_TYPING_INTERVAL_MS = 55;
const BG_SYMBOLS = [
  "{ }",
  "( )",
  "=",
  ":",
  "+",
  "0",
  "1",
  "if",
  "for",
  "[ ]",
  "#",
];

export class PythonBlocksScene extends Phaser.Scene {
  /**
   * @param {object} options
   * @param {number} [options.initialLevel]
   * @param {object} [options.callbacks]
   * @param {Function} [options.translate]
   */
  constructor({ initialLevel = 0, callbacks = {}, translate = (k) => k } = {}) {
    super({ key: "PythonBlocksScene" });
    this.initialLevel = initialLevel;
    this.callbacks = callbacks;
    this.translate = translate;
  }

  emitCallback(name, payload) {
    const fn = this.callbacks && this.callbacks[name];
    if (typeof fn === "function") fn(payload);
  }

  init(data) {
    this.nivelAtual =
      data && typeof data.nivel === "number" ? data.nivel : this.initialLevel;
    this.currentLineIndex = 0;
    this.isTypingMode = false;
    this.charIndex = 0;

    this.nivel = ALL_LEVELS[this.nivelAtual] || ALL_LEVELS[0];
    this.codigoCompleto = this.nivel.linhas.map(lineToCode).join("\n");
    const vw = this.scale?.width || CANVAS_WIDTH;
    const vh = this.scale?.height || CANVAS_HEIGHT;
    this.layout = calculateResponsiveSceneLayout(
      this.nivel.linhas.length,
      vw,
      vh,
    );
    this.toque = isTouchDevice();
    this.limiteClique = this.toque ? 14 : 8;
    this.movimentoReduzido = Boolean(pythonBlocksConfig.reduzirMovimento);
    this.reiniciando = false;
    this.ehBug = this.nivel.tipo === "bug";
    this.faseBug = null;
    this.linhasBug = [];

    this.blocosPaleta = [];
    this.blocosMontados = [];
    this.objetosDaFase = [];
    this.slotAtual = null;
    this.areaSlot = null;
    this.brilhoSlot = null;
    this.numeroLinha = null;
    this.indicadorInsercao = null;
    this.emissor = null;
    this.txtIDE = null;
    this.painelIDE = null;

    this.digitacaoAutomatica = false;
    this.cursorVisivel = true;
    this.temporizadorAuto = null;
    this.temporizadorOcioso = null;
    this.temporizadorCursor = null;
    this.avisoDigitacao = null;
  }

  getTextResolution() {
    return typeof window !== "undefined"
      ? Math.min(window.devicePixelRatio || 1, 2)
      : 1;
  }

  create() {
    this.cameras.main.setBackgroundColor("#0f1722");
    if (!this.movimentoReduzido) {
      this.cameras.main.fadeIn(280, 15, 23, 34);
    }

    const vw = this.scale?.width || CANVAS_WIDTH;
    const vh = this.scale?.height || CANVAS_HEIGHT;
    this.layout = calculateResponsiveSceneLayout(
      this.nivel.linhas.length,
      vw,
      vh,
    );

    this.criarTexturas();
    this.criarAmbiente();

    this.emissor = this.add
      .particles(0, 0, "pb-particula", {
        speed: { min: 70, max: 200 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 650,
        gravityY: 120,
        tint: [0x2ecc71, 0x6ee7a0, 0xffffff],
        blendMode: "ADD",
        emitting: false,
      })
      .setDepth(20);

    this.rotuloPaleta = this.add
      .text(
        this.layout.padX,
        this.layout.paletaY - this.layout.blockHeight / 2 - 12,
        this.translate("pythonBlocks.scene.availableBlocks"),
        {
          fontFamily: CODE_FONT,
          fontSize: this.layout.isCompact ? "13px" : "15px",
          color: "#8b98a5",
          resolution: this.getTextResolution(),
        },
      )
      .setOrigin(0, 1);

    this.configurarInputBlocos();
    this.scale.on("resize", this.aoRedimensionar, this);
    this.registrarCleanup();

    this.emitCallback("onPhaseStarted", {
      id: this.nivel.id,
      nivel: this.nivelAtual,
      totalNiveis: ALL_LEVELS.length,
      totalNormais: TOTAL_NORMAL,
      hard: Boolean(this.nivel.hard),
      tipo: this.nivel.tipo || "normal",
      tempoLimite: this.nivel.tempoLimite || 0,
      dia: this.nivel.dia || 0,
      horario: this.nivel.horario || "",
      servicoNoDia: this.nivel.ordemNoDia || 0,
      totalNoDia: this.nivel.totalNoDia || 0,
      totalLinhas: this.ehBug ? 2 : this.nivel.linhas.length,
      respostas: this.nivel.linhas.map((l) => ({
        codigo: lineToCode(l),
        pecas: l.blocos.map((b) => b.texto),
      })),
    });
    this.emitCallback("onModeChanged", "blocos");

    if (this.ehBug) {
      this.rotuloPaleta.setVisible(false);
      this.iniciarCacaBug();
    } else {
      this.iniciarLinha(0);
    }
  }

  loadLevel(nivel) {
    if (!this.scene || this.reiniciando) return;
    if (this.movimentoReduzido) {
      this.scene.restart({ nivel });
      return;
    }
    this.reiniciando = true;
    this.cameras.main.fadeOut(200, 15, 23, 34);
    this.cameras.main.once(
      Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
      () => {
        if (this.scene) this.scene.restart({ nivel });
      },
    );
  }

  criarTexturas() {
    if (!this.textures.exists("pb-particula")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(4, 4, 4);
      g.generateTexture("pb-particula", 8, 8);
      g.destroy();
    }
    if (!this.textures.exists("pb-scanline")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x000000, 1);
      g.fillRect(0, 0, 4, 2);
      g.generateTexture("pb-scanline", 4, 4);
      g.destroy();
    }
  }

  criarAmbiente() {
    const quantidade = this.toque ? 8 : 16;
    const { width, height } = this.layout;
    for (let i = 0; i < quantidade; i++) {
      const x = Phaser.Math.Between(20, Math.max(40, width - 20));
      const y = Phaser.Math.Between(30, Math.max(60, height));
      const texto = this.add
        .text(x, y, Phaser.Utils.Array.GetRandom(BG_SYMBOLS), {
          fontFamily: CODE_FONT,
          fontSize: `${Phaser.Math.Between(14, 24)}px`,
          color: "#4cc9f0",
          resolution: this.getTextResolution(),
        })
        .setAlpha(0.06)
        .setDepth(-10);

      if (this.movimentoReduzido) continue;
      this.tweens.add({
        targets: texto,
        y: y - Phaser.Math.Between(60, 140),
        alpha: { from: 0.03, to: 0.09 },
        duration: Phaser.Math.Between(5000, 9000),
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  aoRedimensionar(gameSize) {
    if (!this.scene || !this.scene.isActive() || !this.nivel) return;
    this.layout = calculateResponsiveSceneLayout(
      this.nivel.linhas.length,
      gameSize.width,
      gameSize.height,
    );

    if (this.rotuloPaleta?.active) {
      this.rotuloPaleta.setPosition(
        this.layout.padX,
        this.layout.paletaY - this.layout.blockHeight / 2 - 12,
      );
    }

    if (this.slotAtual?.active && !this.isTypingMode) {
      const y = this.layout.lineY0 + this.currentLineIndex * this.layout.passo;
      const cx = this.layout.width / 2;
      this.slotAtual
        .setPosition(cx, y)
        .setSize(this.layout.slotW, this.layout.alturaSlot);
      this.brilhoSlot
        ?.setPosition(cx, y)
        .setSize(this.layout.slotW + 4, this.layout.alturaSlot + 4);
      this.areaSlot?.setTo(
        this.layout.padX,
        y - this.layout.passo / 2,
        this.layout.slotW,
        this.layout.passo,
      );
      this.numeroLinha?.setPosition(this.layout.lineNumX, y);
      this.organizarMontados();
      this.organizarPaleta(true);
    }

    if (this.painelIDE?.active) {
      this.painelIDE.setPosition(this.layout.width / 2, this.layout.height / 2);
    }
    if (this.avisoDigitacao?.active) {
      this.avisoDigitacao.setPosition(
        this.layout.width / 2,
        this.layout.height / 2,
      );
    }
  }

  registrarCleanup() {
    const cleanup = () => {
      this.scale?.off("resize", this.aoRedimensionar, this);
      if (this.input && this.input.keyboard) {
        this.input.keyboard.off("keydown", this.aoDigitar, this);
      }
      [
        this.temporizadorAuto,
        this.temporizadorOcioso,
        this.temporizadorCursor,
      ].forEach((timer) => timer && timer.remove(false));
      this.temporizadorAuto = null;
      this.temporizadorOcioso = null;
      this.temporizadorCursor = null;
      if (this.tweens) this.tweens.killAll();
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
  }

  iniciarCacaBug() {
    this.faseBug = "procurando";
    const { linha: alvo, blocos: blocosComBug } = this.nivel.defeito;

    this.emitCallback("onLineStarted", {
      indice: 0,
      destaque: alvo,
      isBugSearch: true,
    });

    this.nivel.linhas.forEach((linha, i) => {
      const y = this.layout.lineY0 + i * this.layout.passo;
      const tokens = i === alvo ? blocosComBug : linha.blocos;

      const slot = this.add
        .rectangle(
          this.layout.width / 2,
          y,
          this.layout.slotW,
          this.layout.alturaSlot,
          0x1b2a3a,
        )
        .setStrokeStyle(2, 0x30363d);
      const numero = this.add
        .text(this.layout.lineNumX, y, String(i + 1), {
          fontFamily: CODE_FONT,
          fontSize: this.layout.isCompact ? "15px" : "18px",
          color: "#5c6b7a",
          resolution: this.getTextResolution(),
        })
        .setOrigin(0, 0.5);

      const pecas = tokens.map((token) => {
        const peca = this.criarBloco(token);
        peca.disableInteractive();
        this.input.setDraggable(peca, false);
        return peca;
      });
      this.layoutRowBlocks(pecas, y, linha.indent, { immediate: true });

      slot.setInteractive({ useHandCursor: true });
      slot.on("pointerover", () => slot.setStrokeStyle(2, this.corDoSlot()));
      slot.on("pointerout", () => slot.setStrokeStyle(2, 0x30363d));
      slot.on("pointerup", () => this.aoEscolherLinha(i));

      this.linhasBug.push({ slot, numero, pecas });
    });
  }

  aoEscolherLinha(indice) {
    if (this.faseBug !== "procurando") return;

    if (indice !== this.nivel.defeito.linha) {
      this.emitCallback(
        "onLineMessage",
        this.translate("pythonBlocks.scene.bugWrongLine"),
      );
      pythonBlocksAudio.play("erro");
      if (!this.movimentoReduzido) {
        const { slot, pecas } = this.linhasBug[indice];
        this.cameras.main.shake(100, 0.002);
        this.tweens.add({
          targets: [slot, ...pecas],
          x: "+=6",
          duration: 50,
          yoyo: true,
          repeat: 2,
        });
      }
      return;
    }

    this.faseBug = "corrigindo";
    this.emitCallback("onLineMessage", "");
    pythonBlocksAudio.play("sucesso");

    this.linhasBug.forEach(({ slot, numero, pecas }, i) => {
      if (i === indice) {
        [slot, numero, ...pecas].forEach((o) => o.destroy());
        return;
      }
      slot.disableInteractive();
      this.objetosDaFase.push(slot, numero, ...pecas);
    });

    this.rotuloPaleta.setVisible(true);
    this.iniciarLinha(indice);
  }

  linhaAtual() {
    return this.nivel.linhas[this.currentLineIndex];
  }

  corDoSlot() {
    return this.nivel.hard ? HIGHLIGHT_COLOR_HARD : HIGHLIGHT_COLOR;
  }

  iniciarLinha(indice) {
    this.currentLineIndex = indice;
    const linha = this.linhaAtual();
    const y = this.layout.lineY0 + indice * this.layout.passo;
    const corSlot = this.corDoSlot();
    const cx = this.layout.width / 2;

    this.emitCallback("onLineStarted", {
      indice: this.ehBug ? 1 : indice,
      destaque: indice,
      isBugSearch: false,
    });

    this.slotAtual = this.add
      .rectangle(cx, y, this.layout.slotW, this.layout.alturaSlot, 0x1b2a3a)
      .setStrokeStyle(2, corSlot);
    this.brilhoSlot = this.add
      .rectangle(cx, y, this.layout.slotW + 4, this.layout.alturaSlot + 4)
      .setStrokeStyle(2, corSlot, 1)
      .setAlpha(0.2);
    this.areaSlot = new Phaser.Geom.Rectangle(
      this.layout.padX,
      y - this.layout.passo / 2,
      this.layout.slotW,
      this.layout.passo,
    );
    this.numeroLinha = this.add
      .text(this.layout.lineNumX, y, String(indice + 1), {
        fontFamily: CODE_FONT,
        fontSize: this.layout.isCompact ? "15px" : "18px",
        color: "#5c6b7a",
        resolution: this.getTextResolution(),
      })
      .setOrigin(0, 0.5);

    if (!this.movimentoReduzido) {
      this.slotAtual.setAlpha(0);
      this.tweens.add({ targets: this.slotAtual, alpha: 1, duration: 240 });
      this.tweens.add({
        targets: this.brilhoSlot,
        alpha: 0.85,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    const textos = Phaser.Utils.Array.Shuffle(
      linha.blocos.concat(linha.distratores || []),
    );
    this.blocosPaleta = textos.map((t) => this.criarBloco(t));
    this.blocosMontados = [];
    this.organizarPaleta(true);

    if (this.movimentoReduzido) return;
    this.blocosPaleta.forEach((b, i) => {
      b.setScale(0).setAlpha(0);
      this.tweens.add({
        targets: b,
        scale: 1,
        alpha: 1,
        duration: 260,
        delay: 40 * i,
        ease: "Back.easeOut",
      });
    });
  }

  criarBloco(token) {
    const t = this.add
      .text(0, 0, token.texto, {
        fontFamily: CODE_FONT,
        fontSize: `${this.layout.fontSize}px`,
        color: "#0b0f14",
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const larg = Math.ceil(t.width) + this.layout.blockPad * 2;
    const alt = this.layout.blockHeight;

    const forma = this.add.graphics();
    const bloco = this.add.container(0, 0, [forma, t]).setSize(larg, alt);

    bloco.texto = token.texto;
    bloco.tipo = token.tipo;
    bloco.larg = larg;
    bloco.baseScale = 1;
    bloco.noMontado = false;
    bloco.congelado = false;
    bloco.tweenPos = null;
    bloco.tweenEscala = null;
    bloco.tweenAngulo = null;
    bloco.redesenhar = (cor, borda) =>
      this.desenharPeca(forma, larg, cor, borda);
    bloco.redesenhar(BLOCK_TYPES[token.tipo].cor, 0xffffff);

    bloco.setInteractive({ useHandCursor: true });
    this.input.setDraggable(bloco);

    bloco.on("pointerover", () => this.escalar(bloco, 1.06));
    bloco.on("pointerout", () => this.escalar(bloco, 1));
    bloco.on("pointerup", (pointer) => {
      const moveu = Phaser.Math.Distance.Between(
        pointer.downX,
        pointer.downY,
        pointer.upX,
        pointer.upY,
      );
      if (moveu < this.limiteClique) this.aoClicarBloco(bloco);
    });

    return bloco;
  }

  desenharPeca(g, larg, cor, borda) {
    const w2 = larg / 2;
    const h2 = this.layout.blockHeight / 2;
    const r = this.layout.notchR;
    const pontos = [
      { x: -w2, y: -h2 },
      { x: w2, y: -h2 },
      { x: w2, y: -r },
    ];

    for (let a = -90; a <= 90; a += 15) {
      const rad = Phaser.Math.DegToRad(a);
      pontos.push({ x: w2 + r * Math.cos(rad), y: r * Math.sin(rad) });
    }
    pontos.push({ x: w2, y: h2 }, { x: -w2, y: h2 }, { x: -w2, y: r });

    for (let a = 90; a >= -90; a -= 15) {
      const rad = Phaser.Math.DegToRad(a);
      pontos.push({ x: -w2 + r * Math.cos(rad), y: r * Math.sin(rad) });
    }

    g.clear();
    g.fillStyle(cor, 1);
    g.fillPoints(pontos, true);
    g.lineStyle(2, borda, 1);
    g.strokePoints(pontos, true);
  }

  escalar(obj, valor) {
    if (this.movimentoReduzido || this.toque || !obj.active || obj.congelado) {
      return;
    }
    if (obj.tweenEscala) obj.tweenEscala.stop();
    obj.tweenEscala = this.tweens.add({
      targets: obj,
      scale: (obj.baseScale || 1) * valor,
      duration: 120,
      ease: "Sine.easeOut",
    });
  }

  configurarInputBlocos() {
    this.input.on("dragstart", (pointer, obj) => {
      this.pararMovimento(obj);
      obj.setDepth(10);
      this.escalar(obj, 1.08);
      pythonBlocksAudio.play("pegar");
    });

    this.input.on("drag", (pointer, obj, dragX, dragY) => {
      obj.x = dragX;
      obj.y = dragY;
      this.mostrarIndicador(obj);
    });

    this.input.on("dragend", (pointer, obj) => {
      obj.setDepth(0);
      this.escalar(obj, 1);
      this.ocultarIndicador();

      const moveu = Phaser.Math.Distance.Between(
        pointer.downX,
        pointer.downY,
        pointer.upX,
        pointer.upY,
      );
      if (moveu < this.limiteClique) {
        this.organizarMontados();
        this.organizarPaleta();
        return;
      }

      const soltouNoSlot = Phaser.Geom.Rectangle.Contains(
        this.areaSlot,
        obj.x,
        obj.y,
      );

      if (soltouNoSlot) {
        if (obj.noMontado) this.reordenarMontado(obj);
        else this.adicionarAoSlot(obj, this.indiceDeInsercao(obj.x));
      } else if (obj.noMontado) {
        this.removerDoSlot(obj);
      } else {
        this.organizarPaleta();
      }
    });
  }

  mostrarIndicador(obj) {
    if (!this.areaSlot || !this.slotAtual) return;
    const dentro = Phaser.Geom.Rectangle.Contains(this.areaSlot, obj.x, obj.y);
    this.slotAtual.setFillStyle(dentro ? 0x223a50 : 0x1b2a3a);

    if (!dentro) {
      this.ocultarIndicador();
      return;
    }

    const outros = this.blocosMontados.filter((b) => b !== obj);
    const indice = outros.filter((b) => b.x < obj.x).length;
    let x =
      this.layout.codeStartX + this.linhaAtual().indent * this.layout.indentPx;
    for (let i = 0; i < indice; i++) {
      x += outros[i].larg * (outros[i].baseScale || 1);
    }

    if (!this.indicadorInsercao) {
      this.indicadorInsercao = this.add
        .rectangle(
          x,
          this.slotAtual.y,
          4,
          this.layout.blockHeight + 4,
          0xffffff,
          0.9,
        )
        .setDepth(5);
    }
    this.indicadorInsercao.setPosition(x, this.slotAtual.y).setVisible(true);
  }

  ocultarIndicador() {
    if (this.indicadorInsercao) this.indicadorInsercao.setVisible(false);
    if (this.slotAtual) this.slotAtual.setFillStyle(0x1b2a3a);
  }

  aoClicarBloco(bloco) {
    if (this.isTypingMode || bloco.congelado) return;
    if (bloco.noMontado) this.removerDoSlot(bloco);
    else this.adicionarAoSlot(bloco, this.blocosMontados.length);
  }

  indiceDeInsercao(x) {
    return this.blocosMontados.filter((b) => b.x < x).length;
  }

  adicionarAoSlot(bloco, indice) {
    this.blocosPaleta = this.blocosPaleta.filter((b) => b !== bloco);
    this.blocosMontados.splice(indice, 0, bloco);
    bloco.noMontado = true;
    pythonBlocksAudio.play("encaixe");
    this.organizarMontados();
    this.organizarPaleta();
  }

  removerDoSlot(bloco, silencioso = false) {
    this.blocosMontados = this.blocosMontados.filter((b) => b !== bloco);
    this.blocosPaleta.push(bloco);
    bloco.noMontado = false;
    bloco.baseScale = 1;
    bloco.setScale(1);
    if (!silencioso) pythonBlocksAudio.play("clique");
    this.organizarMontados();
    this.organizarPaleta();
  }

  reordenarMontado(bloco) {
    this.blocosMontados = this.blocosMontados.filter((b) => b !== bloco);
    this.blocosMontados.splice(this.indiceDeInsercao(bloco.x), 0, bloco);
    pythonBlocksAudio.play("encaixe");
    this.organizarMontados();
  }

  undoLastBlock() {
    if (this.isTypingMode || this.blocosMontados.length === 0) return;
    this.removerDoSlot(this.blocosMontados[this.blocosMontados.length - 1]);
  }

  layoutRowBlocks(blocks, y, indent = 0, { immediate = false } = {}) {
    if (!blocks.length) return;
    const startX = this.layout.codeStartX + indent * this.layout.indentPx;
    const maxRight = this.layout.padX + this.layout.slotW - 10;
    const availableW = Math.max(120, maxRight - startX);
    const totalW = blocks.reduce((acc, b) => acc + b.larg, 0);
    const rowScale =
      totalW > availableW && totalW > 0
        ? Math.max(0.58, availableW / totalW)
        : 1;

    let x = startX;
    blocks.forEach((b) => {
      b.baseScale = rowScale;
      b.setScale(rowScale);
      const stepW = b.larg * rowScale;
      this.moverPara(
        b,
        x + stepW / 2,
        y,
        immediate,
        immediate ? "Sine.easeOut" : "Back.easeOut",
      );
      x += stepW;
    });
  }

  organizarMontados() {
    if (!this.slotAtual) return;
    this.layoutRowBlocks(
      this.blocosMontados,
      this.slotAtual.y,
      this.linhaAtual().indent,
    );
  }

  organizarPaleta(imediato = false) {
    const startX = this.layout.padX;
    const maxRight = this.layout.width - this.layout.padX;
    const rowStep = this.layout.blockHeight + 10;
    const gap = this.layout.notchR * 2 + 6;

    let x = startX;
    let y = this.layout.paletaY;
    this.blocosPaleta.forEach((b) => {
      b.baseScale = 1;
      b.setScale(1);
      if (x + b.larg > maxRight && x > startX) {
        x = startX;
        y += rowStep;
      }
      this.moverPara(b, x + b.larg / 2, y, imediato);
      x += b.larg + gap;
    });
  }

  pararMovimento(obj) {
    if (obj.tweenPos) {
      obj.tweenPos.stop();
      obj.tweenPos = null;
    }
  }

  moverPara(obj, x, y, imediato = false, ease = "Sine.easeOut") {
    this.pararMovimento(obj);
    if (imediato || this.movimentoReduzido) {
      obj.setPosition(x, y);
      return;
    }
    obj.tweenPos = this.tweens.add({ targets: obj, x, y, duration: 200, ease });
  }

  clearCurrentLine() {
    if (this.isTypingMode) return;
    [...this.blocosMontados].forEach((b) => this.removerDoSlot(b, true));
    pythonBlocksAudio.play("clique");
    this.emitCallback("onLineMessage", "");
  }

  validateLine({ alwaysRight = false } = {}) {
    if (this.isTypingMode) return;

    if (this.ehBug && this.faseBug === "procurando") {
      if (alwaysRight) {
        this.aoEscolherLinha(this.nivel.defeito.linha);
        return;
      }
      this.emitCallback(
        "onLineMessage",
        this.translate("pythonBlocks.scene.bugSelectLine"),
      );
      return;
    }

    if (alwaysRight) {
      this.congelarLinha();
      return;
    }

    const montado = this.blocosMontados.map((b) => b.texto);
    const { empty, valid } = validateLineBlocks(
      montado,
      this.linhaAtual().blocos,
    );

    if (empty) {
      this.mostrarErro(this.translate("pythonBlocks.scene.emptyLineError"));
      return;
    }

    if (valid) this.congelarLinha();
    else
      this.mostrarErro(this.translate("pythonBlocks.scene.wrongBlocksError"));
  }

  mostrarErro(msg) {
    this.emitCallback("onLineMessage", msg);
    pythonBlocksAudio.play("erro");
    if (this.movimentoReduzido) return;

    this.cameras.main.shake(120, 0.003);
    this.blocosMontados.forEach((b) => {
      b.redesenhar(0xff6b6b, 0xffffff);
      if (b.tweenAngulo) b.tweenAngulo.stop();
      b.tweenAngulo = this.tweens.add({
        targets: b,
        angle: { from: -4, to: 4 },
        duration: 60,
        yoyo: true,
        repeat: 3,
        onComplete: () => b.setAngle(0),
      });
      this.time.delayedCall(450, () => {
        if (b.active && b.noMontado && !b.congelado) {
          b.redesenhar(BLOCK_TYPES[b.tipo].cor, 0xffffff);
        }
      });
    });
  }

  celebrarLinha() {
    pythonBlocksAudio.play("sucesso");
    if (this.movimentoReduzido) return;

    const y = this.slotAtual.y;
    const varredura = this.add
      .rectangle(
        this.layout.padX,
        y,
        70,
        this.layout.alturaSlot,
        0xffffff,
        0.35,
      )
      .setDepth(15);
    this.tweens.add({
      targets: varredura,
      x: this.layout.width - this.layout.padX,
      alpha: 0,
      duration: 520,
      ease: "Sine.easeIn",
      onComplete: () => varredura.destroy(),
    });
    this.blocosMontados.forEach((b) => this.emissor.explode(8, b.x, y));
  }

  congelarLinha() {
    this.celebrarLinha();

    this.tweens.killTweensOf(this.brilhoSlot);
    this.brilhoSlot.destroy();
    this.slotAtual
      .setFillStyle(0x12351f)
      .setStrokeStyle(2, 0x2ecc71)
      .setAlpha(0.7);

    this.blocosMontados.forEach((b) => {
      if (b.tweenAngulo) b.tweenAngulo.stop();
      if (b.tweenEscala) b.tweenEscala.stop();
      b.setAngle(0).setScale(b.baseScale || 1);
      b.congelado = true;
      b.redesenhar(BLOCK_TYPES[b.tipo].cor, 0x2ecc71);
      b.setAlpha(0.6);
      b.disableInteractive();
      this.objetosDaFase.push(b);
    });
    this.objetosDaFase.push(this.slotAtual, this.numeroLinha);

    this.blocosPaleta.forEach((b) => b.destroy());
    this.blocosPaleta = [];
    this.blocosMontados = [];

    if (this.ehBug) {
      this.iniciarTransicaoHacker();
      return;
    }

    const proxima = this.currentLineIndex + 1;
    if (proxima < this.nivel.linhas.length) this.iniciarLinha(proxima);
    else this.iniciarTransicaoHacker();
  }

  iniciarTransicaoHacker() {
    this.isTypingMode = true;
    this.emitCallback("onModeChanged", "transicao");
    this.emitCallback("onLineMessage", "");
    this.rotuloPaleta.setVisible(false);

    const sumir = this.objetosDaFase;

    this.tweens.add({
      targets: sumir,
      alpha: 0,
      y: "-=24",
      duration: this.movimentoReduzido ? 1 : 500,
      delay: (alvo, chave, valor, indice) =>
        this.movimentoReduzido ? 0 : indice * 40,
      onComplete: () => {
        sumir.forEach((o) => o.destroy());
        this.objetosDaFase = [];
        this.criarPainelIDE();
        this.ativarFakeTyping();
      },
    });
  }

  criarPainelIDE() {
    const panelW = this.layout.slotW;
    const panelH = Math.min(this.layout.height - 24, 440);
    const barH = 34;
    const barY = -panelH / 2 + barH / 2;

    const painel = this.add
      .container(this.layout.width / 2, this.layout.height / 2)
      .setAlpha(0);

    const corpo = this.add
      .rectangle(0, 0, panelW, panelH, 0x0d1117)
      .setStrokeStyle(2, 0x30363d);
    const barra = this.add.rectangle(0, barY, panelW, barH, 0x161b22);
    const pontos = [0xff5f56, 0xffbd2e, 0x27c93f].map((cor, i) =>
      this.add.circle(-panelW / 2 + 20 + i * 20, barY, 5.5, cor),
    );
    const titulo = this.add
      .text(0, barY, this.nivel.arquivo, {
        fontFamily: CODE_FONT,
        fontSize: this.layout.isCompact ? "12px" : "14px",
        color: "#8b98a5",
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);

    this.txtIDE = this.add.text(-panelW / 2 + 18, barY + barH + 14, "█", {
      fontFamily: CODE_FONT,
      fontSize: this.layout.isCompact ? "15px" : "22px",
      color: "#3fb950",
      lineSpacing: this.layout.isCompact ? 6 : 10,
      wordWrap: { width: Math.max(180, panelW - 36) },
      resolution: this.getTextResolution(),
    });
    const linhas = this.add
      .tileSprite(0, 0, panelW, panelH, "pb-scanline")
      .setAlpha(0.12);

    painel.add([corpo, barra, ...pontos, titulo, this.txtIDE, linhas]);
    this.painelIDE = painel;

    painel.setScale(this.movimentoReduzido ? 1 : 0.96);
    this.tweens.add({
      targets: painel,
      alpha: 1,
      scale: 1,
      duration: this.movimentoReduzido ? 1 : 400,
      ease: "Back.easeOut",
    });

    this.temporizadorCursor = this.time.addEvent({
      delay: 480,
      loop: true,
      callback: () => {
        this.cursorVisivel = !this.cursorVisivel;
        if (this.isTypingMode) this.renderizarIDE();
      },
    });
  }

  renderizarIDE() {
    const cursor = this.cursorVisivel ? "█" : " ";
    this.txtIDE.setText(this.codigoCompleto.slice(0, this.charIndex) + cursor);
  }

  ativarFakeTyping() {
    this.charIndex = 0;
    this.criarAvisoDigitacao();
    this.emitCallback("onModeChanged", "digitando");
    this.emitirProgresso();

    if (this.toque) {
      this.startAutoTyping();
      return;
    }

    this.input.keyboard.on("keydown", this.aoDigitar, this);
    this.agendarAvisoDigitacao();
  }

  startAutoTyping() {
    if (!this.isTypingMode || !this.txtIDE || this.digitacaoAutomatica) return;

    this.digitacaoAutomatica = true;
    if (this.input.keyboard) {
      this.input.keyboard.off("keydown", this.aoDigitar, this);
    }
    this.cancelarAvisoDigitacao();
    this.emitCallback("onAutoTyping", true);

    this.temporizadorAuto = this.time.addEvent({
      delay: AUTO_TYPING_INTERVAL_MS,
      loop: true,
      callback: () => {
        pythonBlocksAudio.play("tecla");
        this.avancarDigitacao();
      },
    });
  }

  aoDigitar() {
    if (!this.isTypingMode) return;
    pythonBlocksAudio.play("tecla");
    if (!this.movimentoReduzido) this.cameras.main.shake(40, 0.0006);
    this.agendarAvisoDigitacao();
    this.avancarDigitacao();
  }

  avancarDigitacao() {
    if (!this.isTypingMode) return;

    const avanco = Phaser.Math.Between(1, 3);
    this.charIndex = Math.min(
      this.charIndex + avanco,
      this.codigoCompleto.length,
    );
    this.renderizarIDE();
    this.emitirProgresso();

    if (this.charIndex >= this.codigoCompleto.length) this.finalizarDigitacao();
  }

  emitirProgresso() {
    this.emitCallback("onTypingProgress", {
      atual: this.charIndex,
      total: this.codigoCompleto.length,
    });
  }

  criarAvisoDigitacao() {
    const boxW = Math.min(this.layout.slotW, 560);
    const fundo = this.add
      .rectangle(0, 0, boxW, 64, 0x000000, 0.82)
      .setStrokeStyle(2, 0x3fb950);
    const texto = this.add
      .text(0, 0, this.translate("pythonBlocks.scene.typingPrompt"), {
        fontFamily: CODE_FONT,
        fontSize: this.layout.isCompact ? "15px" : "20px",
        color: "#3fb950",
        wordWrap: { width: boxW - 24 },
        align: "center",
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);

    this.avisoDigitacao = this.add
      .container(this.layout.width / 2, this.layout.height / 2, [fundo, texto])
      .setDepth(30)
      .setAlpha(0);

    if (this.movimentoReduzido) return;
    this.tweens.add({
      targets: texto,
      scale: { from: 1, to: 1.05 },
      duration: 700,
      yoyo: true,
      repeat: -1,
    });
  }

  agendarAvisoDigitacao() {
    this.cancelarAvisoDigitacao();
    this.temporizadorOcioso = this.time.delayedCall(IDLE_TYPING_PROMPT_MS, () =>
      this.exibirAviso(true),
    );
  }

  cancelarAvisoDigitacao() {
    if (this.temporizadorOcioso) {
      this.temporizadorOcioso.remove(false);
      this.temporizadorOcioso = null;
    }
    this.exibirAviso(false);
  }

  exibirAviso(visivel) {
    if (!this.avisoDigitacao) return;
    this.tweens.killTweensOf(this.avisoDigitacao);
    this.tweens.add({
      targets: this.avisoDigitacao,
      alpha: visivel ? 1 : 0,
      duration: 180,
    });
  }

  finalizarDigitacao() {
    this.isTypingMode = false;
    if (this.input.keyboard) {
      this.input.keyboard.off("keydown", this.aoDigitar, this);
    }
    [this.temporizadorAuto, this.temporizadorCursor].forEach(
      (t) => t && t.remove(false),
    );
    this.temporizadorAuto = null;
    this.temporizadorCursor = null;
    this.cancelarAvisoDigitacao();
    this.txtIDE.setText(this.codigoCompleto);
    this.emitCallback("onModeChanged", "concluido");

    this.time.delayedCall(600, () =>
      this.emitCallback("onVictory", {
        saida: this.nivel.saida,
      }),
    );
  }
}
