<template>
  <img :src="getComputedSrc" :alt="icon" :title="imageTitle" />
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';

interface Props {
  icon:
    | 'timer icon'
    | 'route icon'
    | 'help icon'
    | 'miner icon'
    | 'farmer icon'
    | 'warrior icon'
    | 'trader icon'
    | 'adventurer icon'
    | 'settings icon'
    | 'ranged icon'
    | 'melee icon'
    | 'worker icon'
    | 'hunted icon';
}

const { icon } = defineProps<Props>();

const attrs = useAttrs();

const imageTitle = computed(() => {
  if (typeof attrs.title === 'string') {
    return attrs.title;
  }

  return icon;
});

const getComputedSrc = computed(() => `/images/${icon}.png`);
</script>
