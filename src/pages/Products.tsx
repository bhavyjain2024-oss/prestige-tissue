import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import ProductCard from "@/components/ProductCard";
import { Input } from "@/components/ui/input";
import { Search, Filter } from "lucide-react";
import { CATEGORIES, groupProductsByCategory } from "@/lib/categories";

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

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [filtered, setFiltered] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("image_url");

        if (error) throw error;
        const allProducts = (data || []) as Product[];
        setProducts(allProducts);
        setFiltered(allProducts);
      } catch (err) {
        console.error("Error fetching products:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const result = products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "all" || p.category === category;
      return matchesSearch && matchesCategory;
    });
    setFiltered(result);
  }, [products, search, category]);

  const groups = groupProductsByCategory(filtered);

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#3A3A3A] mb-2">Shop All Products</h1>
            <p className="text-sm sm:text-base text-[#6B7280]">Premium disposable tissues by Prestige Tissues by Laxmi Eco Ware</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72 lg:w-80">
              <Search size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
              />
            </div>
            <div className="relative flex-1 sm:w-56 lg:w-64">
              <Filter size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-[#E8DCC4]/50 bg-white text-[#3A3A3A] focus:border-[#2D5A4A] appearance-none cursor-pointer"
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
            <p className="text-[#6B7280]">Loading products...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-20 h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
              <Search size={32} strokeWidth={2} className="text-[#6B7280]" />
            </div>
            <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">No products found</h3>
            <p className="text-[#6B7280]">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="space-y-12 sm:space-y-16">
            {groups.map((group) => (
              <div key={group.category}>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-5 sm:mb-8 border-b-2 border-[#E8DCC4]/60 pb-4">
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">{group.label}</h2>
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

        <div className="mt-10 sm:mt-12 text-center text-[#6B7280] text-sm pb-safe">
          Showing {filtered.length} of {products.length} products
        </div>
      </div>
    </div>
  );
};

export default Products;
