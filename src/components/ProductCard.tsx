import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import ProductImage from "@/components/ProductImage";
import PriceDisplay from "@/components/PriceDisplay";
import { getCategoryLabel } from "@/lib/categories";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  mrp?: number | null;
  image_url: string;
  category: string;
  stock_quantity: number;
}

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [liked, setLiked] = useState(false);
  const { addItem } = useCart();

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity: 1,
    });
    toast.success("Added to cart", {
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <Card className="relative flex h-full flex-col overflow-hidden group border-[#E8DCC4]/50 hover:border-[#E8DCC4] transition-all duration-300">
      <Link
        to={`/products/${product.id}`}
        className="block cursor-pointer"
        aria-label={`View ${product.name}`}
      >
        {/* Main product photo only — bottom text panel of the poster is cropped out */}
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className="w-full"
          imgClassName="transition-transform duration-500 group-hover:scale-105"
        />
      </Link>
      <span className="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-10 inline-block max-w-[62%] truncate px-2 py-1 rounded-full text-[9px] sm:text-[10px] font-medium bg-white/90 backdrop-blur text-[#3A3A3A] border border-[#E8DCC4]/50 uppercase tracking-tighter">
        {getCategoryLabel(product.category)}
      </span>
      <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-20">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 sm:h-9 sm:w-9 bg-white/90 backdrop-blur hover:bg-white"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setLiked(!liked);
          }}
          aria-label={liked ? "Remove from favourites" : "Add to favourites"}
        >
          <Heart size={18} strokeWidth={2} fill={liked ? "#EF4444" : "none"} />
        </Button>
      </div>
      <Link to={`/products/${product.id}`} className="block cursor-pointer">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <h3 className="font-serif font-semibold text-sm sm:text-base text-[#3A3A3A] leading-snug hover:text-[#2D5A4A] transition-colors line-clamp-2">
            {product.name}
          </h3>
          <p className="hidden sm:block text-xs text-[#6B7280] mt-1 line-clamp-2">
            {product.description}
          </p>
        </CardHeader>
      </Link>
      <CardFooter className="mt-auto p-3 sm:p-4 pt-2">
        <div className="flex items-end justify-between w-full gap-2">
          <PriceDisplay price={product.price} mrp={product.mrp} variant="card" />
          <Button
            size="sm"
            className="bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white px-3 py-2 min-h-[44px] min-w-[44px] shrink-0"
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus size={18} strokeWidth={2} />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
