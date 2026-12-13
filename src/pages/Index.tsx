import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Leaf, CheckCircle, ArrowRight, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { groupProductsByCategory } from "@/lib/categories";
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";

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

  const groups = groupProductsByCategory(products);

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[#2D5A4A]/90">
          <div className="absolute inset-0 bg-gradient-to-b from-[#2D5A4A]/90 to-[#2D5A4A] pointer-events-none" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC4]/20 border border-[#E8DCC4]/30 text-[#E8DCC4] text-[11px] sm:text-xs font-medium uppercase tracking-widest mb-5 sm:mb-6">
            <Sparkles size={14} strokeWidth={2} />
            New Collection
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-serif font-bold text-white mb-4 sm:mb-6 tracking-tight leading-[1.1]">
            Prestige Tissues<br />
            <span className="text-[#E8DCC4]">by Laxmi Eco Ware</span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-[#E8DCC4]/90 max-w-2xl mx-auto font-light leading-relaxed px-1">
            Soft, premium disposable tissues crafted for your everyday comfort. Eco-friendly, gentle, and beautifully designed.
          </p>
          <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              asChild
              className="w-full sm:w-auto min-h-[48px] px-8 text-base font-serif bg-[#E8DCC4] text-[#2D5A4A] hover:bg-[#DCCBA6]"
            >
              <Link to="/products">
                Shop Now
                <ArrowRight size={18} strokeWidth={2} className="ml-2" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full sm:w-auto min-h-[48px] px-8 text-base font-serif bg-transparent border-[#E8DCC4]/60 text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/products">Browse All Products</Link>
            </Button>
          </div>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white">
            <Truck size={16} strokeWidth={2} className="shrink-0" />
            Delivery ₹{DELIVERY_CHARGE} below ₹{FREE_DELIVERY_THRESHOLD} · FREE delivery on orders ₹{FREE_DELIVERY_THRESHOLD}+
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-10 sm:py-14 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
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
              {
                icon: <Truck size={24} strokeWidth={2} className="text-[#2D5A4A]" />,
                title: "Delivery Charges",
                desc: `₹${DELIVERY_CHARGE} delivery on orders below ₹${FREE_DELIVERY_THRESHOLD}. FREE delivery on all orders of ₹${FREE_DELIVERY_THRESHOLD} and above.`,
              },
            ].map((feature) => (
              <div key={feature.title} className="p-5 sm:p-6 rounded-2xl bg-[#FAF9F5] border border-[#E8DCC4]/50">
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

      {/* Products grouped by price-list category */}
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#3A3A3A] mb-2">Our Products</h2>
            <p className="text-sm sm:text-base text-[#6B7280] px-2">
              {loading
                ? "Loading our tissue collections..."
                : `All ${products.length} products by Prestige Tissues by Laxmi Eco Ware, grouped as per our price list`}
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
              <p className="text-[#6B7280]">Loading products...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">No products found</h3>
              <p className="text-[#6B7280]">Please check back soon.</p>
            </div>
          ) : (
            <div className="space-y-12 sm:space-y-16 lg:space-y-20">
              {groups.map((group) => (
                <div key={group.category} id={group.category}>
                  <div className="flex flex-wrap items-end justify-between gap-3 mb-5 sm:mb-8 border-b-2 border-[#E8DCC4]/60 pb-4">
                    <div className="min-w-0">
                      <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">{group.label}</h3>
                      {group.description && (
                        <p className="text-sm text-[#6B7280] mt-1">{group.description}</p>
                      )}
                    </div>
                    <span className="text-xs font-medium uppercase tracking-wider text-[#2D5A4A] bg-[#E8DCC4]/40 px-3 py-1 rounded-full shrink-0">
                      {group.products.length} {group.products.length === 1 ? "product" : "products"}
                    </span>
                  </div>
                  {/* Phone: 2 cols · Tablet: 3 cols · PC: 4 cols */}
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                    {group.products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      {/* Footer is rendered globally in App.tsx (includes the Owner Dashboard link at the end of the page) */}
    </div>
  );
};

export default Index;
