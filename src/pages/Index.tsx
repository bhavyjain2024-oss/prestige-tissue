import { useEffect, useState } from "react";
import { Sparkles, Leaf, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("image_url");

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

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[#2D5A4A]/90">
          <div className="absolute inset-0 bg-gradient-to-b from-[#2D5A4A]/90 to-[#2D5A4A] pointer-events-none" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC4]/20 border border-[#E8DCC4]/30 text-[#E8DCC4] text-xs font-medium uppercase tracking-widest mb-6">
            <Sparkles size={14} strokeWidth={2} />
            New Collection
          </div>
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-white mb-6 tracking-tight leading-tight">
            Prestige Tissues<br />
            <span className="text-[#E8DCC4]">by Laxmi Eco Ware</span>
          </h1>
          <p className="text-lg md:text-xl text-[#E8DCC4]/90 max-w-2xl mx-auto font-light leading-relaxed">
            Soft, premium disposable tissues crafted for your everyday comfort. Eco-friendly, gentle, and beautifully designed.
          </p>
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

      {/* All Products */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="text-3xl font-serif font-bold text-[#3A3A3A] mb-2">All Products</h2>
            <p className="text-[#6B7280]">
              {loading
                ? "Loading our tissue collections..."
                : `Showing all ${products.length} products by Prestige Tissues by Laxmi Eco Ware`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20">
                <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
                <p className="text-[#6B7280]">Loading products...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">No products found</h3>
                <p className="text-[#6B7280]">Please check back soon.</p>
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
