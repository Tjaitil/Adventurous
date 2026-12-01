<!-- eslint-disable vue/no-v-html -->
<template>
  <div>
    <div v-show="isOpen" id="news"></div>
    <div v-show="isOpen" id="news_content" class="app-surface gap-x-2">
      <img
        class="cont_exit absolute top-4 right-4"
        src="/images/exit.png"
        :alt="$t('Close icon')"
        width="20px"
        height="20px"
        @click="internalClose"
      />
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
import { ClientOverlayInterface } from '@/clientScripts/clientOverlayInterface';
import { Game } from '@/advclient';
import { inputHandler } from '@/clientScripts/inputHandler';
import { buildingDataPreloader } from '@/ui/services/buildingDataPreloader';
import StockpilePage from '../buildings/StockpilePage.vue';
import WorkforceLodgePage from '../buildings/WorkforceLodgePage.vue';

const isOpen = ref(false);
const loadingElement = useTemplateRef('loadingIcon');
const externalContent = ref<HTMLElement | null>(null);

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
const internalComponent = shallowRef<typeof ArmoryPage | null>(null);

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
      /* eslint-disable @typescript-eslint/no-deprecated */
      ClientOverlayInterface.createSidePanelTabs();
      ClientOverlayInterface.adjustWrapperHeight();
      /* eslint-enable @typescript-eslint/no-deprecated */
    });
  }
});

const unsubRenderBuilding = gameEventBus.subscribe('RENDER_BUILDING', obj => {
  isOpen.value = true;

  if (!('content' in obj) && !('loading' in obj)) {
    // Add logic once we have more buildings as VuePages

    switch (obj.building) {
      case 'armory': {
        currentComponent.value = ArmoryPage;
        void buildingDataPreloader.preloadArmory();
        break;
      }
      case 'stockpile': {
        currentComponent.value = StockpilePage;
        void buildingDataPreloader.preloadStockpile();
        break;
      }
      case 'workforcelodge': {
        currentComponent.value = WorkforceLodgePage;
        void buildingDataPreloader.preloadWorkforceLodge();
        break;
      }
      default: {
        break;
      }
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

const unsubCloseBuilding = gameEventBus.subscribe('CLOSE_BUILDING', () => {
  internalClose();
});

onUnmounted(() => {
  unsubRenderBuilding();
  unsubCloseBuilding();
});

const internalClose = () => {
  const buildingModule = inputHandler.currentBuildingModule;
  if (buildingModule?.default?.onClose) {
    buildingModule.default.onClose();
  } else if (buildingModule?.onClose) {
    buildingModule.onClose();
  }
  if (typeof Game.properties.inBuilding !== 'undefined') {
    Game.properties.inBuilding = false;
  }

  isOpen.value = false;
  externalContent.value = null;
  internalComponent.value = null;
};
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
