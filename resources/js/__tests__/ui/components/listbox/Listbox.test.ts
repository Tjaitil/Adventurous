import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { effectScope, h, nextTick } from 'vue';
import ListboxRoot from '@/ui/components/listbox/ListboxRoot.vue';
import ListboxItem from '@/ui/components/listbox/ListboxItem.vue';
import { keyBindings } from '@/clientScripts/advclientKeyBindings';
import { mockGridLayout } from '@/__tests__/mocks/gridLayout';
import { useEscapeToClose } from '@/ui/composables/useEscapeToClose';

const items = ['wheat', 'corn', 'barley'];

function mountListbox(
  modelValue: string | null = null,
  values: string[] = items,
  columns = 1,
) {
  const wrapper = mount(ListboxRoot, {
    attachTo: document.body,
    props: { modelValue, 'onUpdate:modelValue': () => {} },
    slots: {
      default: () =>
        values.map(item =>
          h(ListboxItem, { key: item, value: item }, () => item),
        ),
    },
  });
  mockGridLayout(
    wrapper
      .findAll('[role="option"]')
      .map(option => option.element as HTMLElement),
    columns,
  );
  return wrapper;
}

describe('ListboxRoot + ListboxItem', () => {
  test('renders one role="option" per item', () => {
    const wrapper = mountListbox();

    expect(wrapper.findAll('[role="option"]').length).toBe(items.length);
  });

  test('renders a role="listbox" container', () => {
    const wrapper = mountListbox();

    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);
  });

  test('clicking an item emits update:modelValue with its value', async () => {
    const wrapper = mountListbox();

    const options = wrapper.findAll('[role="option"]');
    await options[1].trigger('click');

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['corn']);
  });

  test('marks the selected item with data-state="checked"', () => {
    const wrapper = mountListbox('corn');

    const options = wrapper.findAll('[role="option"]');
    expect(options[0].attributes('data-state')).toBe('unchecked');
    expect(options[1].attributes('data-state')).toBe('checked');
    expect(options[2].attributes('data-state')).toBe('unchecked');
  });

  test('re-clicking the selected item keeps it selected instead of deselecting', async () => {
    const wrapper = mountListbox('corn');

    const options = wrapper.findAll('[role="option"]');
    await options[1].trigger('click');

    expect(options[1].attributes('data-state')).toBe('checked');
  });

  test('arrow-key navigation moves the roving highlight between items', async () => {
    const wrapper = mountListbox();

    const listbox = wrapper.find('[role="listbox"]');
    await listbox.trigger('keydown', { key: 'ArrowDown' });

    const options = wrapper.findAll('[role="option"]');
    expect(options[0].attributes('tabindex')).toBe('0');
    expect(options[1].attributes('tabindex')).toBe('-1');
  });

  test('navigates with the rebound menu controls instead of the arrow keys', async () => {
    keyBindings.setKeyBinding(['MENU_NAVIGATE_DOWN', 's']);
    try {
      const wrapper = mountListbox();
      const listbox = wrapper.find('[role="listbox"]');
      const highlightedIndex = () =>
        wrapper
          .findAll('[role="option"]')
          .findIndex(
            option => option.attributes('data-highlighted') !== undefined,
          );
      await flushPromises();
      const initialIndex = highlightedIndex();

      await listbox.trigger('keydown', { key: 'ArrowDown' });
      expect(highlightedIndex()).toBe(initialIndex);

      await listbox.trigger('keydown', { key: 's' });
      expect(highlightedIndex()).toBe(initialIndex + 1);
    } finally {
      keyBindings.setKeyBinding(['MENU_NAVIGATE_DOWN', 'arrowdown']);
    }
  });

  test('leaves the keys of a nested menu to the menu', async () => {
    const wrapper = mount(ListboxRoot, {
      attachTo: document.body,
      props: { modelValue: null, 'onUpdate:modelValue': () => {} },
      slots: {
        default: () =>
          items.map(item =>
            h(ListboxItem, { key: item, value: item }, () => [
              item,
              h('div', { role: 'menu' }, [h('button', { id: `menu-${item}` })]),
            ]),
          ),
      },
    });
    await flushPromises();
    const highlightedIndex = () =>
      wrapper
        .findAll('[role="option"]')
        .findIndex(
          option => option.attributes('data-highlighted') !== undefined,
        );
    const initialIndex = highlightedIndex();

    const event = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    wrapper.get('#menu-wheat').element.dispatchEvent(event);
    await flushPromises();

    expect(event.defaultPrevented).toBe(false);
    expect(highlightedIndex()).toBe(initialIndex);
  });

  test('leaves the keys of a nested listbox to that listbox', async () => {
    const wrapper = mount(ListboxRoot, {
      attachTo: document.body,
      props: { modelValue: null, 'onUpdate:modelValue': () => {} },
      slots: {
        default: () =>
          items.map(item =>
            h(ListboxItem, { key: item, value: item }, () => [
              item,
              h(ListboxRoot, { modelValue: null }, () =>
                h(ListboxItem, { value: `inner-${item}` }, () => 'inner'),
              ),
            ]),
          ),
      },
    });
    await flushPromises();
    const outerContent = wrapper.get('[role="listbox"]').element;
    mockGridLayout(
      wrapper
        .findAll('[role="option"]')
        .map(option => option.element as HTMLElement)
        .filter(
          element => element.closest('[role="listbox"]') === outerContent,
        ),
      1,
    );
    const highlightedOuter = () =>
      wrapper
        .findAll('[role="option"]')
        .filter(
          option => option.element.closest('[role="listbox"]') === outerContent,
        )
        .findIndex(
          option => option.attributes('data-highlighted') !== undefined,
        );
    const initialIndex = highlightedOuter();

    const event = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    wrapper
      .get('[role="listbox"] [role="listbox"] [role="option"]')
      .element.dispatchEvent(event);
    await flushPromises();

    expect(highlightedOuter()).toBe(initialIndex);
  });

  test('Space typed in a nested element does not select the item', async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(ListboxRoot, {
      attachTo: document.body,
      props: { modelValue: null, 'onUpdate:modelValue': onUpdate },
      slots: {
        default: () =>
          items.map(item =>
            h(ListboxItem, { key: item, value: item }, () => [
              item,
              h('input', { id: `input-${item}` }),
            ]),
          ),
      },
    });
    await flushPromises();

    const event = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    wrapper.get('#input-wheat').element.dispatchEvent(event);
    await flushPromises();

    expect(event.defaultPrevented).toBe(false);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  describe('Escape', () => {
    beforeEach(() => {
      document.body.replaceChildren();
    });

    afterEach(() => {
      document.body.replaceChildren();
    });

    const pressEscape = (target: Element) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      return event;
    };

    const focusOption = async (
      wrapper: ReturnType<typeof mountListbox>,
      index: number,
    ) => {
      const option = wrapper.findAll('[role="option"]')[index].element;
      (option as HTMLElement).focus();
      await nextTick();
      return option;
    };

    test('clears the selection', async () => {
      const wrapper = mountListbox('corn');
      const option = await focusOption(wrapper, 1);

      pressEscape(option);

      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([null]);
    });

    test('is kept from ancestors when it clears the selection', async () => {
      const wrapper = mountListbox('corn');
      const option = await focusOption(wrapper, 1);
      const ancestorListener = vi.fn();
      document.body.addEventListener('keydown', ancestorListener);

      pressEscape(option);
      document.body.removeEventListener('keydown', ancestorListener);

      expect(ancestorListener).not.toHaveBeenCalled();
    });

    test('passes through when nothing is selected', async () => {
      const wrapper = mountListbox(null);
      const option = await focusOption(wrapper, 1);
      const ancestorListener = vi.fn();
      document.body.addEventListener('keydown', ancestorListener);

      pressEscape(option);
      document.body.removeEventListener('keydown', ancestorListener);

      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
      expect(ancestorListener).toHaveBeenCalledOnce();
    });

    test('is left to a nested layer in an item', async () => {
      const wrapper = mountListbox('corn');
      const option = await focusOption(wrapper, 1);
      const nested = document.createElement('div');
      nested.setAttribute('role', 'menu');
      option.append(nested);

      pressEscape(nested);

      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    test('owns escape only while focus is inside with a selection', async () => {
      const wrapper = mountListbox('corn');
      const listbox = wrapper.get('[role="listbox"]');
      expect(listbox.attributes('data-owns-escape')).toBeUndefined();

      await focusOption(wrapper, 1);
      expect(listbox.attributes('data-owns-escape')).toBeDefined();

      (document.activeElement as HTMLElement).blur();
      await nextTick();
      expect(listbox.attributes('data-owns-escape')).toBeUndefined();
    });

    test('does not close the surrounding menu until nothing is selected', async () => {
      const close = vi.fn();
      const scope = effectScope();
      scope.run(() => {
        useEscapeToClose(() => true, close);
      });
      const wrapper = mountListbox('corn');
      const option = await focusOption(wrapper, 1);

      pressEscape(option);
      expect(close).not.toHaveBeenCalled();

      await wrapper.setProps({ modelValue: null });
      await nextTick();
      pressEscape(option);
      expect(close).toHaveBeenCalledOnce();

      scope.stop();
    });
  });

  describe('with disabled items', () => {
    const mountWithDisabled = async (
      entries: { value: string; disabled?: boolean }[],
      columns: number,
    ) => {
      const wrapper = mount(ListboxRoot, {
        attachTo: document.body,
        props: { modelValue: null, 'onUpdate:modelValue': () => {} },
        slots: {
          default: () =>
            entries.map(({ value, disabled }) =>
              h(ListboxItem, { key: value, value, disabled }, () => value),
            ),
        },
      });
      mockGridLayout(
        wrapper
          .findAll('[role="option"]')
          .map(option => option.element as HTMLElement),
        columns,
      );
      await flushPromises();
      return wrapper;
    };

    const highlightedValue = (wrapper: ReturnType<typeof mount>) =>
      wrapper
        .findAll('[role="option"]')
        .find(option => option.attributes('data-highlighted') !== undefined)
        ?.text();

    const pressAndCollect = async (
      wrapper: ReturnType<typeof mount>,
      key: string,
      times: number,
    ) => {
      const listbox = wrapper.get('[role="listbox"]');
      const highlighted: (string | undefined)[] = [highlightedValue(wrapper)];
      for (let press = 0; press < times; press++) {
        await listbox.trigger('keydown', { key });
        highlighted.push(highlightedValue(wrapper));
      }
      return highlighted;
    };

    test('ArrowDown steps over a disabled item in a list', async () => {
      const wrapper = await mountWithDisabled(
        [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }],
        1,
      );

      const highlighted = await pressAndCollect(wrapper, 'ArrowDown', 3);

      expect(highlighted).not.toContain('b');
      expect(highlighted.at(-1)).toBe('c');
    });

    test('ArrowRight steps over a disabled item in a row', async () => {
      const wrapper = await mountWithDisabled(
        [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }],
        3,
      );

      const highlighted = await pressAndCollect(wrapper, 'ArrowRight', 3);

      expect(highlighted).not.toContain('b');
      expect(highlighted.at(-1)).toBe('c');
    });

    test('ArrowDown keeps its column when an earlier item is disabled', async () => {
      const wrapper = await mountWithDisabled(
        [
          { value: 'a' },
          { value: 'b', disabled: true },
          { value: 'c' },
          { value: 'd' },
          { value: 'e' },
          { value: 'f' },
        ],
        3,
      );

      const highlighted = await pressAndCollect(wrapper, 'ArrowDown', 2);

      expect(highlighted).toContain('a');
      expect(highlighted.at(-1)).toBe('d');
    });

    test('ArrowDown skips a disabled item below in the same column', async () => {
      const wrapper = await mountWithDisabled(
        [
          { value: 'a' },
          { value: 'b' },
          { value: 'c' },
          { value: 'd', disabled: true },
          { value: 'e' },
          { value: 'f' },
          { value: 'g' },
          { value: 'h' },
          { value: 'i' },
        ],
        3,
      );

      const highlighted = await pressAndCollect(wrapper, 'ArrowDown', 3);

      expect(highlighted).not.toContain('d');
      expect(highlighted.at(-1)).toBe('g');
    });

    test('starts on the first enabled item when nothing is highlighted', async () => {
      const wrapper = await mountWithDisabled(
        [{ value: 'a', disabled: true }, { value: 'b' }, { value: 'c' }],
        1,
      );
      await wrapper.trigger('pointerleave');
      expect(highlightedValue(wrapper)).toBeUndefined();

      const highlighted = await pressAndCollect(wrapper, 'ArrowDown', 1);

      expect(highlighted.at(-1)).toBe('b');
    });

    test('starts on the last enabled item going backward', async () => {
      const wrapper = await mountWithDisabled(
        [{ value: 'a' }, { value: 'b' }, { value: 'c', disabled: true }],
        1,
      );
      await wrapper.trigger('pointerleave');
      expect(highlightedValue(wrapper)).toBeUndefined();

      const highlighted = await pressAndCollect(wrapper, 'ArrowUp', 1);

      expect(highlighted.at(-1)).toBe('b');
    });

    test('does nothing when every item is disabled', async () => {
      const wrapper = await mountWithDisabled(
        [
          { value: 'a', disabled: true },
          { value: 'b', disabled: true },
        ],
        1,
      );

      const highlighted = await pressAndCollect(wrapper, 'ArrowDown', 1);

      expect(highlighted).toEqual([undefined, undefined]);
    });
  });

  test('left/right do nothing in a single-column list', async () => {
    const wrapper = mountListbox();

    const listbox = wrapper.find('[role="listbox"]');
    // reka-ui auto-highlights the first item shortly after mount, independent
    // of any keypress, so establish a known, keypress-driven position first.
    await listbox.trigger('keydown', { key: 'ArrowDown' });
    await listbox.trigger('keydown', { key: 'ArrowDown' });

    const options = wrapper.findAll('[role="option"]');
    expect(options[1].attributes('tabindex')).toBe('0');

    await listbox.trigger('keydown', { key: 'ArrowRight' });

    expect(options[1].attributes('tabindex')).toBe('0');
    expect(options[2].attributes('tabindex')).toBe('-1');
  });
});

