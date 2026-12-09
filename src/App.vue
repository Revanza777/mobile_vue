<template>
  <RouterView />
  <div v-if="activityAlert.message" class="activity-alert-host">
    <p
      class="activity-alert"
      :class="`activity-alert--${activityAlert.type}`"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <i
        class="bi"
        :class="{
          'bi-check-circle-fill': activityAlert.type === 'success',
          'bi-cash-coin': activityAlert.type === 'expense',
          'bi-trash3-fill': activityAlert.type === 'delete',
        }"
        aria-hidden="true"
      ></i>
      <span>{{ activityAlert.message }}</span>
    </p>
  </div>
</template>

<script setup>
import { activityAlert } from './stores/activityAlert'
</script>

<style scoped>
.activity-alert-host {
  position: fixed;
  z-index: 1100;
  top: max(12px, env(safe-area-inset-top));
  left: 50%;
  width: min(calc(100vw - 24px), 388px);
  transform: translateX(-50%);
  pointer-events: none;
}

.activity-alert {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 9px;
  margin: 0;
  padding: 12px 14px;
  border: 1px solid;
  border-radius: 12px;
  box-shadow: 0 6px 18px rgb(28 25 23 / 18%);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.activity-alert .bi {
  flex: 0 0 auto;
  margin-top: 1px;
}

.activity-alert--success {
  border-color: #bbf7d0;
  background: #ecfdf3;
  color: #166534;
}

.activity-alert--expense {
  border-color: #fde68a;
  background: #fffbeb;
  color: #854d0e;
}

.activity-alert--delete {
  border-color: #fecaca;
  background: #fef2f2;
  color: #991b1b;
}
</style>
