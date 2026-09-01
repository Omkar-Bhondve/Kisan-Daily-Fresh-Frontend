/**
 * Strict variant-aware cart item matcher.
 *
 * Two cart items are the "same" only when:
 *   - Their product_id values match   AND
 *   - Their variant keys match (both absent  OR  both present and equal)
 *
 * There is NO greedy fallback — a 500g variant will never accidentally match
 * a 1kg variant even if they share the same product_id.
 *
 * @param {object} item             - A cart item from the store (has product_id, product_variant_id?)
 * @param {string|number} productId - The product id to compare against
 * @param {object|null} variant     - The selected variant object (may have product_variant_id / variant_id / id)
 * @returns {boolean}
 */
export const isSameCartItem = (item, productId, variant = null) => {
  if (!item || !productId) return false;

  // 1. Product must match
  const itemProductId = item.product_id ?? item.id;
  if (String(itemProductId) !== String(productId)) return false;

  // 2. Resolve variant IDs from both sides
  const itemVariantId =
    item.product_variant_id != null ? String(item.product_variant_id)
    : item.variant_id        != null ? String(item.variant_id)
    : null;

  const selectedVariantId =
    variant?.product_variant_id != null ? String(variant.product_variant_id)
    : variant?.variant_id        != null ? String(variant.variant_id)
    : variant?.id                != null ? String(variant.id)
    : null;

  // 3. Strict symmetry: both absent → match; both present → must be equal; mismatch → no match
  if (!itemVariantId && !selectedVariantId) return true;   // no-variant product
  if (!itemVariantId || !selectedVariantId) return false;  // one has variant, other doesn't
  return itemVariantId === selectedVariantId;              // exact variant match
};

/**
 * Resolve variant id from a raw variant object.
 * Returns the numeric id or null.
 */
export const resolveVariantId = (variant) => {
  if (!variant) return null;
  const raw =
    variant.product_variant_id ?? variant.variant_id ?? variant.id ?? null;
  return raw != null ? Number(raw) : null;
};

