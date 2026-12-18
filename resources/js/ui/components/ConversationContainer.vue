<template>
  <div
    id="conversation-container"
    ref="conversationContainer"
    tabindex="-1"
    class="border-primary-700 absolute inset-x-0 bottom-0 left-1.5 z-20 flex h-[190px] w-full flex-col items-center rounded-sm border-4 bg-orange-50 p-1 shadow-lg transition-[scale] duration-300 ease-in outline-none after:pointer-events-none after:absolute after:top-[-1px] after:left-[-1px] after:h-[calc(100%+2px)] after:w-[calc(100%+2px)] after:rounded-sm after:border-4 after:border-solid after:border-gray-950 after:content-['']"
    :class="{ invisible: !showConversationContainer }"
  >
    <ConversationHeader
      :current-conversation-segment
      :selected-conversation-option
      @exit-conversation="store.isActive = false"
    />
    <ConversationBody
      :current-conversation-segment
      :selected-conversation-option
      :is-loading
      @option-click="handleUserEvent"
    >
    </ConversationBody>
    <button
      v-if="showButton"
      id="conv_button"
      class="self-center"
      @click="handleUserEvent(null)"
    >
      Click here to continue
    </button>
  </div>
</template>

<script setup lang="ts">
import { CustomFetchApi } from '@/CustomFetchApi';
import { GameLogger } from '@/utilities/GameLogger';
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { useConversationStore } from '../stores/ConversationStore';
import { handleConversationCallback } from '@/clientScripts/conversationHandler';
import { gameEventBus } from '@/gameEventsBus';
import { reportError } from '@/ui/errorReporting';
import ConversationHeader from './conversation/ConversationHeader.vue';
import type {
  ConversationOption,
  ConversationRequest,
  ConversationSegment,
  conversationSegmentResponse,
} from '@/types/Conversation';
import ConversationBody from './conversation/ConversationBody.vue';
import { useFocusOnOpen } from '../composables/useFocusOnOpen';
import { useEscapeToClose } from '../composables/useEscapeToClose';

const showButton = ref(false);

const selectedConversationOption = ref<ConversationOption | null>(null);
const currentConversationSegment = ref<ConversationSegment | null>(null);

const showConversationContainer = ref(false);
const conversationContainer = useTemplateRef<HTMLElement>(
  'conversationContainer',
);
useFocusOnOpen(conversationContainer, showConversationContainer);
const conversationContainerScale = ref(0.8);

const isLoading = ref(true);

const store = useConversationStore();

const loadConversation = async () => {
  if (store.currentPerson == null) {
    return;
  }

  conversationContainerScale.value = 1;
  showConversationContainer.value = true;

  const data = {
    person: store.currentPerson,
    is_starting: true,
  };
  await getNextSegment(data).then(() => {
    isLoading.value = false;
  });
};

const handleUserEvent = (optionId: number | null = null) => {
  if (currentConversationSegment.value == null || store.currentPerson == null) {
    return;
  }
  const selectedId = optionId ?? currentConversationSegment.value.options[0].id;

  const newOption = currentConversationSegment.value.options.find(
    segment => segment.id === selectedId,
  );

  if (newOption == undefined) {
    GameLogger.addMessage('An error occured', true);
    return;
  }
  selectedConversationOption.value = newOption;
  handleCallbacks();
  if (selectedConversationOption.value.next_key == 'end') {
    endConversation();
    return;
  }
  const data = {
    person: store.currentPerson,
    is_starting: false,
    selected_option: selectedConversationOption.value.id,
  };

  void getNextSegment(data);
};

const handleCallbacks = () => {
  if (store.currentPerson == null) {
    return;
  }

  const option = selectedConversationOption.value;
  if (option?.client_callback == undefined) {
    return;
  }

  handleConversationCallback(
    option.client_callback,
    option.option_values ?? null,
    store.currentPerson,
  );
};

const getNextSegment = async (data: ConversationRequest): Promise<void> => {
  await CustomFetchApi.post<conversationSegmentResponse>(
    'conversation/next',
    data,
  )
    .then(response => {
      currentConversationSegment.value = response.data.conversation_segment;
      selectedConversationOption.value = null;
      handleNextLine();
    })
    .catch((e: unknown) => {
      reportError(e);
    });
};

const handleNextLine = () => {
  if (currentConversationSegment.value === null) {
    return;
  }

  if (currentConversationSegment.value.options.length === 1) {
    setButtonVisibility(true);
    selectedConversationOption.value =
      currentConversationSegment.value.options[0];
  } else {
    setButtonVisibility(false);
  }
};

const setButtonVisibility = (value: boolean) => {
  showButton.value = value;
};

const endConversation = () => {
  currentConversationSegment.value = null;
  conversationContainerScale.value = 0.5;
  store.isActive = false;
  showConversationContainer.value = false;

  gameEventBus.emit('UI_CONVERSATION_ENDED', null);

  setButtonVisibility(false);
};

useEscapeToClose(showConversationContainer, () => {
  store.isActive = false;
});

let subscribers: Array<() => void> = [];

onMounted(() => {
  subscribers = [
    gameEventBus.subscribe('CONVERSATION_STARTED', ({ displayName }) => {
      store.triggerLoadConversation(displayName);
    }),
    gameEventBus.subscribe('CONVERSATION_END_REQUESTED', () => {
      store.triggerEndConversation();
    }),
  ];
});

onUnmounted(() => {
  subscribers.forEach(unsubscribe => {
    unsubscribe();
  });
  subscribers = [];
});

watch(
  () => store.isActive,
  () => {
    if (store.isActive) {
      void loadConversation();
    } else {
      endConversation();
    }
  },
);
</script>
<style>
#conversation-container {
  scale: v-bind(conversationContainerScale);
}
</style>
