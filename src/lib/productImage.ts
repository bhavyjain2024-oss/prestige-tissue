/**
 * Product photos are portrait posters: main product photo on top,
 * description text panel at the bottom.
 * We display only the top (main product) portion via CSS cropping,
 * so the text area never shows in the store. The text itself lives
 * in the product description in the database.
 *
 * Top portion kept: 62% of the image height.
 * If a future photo has a different layout, adjust this value.
 */
export const PRODUCT_IMAGE_TOP_PERCENT = 62;

export function productImageStyle(): React.CSSProperties {
  return {
    objectFit: "cover",
    objectPosition: "top",
    height: `${PRODUCT_IMAGE_TOP_PERCENT}%`,
    width: "100%",
  };
}
