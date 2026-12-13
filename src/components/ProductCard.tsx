import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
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
    <Card className="relative overflow-hidden group border-[#E8DCC4]/50 hover:border-[#E8DCC4] transition-all duration-300">
      <Link to={`/products/${product.id}`} className="block cursor-pointer" aria-label={`View ${product.name}`}>
        <div className="relative aspect-[4/5] overflow-hidden bg-[#F7F3EA]">
          {/* Main product photo only — bottom description panel of the poster is cropped out */}
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              style={{ height: "62%" }}
              loading="lazy"
            />
          </div>
          <span className="absolute top-3 left-3 px-2 py-1 rounded-full text-[10px] font-medium bg-white/90 backdrop-blur text-[#3A3A3A] border border-[#E8DCC4]/50 uppercase tracking-tighter z-10">
            {product.category}
          </span>
        </div>
      </Link>
      <div className="absolute top-3 right-3 z-20">
        <Button
          variant="ghost"
          size="icon"
          className="bg-white/90 backdrop-blur hover:bg-white"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setLiked(!liked);
          }}
        >
          <Heart size={18} strokeWidth={2} fill={liked ? "#EF4444" : "none"} />
        </Button>
      </div>
      <Link to={`/products/${product.id}`} className="block cursor-pointer">
        <CardHeader className="p-4 pt-0">
          <h3 className="font-serif font-semibold text-[#3A3A3A] leading-tight hover:text-[#2D5A4A] transition-colors">{product.name}</h3>
          <p className="text-xs text-[#6B7280] mt-1 line-clamp-2">{product.description}</p>
        </CardHeader>
      </Link>
      <CardFooter className="p-4 pt-0">
        <div className="flex items-center justify-between w-full">
          <span className="font-serif font-bold text-[#3A3A3A] text-lg">₹{product.price.toFixed(0)}</span>
          <Button
            size="sm"
            className="bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white px-3 py-2"
            onClick={handleAdd}
          >
            <Plus size={16} strokeWidth={2} />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
