import test from "node:test";
import assert from "node:assert/strict";
import {
  getFullscreenElement,
  isFullscreenSupported,
} from "./useFullscreen.js";

test("isFullscreenSupported: detecta suporte padrão, webkit e ausência de suporte", () => {
  assert.equal(isFullscreenSupported({ fullscreenEnabled: true }), true);
  assert.equal(isFullscreenSupported({ webkitFullscreenEnabled: true }), true);
  assert.equal(
    isFullscreenSupported({
      fullscreenEnabled: false,
      webkitFullscreenEnabled: false,
    }),
    false,
  );
  assert.equal(isFullscreenSupported(null), false);
});

test("getFullscreenElement: resolve elemento padrão, webkit e null", () => {
  const el = { id: "root" };
  assert.equal(getFullscreenElement({ fullscreenElement: el }), el);
  assert.equal(getFullscreenElement({ webkitFullscreenElement: el }), el);
  assert.equal(getFullscreenElement({ fullscreenElement: null }), null);
  assert.equal(getFullscreenElement(null), null);
});
