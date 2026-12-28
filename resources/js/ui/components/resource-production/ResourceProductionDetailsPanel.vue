<template>
  <div v-if="selectedType" class="flex flex-col justify-start gap-3">
    <p class="space-x-2 text-center">
      <span class="text-lg font-bold">{{ jsUcWords(selectedType) }}</span>
    </p>
    <div class="flex flex-row items-center gap-2">
      <BaseIcon icon="timer" class="size-8" />
      <span>{{ time }} {{ $t('s') }}</span>
    </div>
    <DetailRow :label="$t('Efficiency level reduction')">
      <span>- {{ baseReduction }}{{ $t('s') }} & - </span>
      <span>{{ perWorkforce }}{{ $t('s') }}</span
      >&nbsp;
      <span>{{ $t('each worker') }}</span>
    </DetailRow>
    <DetailRow :label="$t('Location')">
      <span>{{ formatLocationName(location ?? '') }}</span>
    </DetailRow>
    <DetailRow
      :label="$t('Level required')"
      :class="{ 'not-able-color': !hasRequiredLevel }"
    >
      <span>{{ levelRequired }}</span>
    </DetailRow>
    <DetailRow :label="$t('Experience')">
      <span>{{ experience }}</span>
    </DetailRow>
    <slot name="cost" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { jsUcWords } from '@/utilities/uppercase';
import { formatLocationName } from '@/utilities/formatters';
import { useSkillsStore } from '@/ui/stores/SkillsStore';
import BaseIcon from '../base/BaseIcon.vue';
import DetailRow from '../elements/DetailRow.vue';

interface Props {
  actionTypeLabel: string;
  skill: 'farmer' | 'miner';
  selectedType: string | null;
  levelRequired: number | null;
  time: number | null;
  experience: number | null;
  location: string | null;
  efficiencyLevel: number;
}

const props = defineProps<Props>();

const skillsStore = useSkillsStore();

const hasRequiredLevel = computed(() => {
  if (props.levelRequired === null) {
    return true;
  }
  return props.skill === 'farmer'
    ? skillsStore.hasRequiredFarmerLevel(props.levelRequired)
    : skillsStore.hasRequiredMinerLevel(props.levelRequired);
});

const baseReduction = computed(() =>
  props.time === null
    ? '0.00'
    : (props.time * (props.efficiencyLevel * 0.01)).toFixed(2),
);

const perWorkforce = computed(() =>
  props.time === null ? '0.00' : (props.time * 0.005).toFixed(2),
);
</script>
