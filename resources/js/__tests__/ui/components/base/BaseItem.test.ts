import { render, screen } from '@testing-library/vue';
import { describe, test, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
import BaseItem from '@/ui/components/base/BaseItem.vue';
import { i18n } from '@/ui/main';

const renderItem = (props: Record<string, unknown> = {}) =>
  render(BaseItem, {
    props: { item: 'gold', ...props },
    global: { plugins: [i18n] },
  });

describe('BaseItem size', () => {
  test('defaults to base size', () => {
    renderItem();
    const image = screen.getByRole('img', { name: /game item/i });
    expect(image).toHaveClass('h-(--item-img-size)');
    expect(image).not.toHaveClass('h-(--item-img-size-sm)');
  });

  test('applies sm size', () => {
    renderItem({ size: 'sm' });
    const image = screen.getByRole('img', { name: /game item/i });
    expect(image).toHaveClass(
      'h-(--item-img-size-sm)',
      'w-(--item-img-size-sm)',
    );
    expect(image.closest('.item')).toHaveClass('h-9', 'w-9');
  });
});
