/**
 * URLs de todos os áudios em src/assets/audio. Via glob, um arquivo ausente
 * (ex.: placeholder ainda não entregue) não quebra o build, só gera um aviso.
 */
const audioUrls = import.meta.glob("../../assets/audio/*.mp3", {
  eager: true,
  import: "default",
});

/**
 * Sons de UI tocados via Web Audio API (sem delay, permitem overlap).
 * Sons do Phaser (ex.: "win", "error") NÃO devem entrar aqui.
 * Para adicionar um som de UI: coloque <chave>.mp3 em src/assets/audio e
 * adicione a chave nesta lista.
 */
const UI_SOUND_KEYS = [
  "keyboard_sfx",
  "message_neutral",
  "reply_sfx",
  "telephone_ring",
  "suspicious_steps",
  "morning_cock",
  "rat_steps",
  "rat_squeaks",
  "swipe",
  "connect",
  "stamp",
];

/**
 * AudioManager - Singleton
 * Wrapper para facilitar o acesso aos sons do Phaser e UI Sounds nativos.
 */

class AudioManager {
  constructor() {
    if (AudioManager.instance) {
      return AudioManager.instance;
    }
    this.scene = null;

    // Configurações globais
    this.globalVolume = 1.0;
    this.muted = false;

    // Web Audio API para sons de UI (resolve problemas de delay em sons curtos e permite overlap)
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioContext();
    this.uiBuffers = {};
    this.activeUiSources = {};

    // Pré-carrega os sons para a memória
    UI_SOUND_KEYS.forEach((key) => {
      const url = audioUrls[`../../assets/audio/${key}.mp3`];
      if (url) this._loadUI(url, key);
      else console.warn(`[AudioManager] Áudio de UI '${key}' não encontrado.`);
    });

    AudioManager.instance = this;
  }

  init(scene) {
    this.scene = scene;
    if (this.scene && this.scene.sound) {
      this.scene.sound.mute = this.muted;
      this.scene.sound.volume = this.globalVolume;
    }
    console.log("[AudioManager] Inicializado com a cena:", scene.scene.key);
  }

  async _loadUI(url, key) {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      this.uiBuffers[key] = audioBuffer;
    } catch (e) {
      console.warn(`[AudioManager] Falha ao decodificar áudio ${key}:`, e);
    }
  }

  play(key, config = {}) {
    if (this.muted) return;

    const vol =
      (config.volume !== undefined ? config.volume : 1) * this.globalVolume;

    // 1) Se for um UI Sound, toca instantaneamente via Web Audio API (sem delay)
    if (this.uiBuffers[key]) {
      // Se o contexto foi suspenso pelo navegador, nós o acordamos
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }

      const source = this.audioCtx.createBufferSource();
      source.buffer = this.uiBuffers[key];
      source.loop = !!config.loop;

      const gainNode = this.audioCtx.createGain();
      gainNode.gain.value = vol;

      source.connect(gainNode);
      gainNode.connect(this.audioCtx.destination);
      source.start(0);

      // Salva referência caso precisemos parar depois (ex: loop de digitação)
      if (!this.activeUiSources[key]) {
        this.activeUiSources[key] = [];
      }
      this.activeUiSources[key].push(source);

      // Limpa a referência da memória quando terminar de tocar
      source.onended = () => {
        const index = this.activeUiSources[key].indexOf(source);
        if (index > -1) {
          this.activeUiSources[key].splice(index, 1);
        }
      };

      return source;
    }

    // 2) Tenta tocar via Phaser
    if (!this.scene) {
      console.warn(
        `[AudioManager] Tentativa de tocar o som Phaser '${key}' sem inicializar a cena.`,
      );
      return;
    }

    try {
      this.scene.sound.play(key, { ...config, volume: vol });
    } catch (e) {
      console.warn(
        `[AudioManager] Falha ao tentar tocar o áudio Phaser '${key}':`,
        e,
      );
    }
  }

  stop(key) {
    // Para UI sounds nativos
    if (this.activeUiSources[key]) {
      this.activeUiSources[key].forEach((source) => {
        try {
          source.stop();
        } catch (e) {}
      });
      this.activeUiSources[key] = [];
    }

    // Para sons do Phaser
    if (this.scene && this.scene.sound && this.scene.sound.sounds) {
      this.scene.sound.sounds.forEach((sound) => {
        if (sound.key === key) sound.stop();
      });
    }
  }

  stopAll() {
    if (this.scene && this.scene.sound && !this.scene.sound.pendingRemove) {
      try {
        this.scene.sound.stopAll();
      } catch {
        // Ignore stale Phaser sound manager during scene teardown
      }
    }
    Object.values(this.activeUiSources).forEach((sourceArray) => {
      sourceArray.forEach((source) => {
        try {
          source.stop();
        } catch (e) {}
      });
    });
    this.activeUiSources = {};
  }

  setVolume(volume) {
    this.globalVolume = Math.max(0, Math.min(1, volume));
    if (this.scene && this.scene.sound && !this.scene.sound.pendingRemove) {
      try {
        if (
          "masterVolumeNode" in this.scene.sound &&
          !this.scene.sound.masterVolumeNode
        ) {
          return;
        }
        this.scene.sound.volume = this.globalVolume;
      } catch {
        // Ignore stale Phaser sound manager during scene teardown
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.scene && this.scene.sound && !this.scene.sound.pendingRemove) {
      try {
        if (
          "masterMuteNode" in this.scene.sound &&
          !this.scene.sound.masterMuteNode
        ) {
          return this.muted;
        }
        this.scene.sound.mute = this.muted;
      } catch {
        // Ignore stale Phaser sound manager during scene teardown
      }
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }
}

const instance = new AudioManager();
export default instance;
