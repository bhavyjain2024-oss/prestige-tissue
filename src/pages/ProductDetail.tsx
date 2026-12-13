import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Minus, ShoppingCart, Mail, Phone, Truck } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import PriceDisplay from "@/components/PriceDisplay";
import { getCategoryLabel } from "@/lib/categories";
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
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
          <ShoppingCart size={32} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">Product not found</h3>
        <Button variant="outline" onClick={() => navigate("/products")}>
          Back to Shop
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button variant="ghost" size="sm" className="text-[#6B7280] hover:text-[#3A3A3A]" onClick={() => navigate("/products")}>
          ← Back to Shop
        </Button>
        <div className="mt-8 grid lg:grid-cols-2 gap-12">
          <div className="relative">
            {/* Main product photo only — bottom text panel of the poster is cropped out */}
            <ProductImage
              src={product.image_url}
              alt={product.name}
              className="w-full rounded-2xl border border-[#E8DCC4]/50"
            />
            <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-medium bg-white/90 backdrop-blur text-[#3A3A3A] border border-[#E8DCC4]/50 uppercase tracking-tighter">
              {getCategoryLabel(product.category)}
            </span>
          </div>

          <div className="space-y-6">
            <div>
              <CardHeader className="pb-0">
                <CardTitle className="text-4xl font-serif font-bold text-[#3A3A3A] leading-tight">
                  {product.name}
                </CardTitle>
                <CardDescription className="text-[#6B7280] mt-2 text-lg">
                  {product.description}
                </CardDescription>
              </CardHeader>
              <div className="flex flex-wrap items-start gap-4">
                <PriceDisplay price={product.price} mrp={product.mrp} variant="detail" />
                <span className="text-sm text-[#6B7280] bg-[#E8DCC4]/30 text-[#2D5A4A] px-3 py-1 rounded-full">
                  In Stock ({product.stock_quantity})
                </span>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-semibold text-[#3A3A3A]">Quantity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity === 1}
                  >
                    <Minus size={16} strokeWidth={2} />
                  </Button>
                  <span className="w-8 text-center font-medium text-[#3A3A3A]">{quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                    disabled={quantity >= product.stock_quantity}
                  >
                    <Plus size={16} strokeWidth={2} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Button
              className="w-full py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white transition-colors"
              onClick={() => {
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
              }}
            >
              <ShoppingCart size={20} strokeWidth={2} className="mr-2" />
              Add to Cart
            </Button>

            <div className="grid grid-cols-2 gap-4 text-sm text-[#6B7280]">
              <div className="flex items-center gap-2">
                <Truck size={16} strokeWidth={2} />
                <span>Free shipping on orders over ₹499</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={16} strokeWidth={2} />
                <span>Customer support</span>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full py-3 border-[#E8DCC4] text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
              onClick={() => navigate("/products")}
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
