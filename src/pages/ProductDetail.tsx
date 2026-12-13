import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Minus, ShoppingCart, Phone, Truck, ChevronLeft } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import PriceDisplay from "@/components/PriceDisplay";
import { getCategoryLabel } from "@/lib/categories";
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { toast } from "sonner";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  mrp?: number | null;
  image_url: string;
  category: string;
  stock_quantity: number;
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setProduct(null);
      setQuantity(1);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .single();

        if (error) throw error;
        setProduct(data as Product);
      } catch (err) {
        console.error("Error fetching product:", err);
        toast.error("Product not found");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
          <ShoppingCart size={32} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-4">Product not found</h3>
        <Button variant="outline" className="min-h-[48px] px-6" onClick={() => navigate("/products")}>
          Back to Shop
        </Button>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity,
    });
    toast.success("Added to cart", {
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Button
          variant="ghost"
          size="sm"
          className="text-[#6B7280] hover:text-[#3A3A3A] min-h-[44px] -ml-2 px-2"
          onClick={() => navigate("/products")}
        >
          <ChevronLeft size={18} strokeWidth={2} className="mr-1" />
          Back to Shop
        </Button>

        {/* Phone/tablet: stacked · PC: side by side */}
        <div className="mt-4 sm:mt-8 grid lg:grid-cols-2 gap-6 sm:gap-10 lg:gap-12">
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            {/* Main product photo only — bottom text panel of the poster is cropped out */}
            <ProductImage
              src={product.image_url}
              alt={product.name}
              className="w-full rounded-2xl border border-[#E8DCC4]/50"
            />
            <span className="absolute top-3 left-3 sm:top-4 sm:left-4 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-medium bg-white/90 backdrop-blur text-[#3A3A3A] border border-[#E8DCC4]/50 uppercase tracking-tighter">
              {getCategoryLabel(product.category)}
            </span>
          </div>

          <div className="space-y-5 sm:space-y-6">
            <div>
              <CardHeader className="p-0 pb-0">
                <CardTitle className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-[#3A3A3A] leading-tight">
                  {product.name}
                </CardTitle>
                <CardDescription className="text-[#6B7280] mt-2 text-base sm:text-lg leading-relaxed">
                  {product.description}
                </CardDescription>
              </CardHeader>
              <div className="mt-4 flex flex-wrap items-start gap-3 sm:gap-4">
                <PriceDisplay price={product.price} mrp={product.mrp} variant="detail" />
                <span className="text-sm text-[#6B7280] bg-[#E8DCC4]/30 text-[#2D5A4A] px-3 py-1 rounded-full">
                  In Stock ({product.stock_quantity})
                </span>
              </div>
            </div>

            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-semibold text-[#3A3A3A]">Quantity</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-2 sm:pt-3">
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-xl"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity === 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={18} strokeWidth={2} />
                  </Button>
                  <span className="w-10 text-center font-medium text-lg text-[#3A3A3A]" aria-live="polite">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-xl"
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                    disabled={quantity >= product.stock_quantity}
                    aria-label="Increase quantity"
                  >
                    <Plus size={18} strokeWidth={2} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Inline add-to-cart — tablet & PC */}
            <Button
              className="hidden lg:flex w-full min-h-[52px] py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white transition-colors"
              onClick={handleAddToCart}
            >
              <ShoppingCart size={20} strokeWidth={2} className="mr-2" />
              Add to Cart
            </Button>

            <div className="rounded-2xl border border-[#2D5A4A]/25 bg-[#2D5A4A]/5 px-4 py-3.5 space-y-2 text-sm">
              <p className="flex items-start gap-2 font-medium text-[#2D5A4A]">
                <Truck size={18} strokeWidth={2} className="shrink-0 mt-0.5" />
                <span>
                  Delivery charge ₹{DELIVERY_CHARGE} on orders below ₹{FREE_DELIVERY_THRESHOLD} ·{" "}
                  <strong>FREE delivery</strong> on orders ₹{FREE_DELIVERY_THRESHOLD} and above.
                </span>
              </p>
              <p className="flex items-center gap-2 text-[#6B7280] pl-7">
                <Phone size={16} strokeWidth={2} className="shrink-0" />
                <span>Customer support</span>
              </p>
            </div>

            <Button
              variant="outline"
              className="hidden lg:flex w-full min-h-[48px] py-3 border-[#E8DCC4] text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
              onClick={() => navigate("/products")}
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky add-to-cart bar — phone & tablet, always within thumb reach */}
      <div className="lg:hidden sticky bottom-0 z-40 bg-white/95 backdrop-blur border-t border-[#E8DCC4]/60 pb-safe">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-serif font-bold text-[#3A3A3A] leading-tight truncate">{product.name}</p>
            <p className="text-sm text-[#6B7280]">
              ₹{product.price.toFixed(0)}
              {product.mrp != null && product.mrp > product.price && (
                <span className="line-through ml-1.5 text-xs">₹{product.mrp.toFixed(0)}</span>
              )}
            </p>
          </div>
          <Button
            className="min-h-[48px] px-5 sm:px-7 font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white shrink-0"
            onClick={handleAddToCart}
          >
            <ShoppingCart size={18} strokeWidth={2} className="mr-2" />
            Add to Cart
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
