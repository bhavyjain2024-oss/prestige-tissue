/**
 * Product photos are portrait posters (~1050x1600):
 * - Top ~42%  = main product photo (packaging, napkins, marble table)
 * - Bottom ~58% = white text panel (title, SKU, ply, pcs, features, uses)
 *
 * The store must show ONLY the product photo — no text panel at all.
 * The text from the panel lives in the product description in the database.
 *
 * How the crop works:
 * Each display box is given an aspect ratio computed from that photo's real
 * dimensions so that `object-cover` (top-aligned) shows exactly the top 42%
 * of the source image and nothing below it. The image fills the box fully
 * (h-full w-full), so there is no empty gap and nothing is clipped.
 *
 * Aspect values below = (photo width / photo height) / 0.42, computed from
 * the actual pixel dimensions of public/products/product-01.jpg … 28.jpg.
 * If a future photo has a different layout, adjust PRODUCT_PHOTO_FRACTION
 * or add its aspect ratio here.
 */
export const PRODUCT_PHOTO_FRACTION = 0.42;

/** Fallback box aspect (~16/10) for any image not in the map. */
export const FALLBACK_PRODUCT_IMAGE_ASPECT = 1.6;

const ASPECT_BY_FILE: Record<string, number> = {
  "product-01.jpg": 1.593,
  "product-02.jpg": 1.576,
  "product-03.jpg": 1.648,
  "product-04.jpg": 1.55,
  "product-05.jpg": 1.56,
  "product-06.jpg": 1.65,
  "product-07.jpg": 1.502,
  "product-08.jpg": 1.655,
  "product-09.jpg": 1.569,
  "product-10.jpg": 1.557,
  "product-11.jpg": 1.624,
  "product-12.jpg": 1.66,
  "product-13.jpg": 1.674,
  "product-14.jpg": 1.64,
  "product-15.jpg": 1.671,
  "product-16.jpg": 1.552,
  "product-17.jpg": 1.683,
  "product-18.jpg": 1.583,
  "product-19.jpg": 1.66,
  "product-20.jpg": 1.629,
  "product-21.jpg": 1.674,
  "product-22.jpg": 1.552,
  "product-23.jpg": 1.631,
  "product-24.jpg": 1.612,
  "product-25.jpg": 1.619,
  "product-26.jpg": 1.564,
  "product-27.jpg": 1.593,
  "product-28.jpg": 1.502,
};

export function getProductImageAspect(imageUrl?: string | null): number {
  if (!imageUrl) return FALLBACK_PRODUCT_IMAGE_ASPECT;
  const file = imageUrl.split("/").pop() ?? "";
  return ASPECT_BY_FILE[file] ?? FALLBACK_PRODUCT_IMAGE_ASPECT;
}

export function productImageContainerStyle(
  imageUrl?: string | null
): React.CSSProperties {
  return { aspectRatio: String(getProductImageAspect(imageUrl)) };
}
