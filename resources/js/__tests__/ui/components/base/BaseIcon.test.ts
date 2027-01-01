import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import BaseIcon from '@/ui/components/base/BaseIcon.vue';

describe('BaseIcon', () => {
  test('uses the full icon name for src, alt and title', () => {
    const wrapper = mount(BaseIcon, { props: { icon: 'timer icon' } });

    expect(wrapper.attributes()).toMatchObject({
      src: '/images/timer icon.png',
      alt: 'timer icon',
      title: 'timer icon',
    });
  });
});
