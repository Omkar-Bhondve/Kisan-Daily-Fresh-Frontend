import { isSameCartItem } from './cartItem';

describe('isSameCartItem', () => {
  it('matches a cart item by product id when no variant is selected', () => {
    const cartItem = { product_id: 12, product_variant_id: null, quantity: 2 };
    expect(isSameCartItem(cartItem, 12, null)).toBe(true);
    expect(isSameCartItem(cartItem, 13, null)).toBe(false);
  });

  it('matches variant-specific cart items using product_variant_id', () => {
    const cartItem = { product_id: 12, product_variant_id: 44, quantity: 3 };
    expect(isSameCartItem(cartItem, 12, { product_variant_id: 44 })).toBe(true);
    expect(isSameCartItem(cartItem, 12, { product_variant_id: 45 })).toBe(false);
  });

  it('treats a product without a variant as distinct from a varianted cart item', () => {
    const cartItem = { product_id: 12, product_variant_id: 44, quantity: 3 };
    expect(isSameCartItem(cartItem, 12, null)).toBe(false);
  });
});
