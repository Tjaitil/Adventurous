import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import {
  describe,
  test,
  expect,
  vi,
  afterEach,
  beforeEach,
  type Mock,
  beforeAll,
} from 'vitest';
import '@testing-library/jest-dom/vitest';
import ConversationContainer from '@/ui/components/ConversationContainer.vue';
import { createTestingPinia } from '@pinia/testing';
import { CustomFetchApi } from '@/CustomFetchApi';
import { useConversationStore } from '@/ui/stores/ConversationStore';
import { handleConversationCallback } from '@/clientScripts/conversationHandler';
import { gameEventBus } from '@/gameEventsBus';
import { PesrSelectLocationResponse } from '@/mocks/responses/conversations/Pesr';
import { openZinsStoreResponse } from '@/mocks/responses/conversations/Zins';
import { input } from '@/clientScripts/advclientControls';

const menuRoot = (): HTMLElement =>
  document.querySelector('#conversation-container') as HTMLElement;

beforeAll(() => {
  input.attach();
});

vi.mock('@/CustomFetchApi', () => {
  return {
    CustomFetchApi: {
      post: vi.fn(),
    },
  };
});

vi.mock('@/clientScripts/conversationHandler', () => ({
  handleConversationCallback: vi.fn(),
}));

const endedListener = vi.fn();
const subscribers: Array<() => void> = [];

beforeEach(() => {
  vi.mocked(handleConversationCallback).mockClear();
  endedListener.mockClear();
  subscribers.push(
    gameEventBus.subscribe('UI_CONVERSATION_ENDED', endedListener),
  );
});

afterEach(() => {
  subscribers.forEach(unsubscribe => {
    unsubscribe();
  });
  subscribers.length = 0;
});

describe('ConversationContainer.vue', () => {
  test('renders the component correctly in loading state', () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ createSpy: vi.fn })],
      },
    });

    expect(
      container
        .querySelector('#conversation-container')
        ?.classList.contains('invisible'),
    ).toBe(true);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('calls loadConversation when store.isActive is true', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    const conversationStore = useConversationStore();
    conversationStore.triggerLoadConversation('Pesr');

    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [
            {
              id: 1,
              text: 'Option 1',
              person: 'Test Character',
              container: 'A',
            },
          ],
        },
      },
    });

    await waitFor(() => {
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(false);

      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });
  });

  test('CONVERSATION_STARTED event loads the conversation', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [
            {
              id: 1,
              text: 'Option 1',
              person: 'Test Character',
              container: 'A',
            },
          ],
        },
      },
    });

    gameEventBus.emit('CONVERSATION_STARTED', { displayName: 'Pesr' });

    await waitFor(() => {
      expect(useConversationStore().currentPerson).toBe('Pesr');
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(false);
      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });
    expect((CustomFetchApi.post as Mock).mock.calls[0]).toEqual([
      'conversation/next',
      { person: 'Pesr', is_starting: true },
    ]);
  });

  test('CONVERSATION_END_REQUESTED event ends the conversation', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });
    const conversationStore = useConversationStore();
    conversationStore.triggerLoadConversation('Pesr');

    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [
            {
              id: 1,
              text: 'Option 1',
              person: 'Test Character',
              container: 'A',
            },
          ],
        },
      },
    });
    await waitFor(() => {
      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });

    gameEventBus.emit('CONVERSATION_END_REQUESTED', null);

    await waitFor(() => {
      expect(conversationStore.isActive).toBe(false);
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(true);
    });
  });

  test('exit button emits UI_CONVERSATION_ENDED for an active conversation', async () => {
    render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });
    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [
            {
              id: 1,
              text: 'Option 1',
              person: 'Test Character',
              container: 'A',
            },
          ],
        },
      },
    });
    gameEventBus.emit('CONVERSATION_STARTED', { displayName: 'Pesr' });
    await waitFor(() => {
      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });

    await fireEvent.click(screen.getByAltText('exit symbol'));

    await waitFor(() => {
      expect(endedListener).toHaveBeenCalledOnce();
    });
  });

  test('calls conversation with multiple options hides button', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    const conversationStore = useConversationStore();
    conversationStore.triggerLoadConversation('Kapys');

    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [
            {
              id: 1,
              text: 'Option 1',
              person: 'Test Character',
              container: 'A',
            },
            {
              id: 2,
              text: 'Option 2',
              person: 'Test Character',
              container: 'A',
            },
          ],
        },
      },
    });

    await waitFor(() => {
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(false);

      expect(screen.getByText('Option 1')).toBeInTheDocument();
      expect(screen.getByText('Option 2')).toBeInTheDocument();
      expect(screen.queryByText('Click here to continue')).toBeNull();
    });
  });

  test('the exit symbol is a button', () => {
    render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    expect(
      screen.getByRole('button', { name: 'exit symbol', hidden: true }),
    ).toBeInTheDocument();
  });

  test('ends conversation correctly', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    const closeButton = screen.getByAltText('exit symbol');

    await fireEvent.click(closeButton);

    expect(
      container
        .querySelector('#conversation-container')
        ?.classList.contains('invisible'),
    ).toBe(true);
  });
});

