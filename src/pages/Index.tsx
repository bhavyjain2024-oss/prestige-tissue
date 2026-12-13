import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Leaf, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import ProductCard from "@/components/ProductCard";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category: string;
  stock_quantity: number;
};

const Index = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("image_url")
          .limit(8);

        if (error) throw error;
        setProducts(data || []);
      } catch (err) {
        console.error("Error fetching products:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleAddToCart = (product: Product) => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity: 1,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[#2D5A4A]/90">
          <div className="absolute inset-0 bg-gradient-to-b from-[#2D5A4A]/90 to-[#2D5A4A] pointer-events-none" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-32 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC4]/20 border border-[#E8DCC4]/30 text-[#E8DCC4] text-xs font-medium uppercase tracking-widest mb-6">
            <Sparkles size={14} strokeWidth={2} />
            New Collection
          </div>
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-white mb-6 tracking-tight leading-tight">
            Prestige Tissues<br />
            <span className="text-[#E8DCC4]">by Laxmi Eco Ware</span>
          </h1>
          <p className="text-lg md:text-xl text-[#E8DCC4]/90 mb-10 max-w-2xl mx-auto font-light leading-relaxed">
            Soft, premium disposable tissues crafted for your everyday comfort. Eco-friendly, gentle, and beautifully designed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              className="px-8 py-4 text-lg font-serif bg-[#E8DCC4] text-[#3A3A3A] hover:bg-[#D4C5A8] transition-colors"
            >
              <Link to="/products">
                Shop Now <ArrowRight size={20} strokeWidth={2} className="ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Leaf size={24} strokeWidth={2} className="text-[#2D5A4A]" />,
                title: "Eco-Friendly",
                desc: "Sustainable materials for a greener planet.",
              },
              {
                icon: <CheckCircle size={24} strokeWidth={2} className="text-[#2D5A4A]" />,
                title: "Premium Quality",
                desc: "Soft, strong tissues for everyday comfort.",
              },
              {
                icon: <Sparkles size={24} strokeWidth={2} className="text-[#2D5A4A]" />,
                title: "Elegant Design",
                desc: "Beautiful packaging that complements your home.",
              },
            ].map((feature) => (
              <div key={feature.title} className="p-6 rounded-2xl bg-[#FAF9F5] border border-[#E8DCC4]/50">
                <div className="w-12 h-12 rounded-xl bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="font-serif font-semibold text-[#3A3A3A] mb-2">{feature.title}</h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-serif font-bold text-[#3A3A3A] mb-2">Featured Products</h2>
              <p className="text-[#6B7280]">Discover our most popular tissue collections</p>
            </div>
            <Button
              asChild
              variant="outline"
              className="text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
            >
              <Link to="/products">View All</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <div className="col-span-4 flex flex-col items-center justify-center py-20">
                <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
                <p className="text-[#6B7280]">Loading products...</p>
              </div>
            ) : (
              products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
