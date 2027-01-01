import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useMapStore = defineStore('map', () => {
  const isMapVisible = ref(false);

  const toggleMapVisibility = (toggle: boolean | null = null) => {
    if (toggle !== null) {
      isMapVisible.value = toggle;
    } else {
      isMapVisible.value = !isMapVisible.value;
    }
  };

  const isIconListVisible = ref(false);
  const toggleIconListVisibility = () => {
    isIconListVisible.value = !isIconListVisible.value;
  };

  return {
    isMapVisible,
    isIconListVisible,
    toggleIconListVisibility,
    toggleMapVisibility,
  };
});