describe('Closing the conversation', () => {
  const openConversation = async () => {
    vi.spyOn(CustomFetchApi, 'post').mockResolvedValue({
      data: {
        conversation_segment: {
          index: 'kps',
          options: [{ id: 1, text: 'Option 1', person: 'player' }],
        },
      },
    });
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });
    container.insertAdjacentHTML(
      'beforeend',
      '<div data-game-surface tabindex="-1"></div>',
    );
    useConversationStore().triggerLoadConversation('Pesr');
    await waitFor(() => {
      expect(screen.getByText('Option 1')).toBeInTheDocument();
    });

    return container.querySelector('#conversation-container');
  };

  test('focuses the conversation on open', async () => {
    const conversation = await openConversation();

    await waitFor(() => {
      expect(conversation).toHaveFocus();
    });
  });

  test.each(['escape', 'exit button'])(
    'closes with %s and focuses the game surface',
    async method => {
      const conversation = await openConversation();

      if (method === 'escape') {
        await fireEvent.keyDown(menuRoot(), { key: 'Escape' });
      } else {
        await fireEvent.click(screen.getByAltText('exit symbol'));
      }

      expect(conversation).toHaveClass('invisible');
      expect(document.querySelector('[data-game-surface]')).toHaveFocus();
      expect(endedListener).toHaveBeenCalled();
    },
  );

  test('stays open while a menu handles escape', async () => {
    const conversation = await openConversation();
    conversation?.insertAdjacentHTML('beforeend', '<div role="menu"></div>');

    await fireEvent.keyDown(menuRoot(), { key: 'Escape' });

    expect(conversation).not.toHaveClass('invisible');
  });

  test('ignores escape when not open', async () => {
    render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ createSpy: vi.fn })],
      },
    });

    await fireEvent.keyDown(menuRoot(), { key: 'Escape' });

    expect(endedListener).not.toHaveBeenCalled();
  });
});

describe('Pesr Conversation test', () => {
  test.for([
    'Golbak',
    'Khanz',
    'Krasnur',
    'Tasnobil',
    'Fagna',
    'Snerpiir',
    'Cruendo',
    'Ter',
    'Towhar',
  ])('GameTravelCallback with Pesr is invoked when pressing %s', async text => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });

    const conversationStore = useConversationStore();
    conversationStore.triggerLoadConversation('Pesr');

    (CustomFetchApi.post as Mock).mockResolvedValue(PesrSelectLocationResponse);
    await waitFor(() => {
      expect(screen.getByText(text)).toBeInTheDocument();
    }).then(async () => {
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(false);

      await fireEvent.click(screen.getByText(text));
      expect(handleConversationCallback).toHaveBeenCalledExactlyOnceWith(
        'GameTravelCallback',
        { location: text },
        'Pesr',
      );
      vi.resetAllMocks();
    });
  });
});

describe('Zins Conversation test', () => {
  test('LoadZinsStoreCallback with Zins is invoked', async () => {
    const { container } = render(ConversationContainer, {
      global: {
        plugins: [createTestingPinia({ stubActions: false, createSpy: vi.fn })],
      },
    });
    const conversationStore = useConversationStore();

    conversationStore.triggerLoadConversation('Zins');

    (CustomFetchApi.post as Mock).mockResolvedValue(openZinsStoreResponse);
    await waitFor(() => {
      expect(
        screen.getByText('Great! I will buy them from you.'),
      ).toBeInTheDocument();
    }).then(async () => {
      expect(
        container
          .querySelector('#conversation-container')
          ?.classList.contains('invisible'),
      ).toBe(false);

      await fireEvent.click(screen.getByText('Click here to continue'));
      expect(handleConversationCallback).toHaveBeenCalledExactlyOnceWith(
        'LoadZinsStoreCallback',
        null,
        'Zins',
      );
    });
  });
});
