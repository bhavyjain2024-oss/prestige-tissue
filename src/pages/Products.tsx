import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Filter, Plus } from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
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

  const categories = ["all", ...new Set(products.map((p) => p.category))];

  useEffect(() => {
    let result = products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "all" || p.category === category;
      return matchesSearch && matchesCategory;
    });
    setFiltered(result);
  }, [products, search, category]);

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-serif font-bold text-[#3A3A3A] mb-2">Shop All Products</h1>
            <p className="text-[#6B7280]">Premium disposable tissues by Prestige Tissues by Laxmi Eco Ware</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
              />
            </div>
            <div className="relative flex-1 sm:w-64">
              <Filter size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8DCC4]/50 bg-white text-[#3A3A3A] focus:border-[#2D5A4A] appearance-none cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full flex flex-col items-center justify-center py-20">
              <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
              <p className="text-[#6B7280]">Loading products...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
              <div className="w-20 h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
                <Search size={32} strokeWidth={2} className="text-[#6B7280]" />
              </div>
              <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">No products found</h3>
              <p className="text-[#6B7280]">Try adjusting your search or filters</p>
            </div>
          ) : (
            filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))
          )}
        </div>

        <div className="mt-12 text-center text-[#6B7280] text-sm">
          Showing {filtered.length} of {products.length} products
        </div>
      </div>
    </div>
  );
};

export default Products;
