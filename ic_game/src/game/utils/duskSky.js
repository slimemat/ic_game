/**
 * Utilitário compartilhado para o efeito de entardecer em gradiente baseado em tempo ativo.
 *
 * Mantém a regra de tempo e as cores em uma fonte única para que todas as cenas com
 * cenário de escritório/céu/nuvens (PatternRecognition, MatrixMirror, etc.) compartilhem
 * a mesma transição visual.
 */

export const DUSK_DELAY_MS = 10_000;
export const DUSK_RAMP_MS = 50_000;
export const DUSK_TOTAL_MS = DUSK_DELAY_MS + DUSK_RAMP_MS;

export const DUSK_REGISTRY_ENABLED_KEY = "duskEnabled";
export const DUSK_REGISTRY_ELAPSED_KEY = "duskElapsedMs";

const GLOW_TEX_KEY = "dusk_grad_glow";
const DEEP_TEX_KEY = "dusk_grad_deep";
const GRADIENT_WIDTH = 4;
const GRADIENT_HEIGHT = 128;

const GLOW_STOPS = Object.freeze([
  [0.0, "#4f7fc7"],
  [0.42, "#c08497"],
  [0.72, "#f79d65"],
  [1.0, "#ffd166"],
]);

const DEEP_STOPS = Object.freeze([
  [0.0, "#2e3163"],
  [0.45, "#8b4c7a"],
  [0.78, "#f97316"],
  [1.0, "#fb923c"],
]);

const CLOUD_DAY_COLOR = 0xffffff;
const CLOUD_WARM_COLOR = 0xffdfb0;
const CLOUD_SUNSET_COLOR = 0xfdb48a;

const MAX_GLOW_ALPHA = 0.92;
const MAX_DEEP_ALPHA = 0.62;
const MAX_ROOM_ALPHA = 0.08;

/**
 * Converte tempo ativo acumulado (ms) em progresso normalizado [0, 1].
 * Fica em 0 durante os primeiros DUSK_DELAY_MS e sobe em smoothstep até DUSK_TOTAL_MS.
 *
 * @param {number} elapsedMs
 * @returns {number}
 */
export function computeDuskProgress(elapsedMs) {
  const safeMs = Math.max(0, Number(elapsedMs) || 0);
  if (safeMs <= DUSK_DELAY_MS) return 0;
  const raw = Math.min(1, (safeMs - DUSK_DELAY_MS) / DUSK_RAMP_MS);
  // smoothstep: início e chegada ao limite suaves
  return raw * raw * (3 - 2 * raw);
}

/**
 * Interpola linearmente duas cores hexadecimais RGB (0xRRGGBB).
 *
 * @param {number} fromHex
 * @param {number} toHex
 * @param {number} t
 * @returns {number}
 */
export function interpolateHexColor(fromHex, toHex, t) {
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  const fr = (fromHex >> 16) & 0xff;
  const fg = (fromHex >> 8) & 0xff;
  const fb = fromHex & 0xff;
  const tr = (toHex >> 16) & 0xff;
  const tg = (toHex >> 8) & 0xff;
  const tb = toHex & 0xff;

  const r = Math.round(fr + (tr - fr) * k);
  const g = Math.round(fg + (tg - fg) * k);
  const b = Math.round(fb + (tb - fb) * k);

  return (r << 16) | (g << 8) | b;
}

/**
 * Garante que a textura de gradiente vertical exista no texture manager da cena.
 * @param {import("phaser").Scene} scene
 * @param {string} key
 * @param {ReadonlyArray<[number, string]>} stops
 */