describe('ListboxRoot in a multi-column grid', () => {
  const gridItems = ['a', 'b', 'c', 'd', 'e', 'f'];

  const mountGridListbox = (columns: number) =>
    mountListbox(null, gridItems, columns);

  test('ArrowRight/ArrowLeft still move by one item, same as a list', async () => {
    const wrapper = mountGridListbox(3);

    const listbox = wrapper.find('[role="listbox"]');
    await listbox.trigger('keydown', { key: 'ArrowRight' });
    await listbox.trigger('keydown', { key: 'ArrowRight' });

    const options = wrapper.findAll('[role="option"]');
    expect(options[1].attributes('tabindex')).toBe('0');
  });

  test('ArrowDown moves the highlight to the same column, one row down', async () => {
    const wrapper = mountGridListbox(3);

    const listbox = wrapper.find('[role="listbox"]');
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // highlights index 0 ("a")
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // moves to index 3 ("d")

    const options = wrapper.findAll('[role="option"]');
    expect(options[3].attributes('tabindex')).toBe('0');
  });

  test('ArrowUp moves the highlight to the same column, one row up', async () => {
    const wrapper = mountGridListbox(3);

    const listbox = wrapper.find('[role="listbox"]');
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // index 0 ("a")
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // index 3 ("d")
    await listbox.trigger('keydown', { key: 'ArrowUp' }); // back to index 0 ("a")

    const options = wrapper.findAll('[role="option"]');
    expect(options[0].attributes('tabindex')).toBe('0');
  });

  test('ArrowDown does nothing past the last row', async () => {
    const wrapper = mountGridListbox(3);

    const listbox = wrapper.find('[role="listbox"]');
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // index 0
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // index 3
    await listbox.trigger('keydown', { key: 'ArrowDown' }); // index 6 doesn't exist, no-op

    const options = wrapper.findAll('[role="option"]');
    expect(options[3].attributes('tabindex')).toBe('0');
  });
});
