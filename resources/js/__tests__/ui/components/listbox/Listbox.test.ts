import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import { h } from 'vue';
import ListboxRoot from '@/ui/components/listbox/ListboxRoot.vue';
import ListboxItem from '@/ui/components/listbox/ListboxItem.vue';
import { keyBindings } from '@/clientScripts/advclientKeyBindings';
import { mockGridLayout } from '@/__tests__/mocks/gridLayout';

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
