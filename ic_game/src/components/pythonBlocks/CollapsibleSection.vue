<script setup>
import { isReducedMotion } from "../../utils/pythonBlocksMotion";

const onEnter = (el, done) => {
  if (isReducedMotion()) {
    done();
    return;
  }
  const height = el.scrollHeight;
  el.style.overflow = "hidden";
  el.style.height = "0px";
  el.style.opacity = "0";
  el.style.transition = "height 0.24s ease-out, opacity 0.24s ease-out";

  window.requestAnimationFrame(() => {
    el.style.height = `${height}px`;
    el.style.opacity = "1";
  });

  window.setTimeout(() => {
    el.style.height = "";
    el.style.overflow = "";
    el.style.transition = "";
    done();
  }, 250);
};

const onLeave = (el, done) => {
  if (isReducedMotion()) {
    done();
    return;
  }
  el.style.overflow = "hidden";
  el.style.height = `${el.scrollHeight}px`;
  el.style.opacity = "1";
  el.style.transition = "height 0.2s ease-in, opacity 0.2s ease-in";

  window.requestAnimationFrame(() => {
    el.style.height = "0px";
    el.style.opacity = "0";
  });

  window.setTimeout(() => {
    el.style.height = "";
    el.style.overflow = "";
    el.style.transition = "";
    done();
  }, 210);
};
</script>

<template>
  <Transition :css="false" @enter="onEnter" @leave="onLeave">
    <slot />
  </Transition>
</template>
