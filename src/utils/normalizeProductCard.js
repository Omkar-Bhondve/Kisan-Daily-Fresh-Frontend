import { buildAssetUrl } from './api';

export const normalizeProductCard = (product) => {
  const price = Number.parseFloat(product.starting_price ?? product.price ?? 0);
  const originalPrice = Number.parseFloat(product.original_price ?? product.originalPrice ?? price);
  const safePrice = Number.isFinite(price) ? price : 0;
  const safeOriginalPrice = Number.isFinite(originalPrice) ? originalPrice : safePrice;

  return {
    ...product,
    id: product.product_id ?? product.id,
    product_id: product.product_id ?? product.id,
    name: product.name ?? product.product_name ?? 'Product',
    image: buildAssetUrl(
      product.image ??
      product.image_url ??
      product.product_image ??
      product.primary_image ??
      product.image1 ??
      product.gallery_images?.[0] ??
      null
    ),
    category: product.category_name ?? product.category ?? '',
    price: safePrice,
    originalPrice: safeOriginalPrice,
    gst: Number.parseFloat(product.gst ?? product.gst_percentage ?? 0) || 0,
    discount: safeOriginalPrice > safePrice
      ? Math.round(((safeOriginalPrice - safePrice) / safeOriginalPrice) * 100)
      : 0,
    unit: product.variants?.[0]?.unit_name ?? product.variants?.[0]?.unit ?? product.unit_name ?? (product.unit && product.unit !== "unit" ? product.unit : ""),
    unit_name: product.variants?.[0]?.unit_name ?? product.unit_name ?? null,
    inStock: product.inStock ?? true,
    variants: (Array.isArray(product.variants) && product.variants.length > 0)
      ? product.variants
      : (product.product_variant_id != null || product.variant_id != null)
        ? [{
            product_variant_id: product.product_variant_id ?? product.variant_id,
            variant_id: product.variant_id ?? product.product_variant_id,
            variant_name: product.variant_name ?? product.unit_name ?? product.unit ?? '1 unit',
            unit_name: product.unit_name ?? product.unit ?? null,
            price: safePrice,
            discount_price: safePrice,
            original_price: safeOriginalPrice,
          }]
        : [],
  };
};
