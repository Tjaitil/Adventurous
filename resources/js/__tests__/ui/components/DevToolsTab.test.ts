import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import { nextTick } from 'vue';
import DevToolsTab from '@/ui/components/sidebar/DevToolsTab.vue';
import { clearBrokenImages, reportBrokenImage } from '@/devtools/BrokenImages';

vi.mock('@/CustomFetchApi', () => ({
  CustomFetchApi: {
    get: vi.fn(() => Promise.reject(new Error('offline'))),
    post: vi.fn(),
  },
}));

const stubs = {
  App: { template: '<div><slot /></div>' },
  Select: {
    props: ['modelValue', 'items'],
    emits: ['update:modelValue'],
    template: `<select @change="$emit('update:modelValue', $event.target.value)">
      <option v-for="item in items" :key="item.value" :value="item.value">{{ item.label }}</option>
    </select>`,
  },
};

describe('DevToolsTab broken images', () => {
  beforeEach(() => {
    clearBrokenImages();
  });

  test('shows a warning and lists images reported while mounted', async () => {
    render(DevToolsTab, { global: { stubs } });
    expect(screen.queryByTitle('Broken images')).toBeNull();

    reportBrokenImage({ src: '/images/nope.png', gamePieceId: 4 });
    await nextTick();

    expect(screen.getByTitle('Broken images').textContent).toBe('⚠');

    await fireEvent.click(screen.getByRole('button', { name: /Dev Tools/ }));
    await fireEvent.update(screen.getByRole('combobox'), 'broken-images');

    expect(screen.getByRole('listitem').textContent).toContain(
      '4 - /images/nope.png',
    );
  });

  test('shows "no id" for images without a game piece', async () => {
    reportBrokenImage({ src: '/images/4.5.png' });
    render(DevToolsTab, { global: { stubs } });

    await fireEvent.click(screen.getByRole('button', { name: /Dev Tools/ }));
    await fireEvent.update(screen.getByRole('combobox'), 'broken-images');

    expect(screen.getByRole('listitem').textContent?.trim()).toBe(
      'no id - /images/4.5.png',
    );
  });

  test('shows an empty state', async () => {
    render(DevToolsTab, { global: { stubs } });

    await fireEvent.click(screen.getByRole('button', { name: /Dev Tools/ }));
    await fireEvent.update(screen.getByRole('combobox'), 'broken-images');

    expect(screen.getByText('No broken images')).toBeTruthy();
  });
});
