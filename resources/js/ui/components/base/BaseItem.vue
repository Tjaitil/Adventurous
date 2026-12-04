<template>
  <component
    :is="isIneractive ? 'button' : 'div'"
    :class="[
      'item group relative flex items-center justify-center',
      size === 'sm'
        ? 'h-9 w-9'
        : 'h-(--item-wrapper-size) w-(--item-wrapper-size)',
      { 'u-focus-ring': showFocusStyle && isIneractive },
    ]"
    data-scoped-styled="true"
  >
    <figure
      class="relative"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <img
        :src="'/images/' + item + '.png'"
        :alt="t('game item')"
        :class="[
          'item-image mx-auto align-middle',
          size === 'sm'
            ? 'h-(--item-img-size-sm) w-(--item-img-size-sm)'
            : 'h-(--item-img-size) w-(--item-img-size)',
        ]"
      />
    </figure>
    <span
      v-if="showAmount && amount !== undefined"
      class="item_amount absolute top-0 right-0"
    >
      {{ itemAmountWithDelimiter }}
    </span>
    <ul
      ref="tooltipEl"
      popover="manual"
      class="item-tooltip bg-primary-800 min-h-20 max-w-[125px] border-2 border-black py-2 text-center text-xs text-inherit"
    >
      <li class="w-[120px]">
        <span class="tooltip_item">{{ jsUcWords(item) }}</span>
        <br />
        x {{ amount }}
      </li>
      <li
        v-if="item !== 'gold'"
        class="flex w-[120px] flex-row items-center justify-center gap-1"
      >
        <span class="item-price-label">{{ itemPrice }}</span>
        <img class="gold" src="/images/gold.png" :alt="$t('gold icon')" />
      </li>
    </ul>
  </component>
</template>

<script setup lang="ts">
import { jsUcWords } from '@/utilities/uppercase';
import { computed, watch, useId, useTemplateRef } from 'vue';
import { formatItemAmount } from '@/utilities/formatters';
import type { Item } from '@/types/Item';
import { itemPrices } from '@/clientScripts/inventory';
import { useI18n } from 'vue-i18n';

interface Props {
  disableTooltip?: boolean;
  item: Item['item'];
  amount?: number;
  showAmount?: boolean;
  showFocusStyle?: boolean;
  isIneractive?: boolean;
  size?: 'sm' | 'base';
}

const { t } = useI18n();

const {
  disableTooltip = false,
  showAmount = true,
  item,
  amount = undefined,
  showFocusStyle = true,
  isIneractive = true,
  size = 'base',
} = defineProps<Props>();

watch(
  () => disableTooltip,
  () => {
    if (disableTooltip) {
      tooltip.value?.hidePopover();
    }
  },
);

const itemAmountWithDelimiter = computed((): string | number => {
  if (amount === undefined) {
    return '';
  }
  return formatItemAmount(amount);
});

const tooltip = useTemplateRef<HTMLElement | null>('tooltipEl');
const anchorName = `--item-${useId()}`;

const itemPrice = computed(() => itemPrices.findItem(item));

const onMouseEnter = () => {
  if (!disableTooltip) {
    tooltip.value?.showPopover();
  }
};

const onMouseLeave = () => {
  if (!disableTooltip) {
    tooltip.value?.hidePopover();
  }
};
</script>
<style scoped>
.item figure {
  anchor-name: v-bind(anchorName);
}
.item-tooltip {
  position-anchor: v-bind(anchorName);
  position-area: right;
  position-try: flip-inline;
}

.item-price-label {
  text-box-trim: trim-end;
}
</style>
