import { Package } from "lucide-react";
import { productImageContainerStyle } from "@/lib/productImage";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders a product photo cropped to its main product-photo portion only.
 * The bottom text panel of the poster is never shown (see productImage.ts).
 * The box aspect ratio is matched to the source photo so the image fills
 * the box completely — no empty gap, no clipped title.
 * Products without a photo yet (e.g. HRT / M-Fold) show a clean placeholder.
 */
export default function ProductImage({
  src,
  alt,
  className = "",
  imgClassName = "",
}: ProductImageProps) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F7F3EA] ${className}`}
        style={productImageContainerStyle(src)}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-2 text-[#2D5A4A]/60 px-4 text-center">
          <Package size={40} strokeWidth={1.5} />
          <span className="text-xs font-medium uppercase tracking-wider">
            Photo coming soon
          </span>
        </div>
      </div>
    );
  }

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