function ensureVerticalGradientTexture(scene, key, stops) {
  if (!scene?.textures || scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(
    key,
    GRADIENT_WIDTH,
    GRADIENT_HEIGHT,
  );
  if (!canvasTex) return;

  const ctx = canvasTex.getContext();
  const gradient = ctx.createLinearGradient(0, 0, 0, GRADIENT_HEIGHT);
  for (const [offset, color] of stops) {
    gradient.addColorStop(offset, color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GRADIENT_WIDTH, GRADIENT_HEIGHT);
  canvasTex.refresh();
  // Filtro bilinear (valor 0) para o gradiente esticado ficar liso mesmo em cenas pixelArt
  canvasTex.setFilter(0);
}

/**
 * Cria as camadas de gradiente de pôr do sol atrás das nuvens e o sutil tint da sala.
 *
 * @param {import("phaser").Scene} scene
 * @param {number} width
 * @param {number} height
 * @param {{ depthClouds: number, depthDimmer: number }} depths
 * @returns {{ glow: any, deep: any, room: any }}
 */
export function createDuskSkyLayers(
  scene,
  width,
  height,
  { depthClouds, depthDimmer },
) {
  ensureVerticalGradientTexture(scene, GLOW_TEX_KEY, GLOW_STOPS);
  ensureVerticalGradientTexture(scene, DEEP_TEX_KEY, DEEP_STOPS);

  const track = (obj) =>
    typeof scene.track === "function" ? scene.track(obj) : obj;

  const glow = scene.textures?.exists(GLOW_TEX_KEY)
    ? track(
        scene.add
          .image(width / 2, height / 2, GLOW_TEX_KEY)
          .setDisplaySize(width, height)
          .setAlpha(0)
          .setDepth(depthClouds - 0.2),
      )
    : null;

  const deep = scene.textures?.exists(DEEP_TEX_KEY)
    ? track(
        scene.add
          .image(width / 2, height / 2, DEEP_TEX_KEY)
          .setDisplaySize(width, height)
          .setAlpha(0)
          .setDepth(depthClouds - 0.1),
      )
    : null;

  const room = track(
    scene.add
      .rectangle(width / 2, height / 2, width, height, 0x0f172a, 0)
      .setDepth(depthDimmer + 0.1),
  );

  const layers = { glow, deep, room };
  const elapsed = Number(scene.registry?.get(DUSK_REGISTRY_ELAPSED_KEY)) || 0;
  const enabled = Boolean(scene.registry?.get(DUSK_REGISTRY_ENABLED_KEY));
  const initialProgress = enabled ? computeDuskProgress(elapsed) : 0;
  applyDuskSkyState(layers, scene.clouds, initialProgress);

  return layers;
}

/**
 * Aplica o progresso do pôr do sol [0, 1] às camadas de gradiente, nuvens e sala.
 *
 * @param {{ glow?: any, deep?: any, room?: any } | null} layers
 * @param {Array<any>} clouds
 * @param {number} progress
 */
export function applyDuskSkyState(layers, clouds, progress) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const glowAlpha = p * MAX_GLOW_ALPHA;
  const deepAlpha = p <= 0.25 ? 0 : ((p - 0.25) / 0.75) * MAX_DEEP_ALPHA;
  const roomAlpha = p <= 0.45 ? 0 : ((p - 0.45) / 0.55) * MAX_ROOM_ALPHA;

  if (layers?.glow && layers.glow.active !== false) {
    layers.glow.setAlpha(glowAlpha);
  }
  if (layers?.deep && layers.deep.active !== false) {
    layers.deep.setAlpha(deepAlpha);
  }
  if (layers?.room && layers.room.active !== false) {
    layers.room.setAlpha(roomAlpha);
  }

  if (!Array.isArray(clouds) || !clouds.length) return;

  let cloudTint = CLOUD_DAY_COLOR;
  if (p > 0) {
    cloudTint =
      p <= 0.5
        ? interpolateHexColor(CLOUD_DAY_COLOR, CLOUD_WARM_COLOR, p / 0.5)
        : interpolateHexColor(
            CLOUD_WARM_COLOR,
            CLOUD_SUNSET_COLOR,
            (p - 0.5) / 0.5,
          );
  }

  for (const cloud of clouds) {
    if (!cloud || cloud.active === false) continue;
    if (p <= 0.001) {
      cloud.clearTint();
    } else {
      cloud.setTint(cloudTint);
    }
  }
}

/**
 * Avança o timer ativo do pôr do sol no registry da cena e atualiza os visuais.
 * Sobrevive a trocas de nível dentro da mesma etapa.
 *
 * @param {import("phaser").Scene & { duskLayers?: any, clouds?: any[] }} scene
 * @param {number} deltaMs
 * @param {{ locked?: boolean }} [options]
 */
export function advanceDuskController(scene, deltaMs, { locked = false } = {}) {
  if (!scene?.registry) return;
  const enabled = Boolean(scene.registry.get(DUSK_REGISTRY_ENABLED_KEY));
  if (!enabled) {
    applyDuskSkyState(scene.duskLayers, scene.clouds, 0);
    return;
  }

  let elapsed = Number(scene.registry.get(DUSK_REGISTRY_ELAPSED_KEY)) || 0;
  if (!locked && deltaMs > 0 && elapsed < DUSK_TOTAL_MS) {
    elapsed = Math.min(DUSK_TOTAL_MS, elapsed + deltaMs);
    scene.registry.set(DUSK_REGISTRY_ELAPSED_KEY, elapsed);
  }

  applyDuskSkyState(
    scene.duskLayers,
    scene.clouds,
    computeDuskProgress(elapsed),
  );
}

/**
 * Calcula o estado visual contínuo do céu (dia, entardecer, noite, arco do sol e lua)
 * para um horário em minutos desde 00:00.
 *
 * - 06:00–15:59: céu diurno azul claro, sol em arco, sem lua nem estrelas.
 * - 16:00–18:00: entardecer gradual, sol descendo no horizonte.
 * - >= 18:00 (ou forceNight/isOvertime): noite com estrelas e lua.
 *
 * @param {number} minutesOfDay
 * @param {{ isOvertime?: boolean }} [options]
 */
export function computeSkyStateForMinutes(
  minutesOfDay,
  { isOvertime = false } = {},
) {
  const mins = (((Number(minutesOfDay) || 0) % 1440) + 1440) % 1440;

  // Arco do sol entre 06:00 (360) e 18:00 (1080)
  const sunT = Math.max(0, Math.min(1, (mins - 360) / 720));
  const solX = 12 + sunT * 76; // 12vw -> 88vw
  // Parábola invertida: pico ao meio-dia (~10vh), horizonte às 06h/18h (~54vh)
  const arcLift = 4 * sunT * (1 - sunT);
  const solY = 54 - arcLift * 44;

  if (isOvertime || mins >= 1110) {
    return {
      dia: 0,
      entardecer: mins < 1140 && !isOvertime ? 0.35 : 0.08,
      noite: 1,
      estrelas: 1,
      luzes: 0.95,
      cloudsOpacity: 0.18,
      solX,
      solY: 66,
      solOpacity: 0,
      luaY: 12,
      luaOpacity: 1,
      cityOpacity: 0.95,
    };
  }

  // Dia claro (06:00–15:59): céu azul, nuvens vivas, sem lua nem estrelas
  if (mins >= 360 && mins < 960) {
    return {
      dia: 1,
      entardecer: 0,
      noite: 0,
      estrelas: 0,
      luzes: 0,
      cloudsOpacity: 0.92,
      solX,
      solY,
      solOpacity: 1,
      luaY: 52,
      luaOpacity: 0,
      cityOpacity: 0.12,
    };
  }

  // Entardecer gradual (16:00–18:30)
  if (mins >= 960 && mins < 1110) {
    const duskT = (mins - 960) / 150;
    const nightT = duskT <= 0.65 ? 0 : (duskT - 0.65) / 0.35;
    return {
      dia: Math.max(0, 1 - duskT * 1.1),
      entardecer: Math.min(1, duskT * 1.15) * (1 - nightT * 0.65),
      noite: nightT * 0.85,
      estrelas: nightT * 0.75,
      luzes: duskT * 0.8,
      cloudsOpacity: Math.max(0.28, 0.92 - duskT * 0.55),
      solX,
      solY: Math.min(64, solY + duskT * 12),
      solOpacity: Math.max(0, 1 - nightT * 1.2),
      luaY: 52 - nightT * 38,
      luaOpacity: nightT,
      cityOpacity: 0.12 + duskT * 0.8,
    };
  }

  // Madrugada (00:00–05:59)
  return {
    dia: 0,
    entardecer: 0,
    noite: 1,
    estrelas: 1,
    luzes: 0.85,
    cloudsOpacity: 0.15,
    solX: 12,
    solY: 66,
    solOpacity: 0,
    luaY: 14,
    luaOpacity: 1,
    cityOpacity: 0.92,
  };
}
