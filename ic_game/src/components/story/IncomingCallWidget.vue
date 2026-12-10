<script setup>
import { useI18n } from "vue-i18n";

defineProps({
  isActive: { type: Boolean, default: false },
});

const { t } = useI18n();
</script>

<template>
  <div class="incoming-call-card" :class="{ 'is-ringing': isActive }">
    <div class="phone-badge" aria-hidden="true">
      <!-- Ícone de telefone 8-bit simétrico (grade 16x16) -->
      <svg
        class="phone-pixel-icon"
        viewBox="0 0 16 16"
        width="22"
        height="22"
        shape-rendering="crispEdges"
      >
        <!-- Ondas de chamada -->
        <rect x="6" y="2" width="4" height="1" fill="#ffffff" opacity="0.9" />
        <rect x="5" y="3" width="1" height="1" fill="#ffffff" opacity="0.9" />
        <rect x="10" y="3" width="1" height="1" fill="#ffffff" opacity="0.9" />
        <rect x="7" y="4" width="2" height="1" fill="#ffffff" opacity="0.9" />

        <!-- Monofone em arco 8-bit -->
        <rect x="5" y="6" width="6" height="1" fill="#ffffff" />
        <rect x="3" y="7" width="10" height="2" fill="#ffffff" />
        <rect x="2" y="8" width="4" height="3" fill="#ffffff" />
        <rect x="10" y="8" width="4" height="3" fill="#ffffff" />
        <rect x="2" y="11" width="3" height="1" fill="#ffffff" />
        <rect x="11" y="11" width="3" height="1" fill="#ffffff" />
      </svg>
    </div>

    <div class="call-copy">
      <span class="call-title">
        {{
          isActive
            ? t("story.chat.incoming_call.ringing", {
                name: t("story.variables.managerName"),
              })
            : t("story.chat.incoming_call.answered", {
                name: t("story.variables.managerName"),
              })
        }}
      </span>
      <span class="call-status">
        {{
          isActive
            ? t("story.chat.incoming_call.status_ringing")
            : t("story.chat.incoming_call.status_answered")
        }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.incoming-call-card {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 12px;
  background: var(--color-valid-bg);
  border: 2px solid var(--color-valid-border);
  box-shadow: 0 3px 0 var(--color-valid-shadow);
  color: #14532d;
  max-width: 100%;
  transition: opacity 0.2s ease;
}

.incoming-call-card:not(.is-ringing) {
  opacity: 0.78;
}

.phone-badge {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--color-valid-border);
  border: 2px solid var(--color-valid-shadow);
  display: flex;
  align-items: center;
  justify-content: center;
}

.is-ringing .phone-badge {
  animation: call-pulse 0.85s ease-in-out infinite;
}

.is-ringing .phone-pixel-icon {
  animation: phone-wiggle 0.45s ease-in-out infinite;
}

.call-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.call-title {
  font-size: 0.88rem;
  font-weight: 700;
}

.call-status {
  font-size: 0.75rem;
  font-family: var(--font-mono);
  opacity: 0.85;
}

@keyframes call-pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.07);
  }
}

@keyframes phone-wiggle {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-8deg);
  }
  75% {
    transform: rotate(8deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-ringing .phone-badge,
  .is-ringing .phone-pixel-icon {
    animation: none;
  }
}
</style>
