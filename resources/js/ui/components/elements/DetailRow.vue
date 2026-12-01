<template>
  <div>
    <div class="text-left font-semibold">{{ label }}</div>
    <div class="inset-well detail-row p-1.5 text-left">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  label: string;
}

defineProps<Props>();
</script>
<style scoped>
.detail-row {
  text-box-trim: trim-both;
}
</style>
