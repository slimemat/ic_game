import { onMounted, onUnmounted, ref } from "vue";

/**
 * Checks whether the browser supports the Fullscreen API.
 *
 * @param {Document | null} [doc]
 * @returns {boolean}
 */
export function isFullscreenSupported(
  doc = typeof document !== "undefined" ? document : null,
) {
  return Boolean(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
}

/**
 * Returns the currently fullscreened element, if any.
 *
 * @param {Document | null} [doc]
 * @returns {Element | null}
 */
export function getFullscreenElement(
  doc = typeof document !== "undefined" ? document : null,
) {
  if (!doc) return null;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

const isSupported = ref(isFullscreenSupported());
const isFullscreen = ref(Boolean(getFullscreenElement()));
let activeListeners = 0;

function syncFullscreenState() {
  isSupported.value = isFullscreenSupported();
  isFullscreen.value = Boolean(getFullscreenElement());
}

/**
 * Composable reativo para controle da Fullscreen API com sincronização
 * automática ao sair via ESC/F11 e fallback seguro para webkit/mobile.
 */
export function useFullscreen() {
  onMounted(() => {
    syncFullscreenState();
    if (typeof document !== "undefined") {
      if (activeListeners === 0) {
        document.addEventListener("fullscreenchange", syncFullscreenState);
        document.addEventListener(
          "webkitfullscreenchange",
          syncFullscreenState,
        );
      }
      activeListeners += 1;
    }
  });

  onUnmounted(() => {
    if (typeof document !== "undefined" && activeListeners > 0) {
      activeListeners -= 1;
      if (activeListeners === 0) {
        document.removeEventListener("fullscreenchange", syncFullscreenState);
        document.removeEventListener(
          "webkitfullscreenchange",
          syncFullscreenState,
        );
      }
    }
  });

  async function enterFullscreen() {
    if (typeof document === "undefined" || !isFullscreenSupported()) {
      return false;
    }
    const target = document.documentElement;
    if (!target) return false;
    try {
      if (typeof target.requestFullscreen === "function") {
        await target.requestFullscreen();
      } else if (typeof target.webkitRequestFullscreen === "function") {
        await target.webkitRequestFullscreen();
      } else {
        return false;
      }
      syncFullscreenState();
      return true;
    } catch {
      return false;
    }
  }

  async function exitFullscreen() {
    if (typeof document === "undefined" || !getFullscreenElement()) {
      return false;
    }
    try {
      if (typeof document.exitFullscreen === "function") {
        await document.exitFullscreen();
      } else if (typeof document.webkitExitFullscreen === "function") {
        await document.webkitExitFullscreen();
      } else {
        return false;
      }
      syncFullscreenState();
      return true;
    } catch {
      return false;
    }
  }

  async function toggleFullscreen() {
    if (getFullscreenElement()) {
      return exitFullscreen();
    }
    return enterFullscreen();
  }

  return {
    isSupported,
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
