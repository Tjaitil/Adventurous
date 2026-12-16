<template>
  <canvas
    :id
    :tabindex="focusable ? -1 : undefined"
    width="700"
    height="400"
    class="image-crisp absolute left-0"
    :class="{ 'outline-none': focusable }"
  ></canvas>
</template>

<script setup lang="ts" vapor>
interface Props {
  id: string;
  focusable?: boolean;
}

defineProps<Props>();
</script>
