import { productImageContainerStyle } from "@/lib/productImage";

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders a product photo cropped to its main product-photo portion only.
 * The bottom text panel of the poster is never shown (see productImage.ts).
 * The box aspect ratio is matched to the source photo so the image fills
 * the box completely — no empty gap, no clipped title.
 */
export default function ProductImage({
  src,
  alt,
  className = "",
  imgClassName = "",
}: ProductImageProps) {
  return (
    <div
      className={`overflow-hidden bg-[#F7F3EA] ${className}`}
      style={productImageContainerStyle(src)}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`h-full w-full object-cover object-top ${imgClassName}`}
      />
    </div>
  );
}
