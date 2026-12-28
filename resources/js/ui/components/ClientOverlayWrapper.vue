<!-- eslint-disable vue/no-v-html -->
<template>
  <div>
    <div v-show="isOpen" id="news"></div>
    <div
      v-show="isOpen"
      id="news_content"
      ref="newsContent"
      class="app-surface gap-x-2 outline-none"
      tabindex="-1"
    >
      <button
        type="button"
        class="cont_exit absolute top-4 right-4"
        @click="internalClose"
      >
        <img
          src="/images/exit.png"
          :alt="$t('Close icon')"
          width="20px"
          height="20px"
        />
      </button>
      <div class="flex grow">
        <div id="news_content_side_panel" class="hidden w-1/4"></div>
        <div id="news_content_main_content" class="mt-2 mb-2 grow">
          <img
            id="loading_message"
            ref="loadingIcon"
            :alt="$t('Loading icon')"
            src="/images/loading.png"
            class="loading-icon mx-auto mt-5 hidden"
          />
          <template v-if="!externalRendering">
            <component :is="internalComponent" />
          </template>
          <template v-else>
            <div
              v-if="externalContent"
              id="news_content_main_content_inner"
              ref="externalContent"
              class="news_content"
              v-html="externalContent.innerHTML"
            ></div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { gameEventBus } from '@/gameEventsBus';
import {
  computed,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  nextTick,
} from 'vue';
import ArmoryPage from '../buildings/ArmoryPage.vue';
import SmithyPage from '../buildings/SmithyPage.vue';
import BakeryPage from '../buildings/BakeryPage.vue';
import ArcheryShopPage from '../buildings/ArcheryShopPage.vue';
import TravelBureauPage from '../buildings/TravelBureauPage.vue';
import ZinsStorePage from '../buildings/ZinsStorePage.vue';
import { ClientOverlayInterface } from '@/clientScripts/clientOverlayInterface';
import { buildingDataPreloader } from '@/ui/services/buildingDataPreloader';
import StockpilePage from '../buildings/StockpilePage.vue';
import WorkforceLodgePage from '../buildings/WorkforceLodgePage.vue';
import { useFocusOnOpen } from '../composables/useFocusOnOpen';
import { useEscapeToClose } from '../composables/useEscapeToClose';
import type { VuePage } from '@/types/Building';

type VuePageComponent =
  | typeof ArmoryPage
  | typeof SmithyPage
  | typeof BakeryPage
  | typeof ArcheryShopPage
  | typeof TravelBureauPage
  | typeof ZinsStorePage
  | typeof StockpilePage
  | typeof WorkforceLodgePage;

const vuePageMap: Record<
  VuePage,
  { component: VuePageComponent; preload: () => Promise<void> }
> = {
  stockpile: {
    component: StockpilePage,
    preload: () => buildingDataPreloader.preloadStockpile(),
  },
  workforcelodge: {
    component: WorkforceLodgePage,
    preload: () => buildingDataPreloader.preloadWorkforceLodge(),
  },
  armory: {
    component: ArmoryPage,
    preload: () => buildingDataPreloader.preloadArmory(),
  },
  smithy: {
    component: SmithyPage,
    preload: () => buildingDataPreloader.preloadSmithy(),
  },
  bakery: {
    component: BakeryPage,
    preload: () => buildingDataPreloader.preloadBakery(),
  },
  archeryshop: {
    component: ArcheryShopPage,
    preload: () => buildingDataPreloader.preloadArcheryShop(),
  },
  travelbureau: {
    component: TravelBureauPage,
    preload: () => buildingDataPreloader.preloadTravelBureau(),
  },
  zinsstore: {
    component: ZinsStorePage,
    preload: () => buildingDataPreloader.preloadZinsStore(),
  },
};

const isOpen = ref(false);
const loadingElement = useTemplateRef('loadingIcon');
const newsContent = useTemplateRef<HTMLElement>('newsContent');
const externalContent = ref<HTMLElement | null>(null);

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
const internalComponent = shallowRef<VuePageComponent | null>(null);

const currentComponent = computed({
  get() {
    return internalComponent.value;
  },
  set(value) {
    internalComponent.value = value;
  },
});

const externalRendering = ref(false);

watch(externalContent, () => {
  if (externalContent.value && externalRendering.value) {
    void nextTick().then(() => {
      ClientOverlayInterface.createSidePanelTabs();
      ClientOverlayInterface.adjustWrapperHeight();
    });
  }
});

const unsubRenderBuilding = gameEventBus.subscribe('RENDER_BUILDING', obj => {
  isOpen.value = true;

  if (!('content' in obj) && !('loading' in obj)) {
    const entry = vuePageMap[obj.building];
    if (entry) {
      currentComponent.value = entry.component;
      void entry.preload();
    }

    externalRendering.value = false;
    return;
  } else {
    externalRendering.value = true;
    if ('loading' in obj) {
      loadingElement.value?.classList.remove('hidden');
      return;
    }
    loadingElement.value?.classList.add('hidden');

    const content = new DOMParser().parseFromString(obj.content, 'text/html');
    externalContent.value = content.body;
  }
});

onUnmounted(() => {
  unsubRenderBuilding();
});

const internalClose = () => {
  isOpen.value = false;
  externalContent.value = null;
  internalComponent.value = null;
};

useFocusOnOpen(newsContent, isOpen);

useEscapeToClose(isOpen, () => {
  internalClose();
  ClientOverlayInterface.hide();
});
</script>

<style>
#news {
  box-sizing: border-box;
  position: absolute;
  height: 100%;
  width: 101%;
  border: 1px solid black;
  z-index: var(--newsZIndex);
  margin-left: -2%;
  color: #ffffff;
  background-color: black;
  opacity: 0.8;
}

#news_content {
  top: 0px;
  left: 0;
  right: 0;
  position: absolute;
  margin: 0 auto;
  z-index: var(--newsZIndex);
  width: 98%;
  padding: 16px;
  transition: top 0.5s ease-out;
  box-shadow: 0px 0px 30px 15px #392714;
  box-sizing: border-box;
}

#news_content table {
  margin: 0px auto;
  margin-bottom: 15px;
}

#news_content_side_panel {
  height: auto;
  box-sizing: border-box;
}

#news_content_main_content {
  box-sizing: border-box;
  position: relative;
  top: -20px;
  padding: 0px 2px 1rem 8px;
  transition: height 0.5s ease-out;
}
#news_content_side_panel button:hover {
  filter: brightness(var(--transitionDuration));
}
</style>
