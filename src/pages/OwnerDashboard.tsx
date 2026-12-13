import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  IndianRupee,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Search,
  ChevronDown,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  ShieldAlert,
  Pencil,
  Trash2,
  Plus,
  Save,
  X,
  Eye,
  EyeOff,
  QrCode,
  Smartphone,
  Upload,
  Trash2 as TrashIcon,
} from "lucide-react";
import { toast } from "sonner";
import ProductImage from "@/components/ProductImage";
import { CATEGORIES, getCategoryLabel } from "@/lib/categories";

type Order = {
  id: string;
  user_id: string | null;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  upi_ref?: string | null;
  paid_at?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payment_verified_at?: string | null;
  payment_verified_by?: string | null;
  payment_claim_ref?: string | null;
  payment_claim_at?: string | null;
  confirmation_email_at?: string | null;
  confirmation_whatsapp_at?: string | null;
  created_at: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  mrp: number | null;
  image_url: string | null;
  category: string | null;
  stock_quantity: number;
  is_active: boolean;
};

type Customer = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  role: string | null;
};

type Tab = "overview" | "orders" | "products" | "customers" | "payments" | "verify";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;

const statusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoney(n: number) {
  return `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function whatsappNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length > 10) return digits;
  return null;
}

function buildWhatsAppMessage(order: Order, items: OrderItem[]): string {
  const lines: string[] = [];
  lines.push(`*Prestige Tissues by Laxmi Eco Ware*`);
  lines.push(`Order #${order.id.slice(0, 8).toUpperCase()} — ${order.status === "confirmed" ? "CONFIRMED ✅" : order.status}`);
  lines.push("");
  lines.push("Items ordered:");
  for (const i of items) {
    lines.push(`• ${i.product_name} × ${i.quantity} — ${formatMoney(Number(i.total_price))}`);
  }
  lines.push("");
  lines.push(`Subtotal: ${formatMoney(Number(order.subtotal))}`);
  lines.push(`Delivery: ${Number(order.shipping) === 0 ? "FREE" : formatMoney(Number(order.shipping))}`);
  lines.push(`Total: ${formatMoney(Number(order.total))}`);
  lines.push(
    `Payment: ${
      order.payment_status === "paid"
        ? order.payment_method === "razorpay"
          ? "Paid online (UPI / Card / Netbanking)"
          : order.payment_method === "upi"
            ? "Paid via UPI"
            : "Paid"
        : order.payment_method === "cash"
          ? "Cash on Delivery — please keep the amount ready"
          : "Payment pending"
    }`
  );
  lines.push("");
  lines.push(`Deliver to: ${order.first_name} ${order.last_name || ""}`.trim());
  lines.push(`${order.address}, ${order.city}, ${order.state} - ${order.zip_code}`);
  return lines.join("\n");
}

const OwnerDashboard = () => {
  const [tab, setTab] = useState<Tab>("overview");

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [upiQrUrl, setUpiQrUrl] = useState<string | null>(null);
  const [upiId, setUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);

  // ---------- Load dashboard data (open access — no login required) ----------
  useEffect(() => {
    const load = async () => {
      setLoadingData(true);
      try {
        const [ordersRes, itemsRes, productsRes, customersRes, settingsRes] = await Promise.all([
          supabase.from("orders").select("*").order("created_at", { ascending: false }),
          supabase.from("order_items").select("*"),
          supabase.from("products").select("*").order("image_url"),
          supabase.from("profiles").select("*").order("updated_at", { ascending: false }),
          supabase.from("store_settings").select("*").eq("id", 1).single(),
        ]);
        if (ordersRes.error) throw ordersRes.error;
        if (itemsRes.error) throw itemsRes.error;
        if (productsRes.error) throw productsRes.error;
        if (customersRes.error) throw customersRes.error;
        setOrders((ordersRes.data || []) as Order[]);
        setOrderItems((itemsRes.data || []) as OrderItem[]);
        setProducts((productsRes.data || []) as Product[]);
        setCustomers((customersRes.data || []) as Customer[]);
        if (settingsRes.data) {
          setUpiQrUrl(settingsRes.data.upi_qr_url || null);
          setUpiId(settingsRes.data.upi_id || "");
          setPayeeName(settingsRes.data.payee_name || "");
        }
      } catch (err) {
        console.error("Error loading dashboard data:", err);
        toast.error("Could not load dashboard data. Please try again.");
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, []);

  // ---------- Derived stats ----------
  const stats = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.total), 0);
    const pendingCount = orders.filter((o) => o.status === "pending").length;
    const deliveredCount = orders.filter((o) => o.status === "delivered").length;
    const itemsSold = orderItems.reduce((sum, i) => sum + i.quantity, 0);
    const lowStock = products.filter((p) => p.stock_quantity <= 5).length;
    return { totalRevenue, pendingCount, deliveredCount, itemsSold, lowStock };
  }, [orders, orderItems, products]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const item of orderItems) {
      const cur = map.get(item.product_id) || { name: item.product_name, qty: 0, revenue: 0 };
      cur.qty += item.quantity;
      cur.revenue += Number(item.total_price);
      map.set(item.product_id, cur);
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [orderItems]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === "all" || o.status === orderStatusFilter;
      const q = orderSearch.toLowerCase();
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        `${o.first_name} ${o.last_name}`.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.phone || "").includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // Direct-UPI orders awaiting the owner's manual verification. Razorpay
  // orders never appear here — they are verified automatically by signature.
  const pendingVerifications = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.payment_method === "upi" &&
          o.payment_status !== "paid" &&
          o.status !== "cancelled"
      ),
    [orders]
  );

  const itemsByOrder = useMemo(() => {
    const map = new Map<string, OrderItem[]>();
    for (const item of orderItems) {
      const arr = map.get(item.order_id) || [];
      arr.push(item);
      map.set(item.order_id, arr);
    }
    return map;
  }, [orderItems]);

  // ---------- Actions ----------
  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const prev = orders;
    setOrders((list) => list.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
    const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
    if (error) {
      setOrders(prev);
      toast.error("Could not update status: " + error.message);
    } else {
      toast.success(`Order marked as ${newStatus}`);
    }
  };

  // Owner confirms a direct-UPI payment after checking their bank/UPI app.
  const handleVerifyPayment = async (order: Order) => {
    setVerifyingId(order.id);
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        status: "confirmed",
        payment_verified_at: now,
        payment_verified_by: "owner",
        paid_at: now,
      })
      .eq("id", order.id);
    setVerifyingId(null);
    if (error) {
      toast.error("Could not verify payment: " + error.message);
      return;
    }
    setOrders((list) =>
      list.map((o) =>
        o.id === order.id
          ? { ...o, payment_status: "paid", status: "confirmed", payment_verified_at: now, payment_verified_by: "owner", paid_at: now }
          : o
      )
    );
    // Email/WhatsApp the customer their confirmed bill summary.
    supabase.functions
      .invoke("send-order-confirmation", { body: { orderId: order.id } })
      .catch((notifyErr) => console.error("Confirmation send failed:", notifyErr));
    toast.success(`Payment verified — order #${order.id.slice(0, 8).toUpperCase()} confirmed`);
  };

  const handleRejectPayment = async (order: Order) => {
    if (!window.confirm(`Reject payment for order #${order.id.slice(0, 8).toUpperCase()}? The order will be cancelled.`)) return;
    setVerifyingId(order.id);
    const { error } = await supabase
      .from("orders")
      .update({ status: "cancelled", payment_status: "failed" })
      .eq("id", order.id);
    setVerifyingId(null);
    if (error) {
      toast.error("Could not reject payment: " + error.message);
      return;
    }
    setOrders((list) =>
      list.map((o) => (o.id === order.id ? { ...o, status: "cancelled", payment_status: "failed" } : o))
    );
    toast.success("Payment rejected — order cancelled");
  };

  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSaving(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") || editingProduct.name),
      description: String(form.get("description") || ""),
      price: Number(form.get("price") || editingProduct.price),
      mrp: form.get("mrp") ? Number(form.get("mrp")) : null,
      category: String(form.get("category") || editingProduct.category || ""),
      stock_quantity: Number(form.get("stock_quantity") || 0),
      is_active: form.get("is_active") === "on",
    };
    const { data, error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", editingProduct.id)
      .select()
      .single();
    setSaving(false);
    if (error) {
      toast.error("Could not save product: " + error.message);
      return;
    }
    setProducts((list) => list.map((p) => (p.id === editingProduct.id ? (data as Product) : p)));
    setEditingProduct(null);
    toast.success("Product updated");
  };

  const handleAddProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") || ""),
      description: String(form.get("description") || ""),
      price: Number(form.get("price") || 0),
      mrp: form.get("mrp") ? Number(form.get("mrp")) : null,
      category: String(form.get("category") || "toilet-rolls-2ply"),
      stock_quantity: Number(form.get("stock_quantity") || 0),
      image_url: String(form.get("image_url") || "") || null,
      is_active: true,
    };
    const { data, error } = await supabase.from("products").insert(payload).select().single();
    setSaving(false);
    if (error) {
      toast.error("Could not add product: " + error.message);
      return;
    }
    setProducts((list) => [...list, data as Product]);
    setShowAddForm(false);
    toast.success("Product added");
  };

  const handleToggleActive = async (product: Product) => {
    const next = !product.is_active;
    setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, is_active: next } : p)));
    const { error } = await supabase.from("products").update({ is_active: next }).eq("id", product.id);
    if (error) {
      setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, is_active: product.is_active } : p)));
      toast.error("Could not update product: " + error.message);
    } else {
      toast.success(next ? "Product is now visible in the store" : "Product hidden from the store");
    }
  };

  // ---------- Payment settings (UPI QR) ----------
  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file for the QR code");
      return;
    }
    setUploadingQr(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `upi-qr.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("payment-qr")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("payment-qr").getPublicUrl(path);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;
      const { error } = await supabase
        .from("store_settings")
        .update({ upi_qr_url: publicUrl, updated_at: new Date().toISOString() })
        .eq("id", 1);
      if (error) throw error;
      setUpiQrUrl(publicUrl);
      toast.success("QR code updated! Customers will now see it at checkout.");
    } catch (err: any) {
      toast.error("Could not upload QR code: " + (err.message || "please try again"));
    } finally {
      setUploadingQr(false);
      e.target.value = "";
    }
  };

  const handleRemoveQr = async () => {
    if (!window.confirm("Remove the UPI QR code from checkout?")) return;
    const { error } = await supabase
      .from("store_settings")
      .update({ upi_qr_url: null, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      toast.error("Could not remove QR code: " + error.message);
      return;
    }
    setUpiQrUrl(null);
    toast.success("QR code removed");
  };

  const handleSaveUpiId = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayment(true);
    const { error } = await supabase
      .from("store_settings")
      .update({
        upi_id: upiId.trim() || null,
        payee_name: payeeName.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    setSavingPayment(false);
    if (error) {
      toast.error("Could not save UPI settings: " + error.message);
      return;
    }
    toast.success("UPI settings saved — customers can now pay at checkout");
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}" permanently? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) {
      toast.error("Could not delete product: " + error.message);
      return;
    }
    setProducts((list) => list.filter((p) => p.id !== product.id));
    toast.success("Product deleted");
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={18} strokeWidth={2} /> },
    { id: "orders", label: `Orders (${orders.length})`, icon: <ShoppingBag size={18} strokeWidth={2} /> },
    { id: "products", label: `Products (${products.length})`, icon: <Package size={18} strokeWidth={2} /> },
    { id: "customers", label: `Customers (${customers.length})`, icon: <Users size={18} strokeWidth={2} /> },
    { id: "payments", label: "Payments", icon: <QrCode size={18} strokeWidth={2} /> },
    {
      id: "verify",
      label: `Verify Payments${pendingVerifications.length > 0 ? ` (${pendingVerifications.length})` : ""}`,
      icon: <ShieldAlert size={18} strokeWidth={2} />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#3A3A3A]">Owner Dashboard</h1>
            <p className="text-[#6B7280] text-sm mt-1 break-words">
              Prestige Tissues by Laxmi Eco Ware
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2D5A4A] text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider shrink-0">
            <ShieldAlert size={14} strokeWidth={2} /> Owner
          </span>
        </div>

        {/* Tabs — swipeable row on phone/tablet, wraps on PC */}
        <div className="flex gap-2 mb-6 sm:mb-8 overflow-x-auto scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? "bg-[#3A3A3A] text-white"
                  : "bg-white border border-[#E8DCC4]/60 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {loadingData ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30 mb-4" />
            <p className="text-[#6B7280]">Loading dashboard...</p>
          </div>
        ) : (
          <>
            {/* ---------- OVERVIEW ---------- */}
            {tab === "overview" && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <Card className="border-[#E8DCC4]/50">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-[#6B7280] text-xs font-medium uppercase tracking-wider mb-2">
                        <IndianRupee size={16} strokeWidth={2} /> Total Revenue
                      </div>
                      <p className="font-serif font-bold text-xl sm:text-2xl text-[#3A3A3A] break-words">{formatMoney(stats.totalRevenue)}</p>
                      <p className="text-xs text-[#6B7280] mt-1">Excluding cancelled orders</p>
                    </CardContent>
                  </Card>
                  <Card className="border-[#E8DCC4]/50">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-[#6B7280] text-xs font-medium uppercase tracking-wider mb-2">
                        <ShoppingBag size={16} strokeWidth={2} /> Total Orders
                      </div>
                      <p className="font-serif font-bold text-xl sm:text-2xl text-[#3A3A3A]">{orders.length}</p>
                      <p className="text-xs text-[#6B7280] mt-1">{stats.itemsSold} items sold</p>
                    </CardContent>
                  </Card>
                  <Card className="border-[#E8DCC4]/50">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-[#6B7280] text-xs font-medium uppercase tracking-wider mb-2">
                        <Clock size={16} strokeWidth={2} /> Pending Orders
                      </div>
                      <p className="font-serif font-bold text-xl sm:text-2xl text-amber-600">{stats.pendingCount}</p>
                      <p className="text-xs text-[#6B7280] mt-1">Need your attention</p>
                    </CardContent>
                  </Card>
                  <Card className="border-[#E8DCC4]/50">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-[#6B7280] text-xs font-medium uppercase tracking-wider mb-2">
                        <Users size={16} strokeWidth={2} /> Customers
                      </div>
                      <p className="font-serif font-bold text-xl sm:text-2xl text-[#3A3A3A]">{customers.length}</p>
                      <p className="text-xs text-[#6B7280] mt-1">{stats.lowStock} products low on stock</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                  <Card className="border-[#E8DCC4]/50">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">Recent Orders</CardTitle>
                      <CardDescription className="text-[#6B7280]">Latest orders from customers</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {orders.length === 0 ? (
                        <p className="text-sm text-[#6B7280] py-6 text-center">No orders yet. New orders will appear here.</p>
                      ) : (
                        <div className="space-y-3">
                          {orders.slice(0, 5).map((o) => (
                            <div key={o.id} className="flex items-center justify-between gap-3 border-b border-[#E8DCC4]/40 pb-3 last:border-0 last:pb-0">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#3A3A3A] truncate">
                                  #{o.id.slice(0, 8).toUpperCase()} · {o.first_name} {o.last_name}
                                </p>
                                <p className="text-xs text-[#6B7280]">{formatDate(o.created_at)}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-sm font-semibold text-[#3A3A3A]">{formatMoney(Number(o.total))}</span>
                                <span className={`px-2 py-1 rounded-full text-[11px] font-medium capitalize ${statusStyles[o.status] || "bg-gray-100 text-gray-700"}`}>
                                  {o.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-[#E8DCC4]/50">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">Best Selling Products</CardTitle>
                      <CardDescription className="text-[#6B7280]">By quantity sold</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {topProducts.length === 0 ? (
                        <p className="text-sm text-[#6B7280] py-6 text-center">No sales yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {topProducts.map((p, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-3 border-b border-[#E8DCC4]/40 pb-3 last:border-0 last:pb-0">
                              <p className="text-sm text-[#3A3A3A] truncate">{p.name}</p>
                              <p className="text-sm shrink-0">
                                <span className="font-semibold text-[#3A3A3A]">{p.qty} sold</span>
                                <span className="text-[#6B7280]"> · {formatMoney(p.revenue)}</span>
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {/* ---------- ORDERS ---------- */}
            {tab === "orders" && (
              <Card className="border-[#E8DCC4]/50">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">All Orders</CardTitle>
                      <CardDescription className="text-[#6B7280]">
                        View customer details, items and update order status
                      </CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-64">
                        <Search size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                        <Input
                          placeholder="Search name, email, phone, order #..."
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          className="pl-10 h-11 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                        />
                      </div>
                      <select
                        value={orderStatusFilter}
                        onChange={(e) => setOrderStatusFilter(e.target.value)}
                        className="px-3 h-11 rounded-xl border border-[#E8DCC4]/50 bg-white text-[#3A3A3A] text-sm cursor-pointer"
                      >
                        <option value="all">All Statuses</option>
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredOrders.length === 0 ? (
                    <div className="py-12 text-center">
                      <ShoppingBag size={36} strokeWidth={1.5} className="mx-auto text-[#6B7280] mb-3" />
                      <p className="font-serif font-semibold text-[#3A3A3A]">No orders found</p>
                      <p className="text-sm text-[#6B7280]">Orders placed by customers will appear here.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => {
                        const items = itemsByOrder.get(order.id) || [];
                        const expanded = expandedOrder === order.id;
                        return (
                          <div key={order.id} className="border border-[#E8DCC4]/60 rounded-2xl bg-white overflow-hidden">
                            <button
                              onClick={() => setExpandedOrder(expanded ? null : order.id)}
                              className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 min-h-[56px] text-left hover:bg-[#FAF9F5] transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {expanded ? <ChevronDown size={18} strokeWidth={2} className="text-[#6B7280] shrink-0" /> : <ChevronRight size={18} strokeWidth={2} className="text-[#6B7280] shrink-0" />}
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#3A3A3A]">
                                    #{order.id.slice(0, 8).toUpperCase()} · {order.first_name} {order.last_name}
                                  </p>
                                  <p className="text-xs text-[#6B7280] truncate">{formatDate(order.created_at)} · {order.city}, {order.state}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-sm font-bold text-[#3A3A3A]">{formatMoney(Number(order.total))}</span>
                                <span className={`px-2 py-1 rounded-full text-[11px] font-medium capitalize ${statusStyles[order.status] || "bg-gray-100 text-gray-700"}`}>
                                  {order.status}
                                </span>
                              </div>
                            </button>

                            {expanded && (
                              <div className="border-t border-[#E8DCC4]/50 px-4 py-4 bg-[#FAF9F5] space-y-4">
                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                                  <div className="space-y-1.5">
                                    <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">Customer</p>
                                    <p className="text-[#3A3A3A] font-medium">{order.first_name} {order.last_name}</p>
                                    <p className="flex items-center gap-1.5 text-[#6B7280]"><Mail size={14} strokeWidth={2} /> {order.email}</p>
                                    {order.phone && (
                                      <p className="flex items-center gap-1.5 text-[#6B7280]"><Phone size={14} strokeWidth={2} /> {order.phone}</p>
                                    )}
                                  </div>
                                  <div className="space-y-1.5">
                                    <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">Delivery Address</p>
                                    <p className="flex items-start gap-1.5 text-[#6B7280]">
                                      <MapPin size={14} strokeWidth={2} className="mt-0.5 shrink-0" />
                                      <span>{order.address}, {order.city}, {order.state} - {order.zip_code}</span>
                                    </p>
                                  </div>
                                  <div className="space-y-1.5">
                                    <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">Payment Summary</p>
                                    <p className="text-[#6B7280]">Subtotal: {formatMoney(Number(order.subtotal))}</p>
                                    <p className="text-[#6B7280]">Shipping: {formatMoney(Number(order.shipping))}</p>
                                    <p className="text-[#3A3A3A] font-semibold">Total: {formatMoney(Number(order.total))}</p>
                                    <p className="text-xs text-[#6B7280] capitalize">
                                      Payment:{" "}
                                      {order.payment_method === "razorpay"
                                        ? "Online (Razorpay)"
                                        : order.payment_method === "upi"
                                          ? "UPI (Direct)"
                                          : "Cash on Delivery"}{" "}
                                      · {order.payment_status}
                                    </p>
                                    {order.payment_method === "razorpay" && order.razorpay_payment_id && (
                                      <p className="text-xs text-[#6B7280]">
                                        Razorpay Payment ID:{" "}
                                        <span className="font-medium text-[#3A3A3A]">{order.razorpay_payment_id}</span>
                                      </p>
                                    )}
                                    {order.payment_verified_by && (
                                      <p className="text-xs text-[#6B7280]">
                                        Verified:{" "}
                                        <span className="font-medium text-[#3A3A3A]">
                                          {order.payment_verified_by === "owner"
                                            ? "By you (owner)"
                                            : order.payment_verified_by === "razorpay-webhook"
                                              ? "Automatically (Razorpay webhook)"
                                              : "Automatically (Razorpay)"}
                                        </span>
                                        {order.payment_verified_at && ` · ${formatDate(order.payment_verified_at)}`}
                                      </p>
                                    )}
                                    {order.payment_method === "upi" && order.upi_ref && (
                                      <p className="text-xs text-[#6B7280]">
                                        UPI Ref: <span className="font-medium text-[#3A3A3A]">{order.upi_ref}</span>
                                      </p>
                                    )}
                                    {order.payment_method === "upi" && order.paid_at && (
                                      <p className="text-xs text-[#6B7280]">
                                        Paid: {formatDate(order.paid_at)}
                                      </p>
                                    )}
                                    {(order.confirmation_email_at || order.confirmation_whatsapp_at) && (
                                      <p className="text-xs text-[#6B7280]">
                                        Confirmation sent:{" "}
                                        <span className="font-medium text-[#3A3A3A]">
                                          {[
                                            order.confirmation_email_at ? "Email" : null,
                                            order.confirmation_whatsapp_at ? "WhatsApp" : null,
                                          ]
                                            .filter(Boolean)
                                            .join(" + ")}
                                        </span>
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div>
                                  <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280] mb-2">Items Ordered</p>
                                  {items.length === 0 ? (
                                    <p className="text-sm text-[#6B7280]">No item details recorded for this order.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {items.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between gap-3 bg-white border border-[#E8DCC4]/50 rounded-xl px-3 py-2">
                                          <p className="text-sm text-[#3A3A3A] truncate">{item.product_name} <span className="text-[#6B7280]">× {item.quantity}</span></p>
                                          <p className="text-sm font-medium text-[#3A3A3A] shrink-0">{formatMoney(Number(item.total_price))}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {(() => {
                                  const waNumber = whatsappNumber(order.phone);
                                  if (!waNumber) return null;
                                  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
                                    buildWhatsAppMessage(order, items)
                                  )}`;
                                  return (
                                    <div className="flex flex-wrap items-center gap-3">
                                      <a
                                        href={waLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white text-sm font-medium transition-colors"
                                      >
                                        <Smartphone size={16} strokeWidth={2} />
                                        WhatsApp order summary to customer
                                      </a>
                                      <span className="text-xs text-[#6B7280]">
                                        Opens WhatsApp with the full bill pre-filled — just press send.
                                      </span>
                                    </div>
                                  );
                                })()}

                                <div className="flex flex-wrap items-center gap-3">
                                  <Label className="text-sm font-medium text-[#3A3A3A]">Order Status</Label>
                                  <select
                                    value={order.status}
                                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                    className="px-3 h-11 rounded-xl border border-[#E8DCC4]/60 bg-white text-[#3A3A3A] text-sm cursor-pointer"
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                    ))}
                                  </select>
                                  {order.status === "pending" && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-100 px-2.5 py-1.5 rounded-full">
                                      <Clock size={14} strokeWidth={2} /> Awaiting confirmation
                                    </span>
                                  )}
                                  {order.status === "delivered" && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-800 bg-green-100 px-2.5 py-1.5 rounded-full">
                                      <CheckCircle2 size={14} strokeWidth={2} /> Delivered
                                    </span>
                                  )}
                                  {order.status === "shipped" && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-800 bg-purple-100 px-2.5 py-1.5 rounded-full">
                                      <Truck size={14} strokeWidth={2} /> In transit
                                    </span>
                                  )}
                                  {order.status === "cancelled" && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-800 bg-red-100 px-2.5 py-1.5 rounded-full">
                                      <XCircle size={14} strokeWidth={2} /> Cancelled
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* ---------- PRODUCTS ---------- */}
            {tab === "products" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#6B7280]">
                    {products.length} products · {products.filter((p) => p.is_active).length} visible in store
                  </p>
                  <Button
                    onClick={() => { setShowAddForm((v) => !v); setEditingProduct(null); }}
                    className="bg-[#2D5A4A] hover:bg-[#234739] text-white"
                  >
                    <Plus size={18} strokeWidth={2} className="mr-1" /> Add Product
                  </Button>
                </div>

                {showAddForm && (
                  <Card className="border-[#E8DCC4]/60">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">Add New Product</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleAddProduct} className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Product Name</Label>
                          <Input name="name" required placeholder="e.g. Prestige Prime Toilet Roll — 1 Pc" className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Description</Label>
                          <Input name="description" placeholder="Short description shown on the product page" className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Selling Price (₹)</Label>
                          <Input name="price" type="number" min="0" step="1" required placeholder="8" className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>MRP (₹) — optional</Label>
                          <Input name="mrp" type="number" min="0" step="1" placeholder="70" className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Category</Label>
                          <select name="category" className="w-full px-3 py-2 rounded-xl border border-[#E8DCC4]/60 bg-white text-[#3A3A3A] text-sm cursor-pointer">
                            {CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Stock Quantity</Label>
                          <Input name="stock_quantity" type="number" min="0" step="1" defaultValue={100} className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Photo Path (optional)</Label>
                          <Input name="image_url" placeholder="/products/product-29.jpg" className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="flex gap-3 sm:col-span-2">
                          <Button type="submit" disabled={saving} className="bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
                            <Save size={16} strokeWidth={2} className="mr-1" /> {saving ? "Saving..." : "Add Product"}
                          </Button>
                          <Button type="button" variant="outline" onClick={() => setShowAddForm(false)} className="border-[#E8DCC4] text-[#3A3A3A]">
                            <X size={16} strokeWidth={2} className="mr-1" /> Cancel
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {editingProduct && (
                  <Card className="border-[#2D5A4A]/40">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">Edit Product</CardTitle>
                      <CardDescription className="text-[#6B7280] truncate">{editingProduct.name}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleSaveProduct} className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Product Name</Label>
                          <Input name="name" defaultValue={editingProduct.name} required className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Description</Label>
                          <Input name="description" defaultValue={editingProduct.description || ""} className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Selling Price (₹)</Label>
                          <Input name="price" type="number" min="0" step="1" defaultValue={editingProduct.price} required className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>MRP (₹)</Label>
                          <Input name="mrp" type="number" min="0" step="1" defaultValue={editingProduct.mrp ?? ""} className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Category</Label>
                          <select name="category" defaultValue={editingProduct.category || ""} className="w-full px-3 py-2 rounded-xl border border-[#E8DCC4]/60 bg-white text-[#3A3A3A] text-sm cursor-pointer">
                            {CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Stock Quantity</Label>
                          <Input name="stock_quantity" type="number" min="0" step="1" defaultValue={editingProduct.stock_quantity} className="rounded-xl border-[#E8DCC4]/60" />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-[#3A3A3A] sm:col-span-2 cursor-pointer">
                          <input type="checkbox" name="is_active" defaultChecked={editingProduct.is_active} className="h-4 w-4 accent-[#2D5A4A]" />
                          Visible in store
                        </label>
                        <div className="flex gap-3 sm:col-span-2">
                          <Button type="submit" disabled={saving} className="bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
                            <Save size={16} strokeWidth={2} className="mr-1" /> {saving ? "Saving..." : "Save Changes"}
                          </Button>
                          <Button type="button" variant="outline" onClick={() => setEditingProduct(null)} className="border-[#E8DCC4] text-[#3A3A3A]">
                            <X size={16} strokeWidth={2} className="mr-1" /> Cancel
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {products.map((product) => (
                    <Card key={product.id} className={`border-[#E8DCC4]/50 overflow-hidden ${!product.is_active ? "opacity-60" : ""}`}>
                      <ProductImage src={product.image_url} alt={product.name} className="w-full" />
                      <CardContent className="p-4 space-y-2">
                        <p className="font-serif font-semibold text-[#3A3A3A] leading-snug line-clamp-2 min-h-[2.5rem]">{product.name}</p>
                        <p className="text-xs text-[#6B7280]">{getCategoryLabel(product.category)}</p>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-bold text-[#3A3A3A]">{formatMoney(Number(product.price))}</span>
                          {product.mrp != null && Number(product.mrp) > Number(product.price) && (
                            <span className="text-[#6B7280] line-through text-xs">MRP {formatMoney(Number(product.mrp))}</span>
                          )}
                        </div>
                        <p className={`text-xs font-medium ${product.stock_quantity <= 5 ? "text-red-600" : "text-[#6B7280]"}`}>
                          Stock: {product.stock_quantity}{product.stock_quantity <= 5 ? " (low)" : ""}
                        </p>
                        <div className="flex items-center gap-1.5 pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 min-h-[44px] border-[#E8DCC4] text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                            onClick={() => { setEditingProduct(product); setShowAddForm(false); }}
                          >
                            <Pencil size={14} strokeWidth={2} className="mr-1" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-[44px] min-w-[44px] border-[#E8DCC4] text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                            onClick={() => handleToggleActive(product)}
                            title={product.is_active ? "Hide from store" : "Show in store"}
                            aria-label={product.is_active ? "Hide from store" : "Show in store"}
                          >
                            {product.is_active ? <EyeOff size={14} strokeWidth={2} /> : <Eye size={14} strokeWidth={2} />}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-[44px] min-w-[44px] border-red-200 text-red-600 hover:bg-red-50"
                            onClick={() => handleDeleteProduct(product)}
                            title="Delete product"
                            aria-label="Delete product"
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* ---------- CUSTOMERS ---------- */}
            {tab === "customers" && (
              <Card className="border-[#E8DCC4]/50">
                <CardHeader>
                  <CardTitle className="font-serif font-bold text-[#3A3A3A]">Registered Customers</CardTitle>
                  <CardDescription className="text-[#6B7280]">Everyone who has created an account on your store</CardDescription>
                </CardHeader>
                <CardContent>
                  {customers.length === 0 ? (
                    <div className="py-12 text-center">
                      <Users size={36} strokeWidth={1.5} className="mx-auto text-[#6B7280] mb-3" />
                      <p className="font-serif font-semibold text-[#3A3A3A]">No customers yet</p>
                      <p className="text-sm text-[#6B7280]">Customers who sign up will appear here.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                      <table className="w-full text-left border-collapse min-w-[640px]">
                        <thead>
                          <tr className="border-b border-[#E8DCC4]/50">
                            <th className="py-3 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Name</th>
                            <th className="py-3 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Email</th>
                            <th className="py-3 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Phone</th>
                            <th className="py-3 text-xs font-medium text-[#6B7280] uppercase tracking-wider">City</th>
                            <th className="py-3 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Role</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customers.map((c) => (
                            <tr key={c.id} className="border-b border-[#E8DCC4]/40 hover:bg-[#FAF9F5] transition-colors">
                              <td className="py-3 text-sm font-medium text-[#3A3A3A]">
                                {c.first_name || c.last_name ? `${c.first_name || ""} ${c.last_name || ""}`.trim() : "—"}
                              </td>
                              <td className="py-3 text-sm text-[#6B7280]">{c.email || "—"}</td>
                              <td className="py-3 text-sm text-[#6B7280]">{c.phone || "—"}</td>
                              <td className="py-3 text-sm text-[#6B7280]">{c.city || "—"}</td>
                              <td className="py-3 text-sm">
                                {c.role === "owner" ? (
                                  <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-[#2D5A4A] text-white uppercase">Owner</span>
                                ) : (
                                  <span className="px-2 py-1 rounded-full text-[11px] font-medium bg-[#E8DCC4]/40 text-[#3A3A3A]">Customer</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* ---------- VERIFY PAYMENTS ---------- */}
            {tab === "verify" && (
              <div className="space-y-6">
                <Card className="border-[#E8DCC4]/50">
                  <CardHeader>
                    <CardTitle className="font-serif font-bold text-[#3A3A3A] flex items-center gap-2">
                      <ShieldAlert size={20} strokeWidth={2} className="text-[#2D5A4A]" />
                      Verify Direct-UPI Payments
                    </CardTitle>
                    <CardDescription className="text-[#6B7280]">
                      Customers can no longer mark their own payment as done. For direct-UPI
                      orders below, check your bank / UPI app for the exact amount, then approve.
                      Razorpay (Pay Online) orders are verified automatically and never appear here.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pendingVerifications.length === 0 ? (
                      <div className="py-10 text-center">
                        <CheckCircle2 size={36} strokeWidth={1.5} className="mx-auto text-[#2D5A4A] mb-3" />
                        <p className="font-serif font-semibold text-[#3A3A3A]">All caught up</p>
                        <p className="text-sm text-[#6B7280]">No direct-UPI payments are waiting for verification.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingVerifications.map((order) => {
                          const items = itemsByOrder.get(order.id) || [];
                          return (
                            <div key={order.id} className="border border-amber-200 bg-amber-50/60 rounded-2xl px-4 py-4 space-y-3">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#3A3A3A]">
                                    #{order.id.slice(0, 8).toUpperCase()} · {order.first_name} {order.last_name}
                                  </p>
                                  <p className="text-xs text-[#6B7280]">
                                    {formatDate(order.created_at)} · {order.email}
                                    {order.phone ? ` · ${order.phone}` : ""}
                                  </p>
                                  {items.length > 0 && (
                                    <p className="text-xs text-[#6B7280] mt-1">
                                      {items.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-lg font-serif font-bold text-[#3A3A3A]">{formatMoney(Number(order.total))}</p>
                                  <p className="text-[11px] text-[#6B7280]">
                                    Subtotal {formatMoney(Number(order.subtotal))} + Delivery {formatMoney(Number(order.shipping))}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <Button
                                  onClick={() => handleVerifyPayment(order)}
                                  disabled={verifyingId === order.id}
                                  className="flex-1 min-h-[48px] bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif disabled:opacity-60"
                                >
                                  <CheckCircle2 size={18} strokeWidth={2} className="mr-2" />
                                  {verifyingId === order.id ? "Verifying..." : "I received this payment — Confirm Order"}
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={() => handleRejectPayment(order)}
                                  disabled={verifyingId === order.id}
                                  className="min-h-[48px] border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60"
                                >
                                  <XCircle size={18} strokeWidth={2} className="mr-2" />
                                  Not received — Reject
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ---------- PAYMENTS ---------- */}
            {tab === "payments" && (
              <div className="grid lg:grid-cols-2 gap-6 items-start">
                <div className="space-y-6">
                  <Card className="border-[#E8DCC4]/50">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A] flex items-center gap-2">
                        <Smartphone size={20} strokeWidth={2} className="text-[#2D5A4A]" />
                        UPI Payment Gateway
                      </CardTitle>
                      <CardDescription className="text-[#6B7280]">
                        When a customer chooses UPI at checkout, their GPay / PhonePe / Paytm app
                        opens directly with your UPI ID and the exact bill amount already filled in.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleSaveUpiId} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="upiId" className="text-xs font-medium text-[#6B7280] uppercase">Your UPI ID</Label>
                          <Input
                            id="upiId"
                            placeholder="e.g. 9448981880@idfcbank"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            className="h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                          />
                          <p className="text-xs text-[#6B7280]">
                            The UPI ID money is sent to. Find it in your GPay / PhonePe / bank app.
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="payeeName" className="text-xs font-medium text-[#6B7280] uppercase">Payee Name (shown in customer's UPI app)</Label>
                          <Input
                            id="payeeName"
                            placeholder="e.g. Prestige Tissues by Laxmi Eco Ware"
                            value={payeeName}
                            onChange={(e) => setPayeeName(e.target.value)}
                            className="h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                          />
                        </div>
                        <Button
                          type="submit"
                          disabled={savingPayment}
                          className="w-full min-h-[48px] bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif disabled:opacity-60"
                        >
                          <Save size={16} strokeWidth={2} className="mr-2" />
                          {savingPayment ? "Saving..." : "Save UPI Settings"}
                        </Button>
                        {upiId.trim() ? (
                          <p className="text-sm text-[#2D5A4A] font-medium flex items-center gap-1.5">
                            <CheckCircle2 size={16} strokeWidth={2} />
                            UPI gateway is live — customers can pay {upiId.trim()} at checkout.
                          </p>
                        ) : (
                          <p className="text-sm text-amber-700 font-medium">
                            No UPI ID saved yet — UPI option is hidden at checkout until you add one.
                          </p>
                        )}
                      </form>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E8DCC4]/50">
                    <CardHeader>
                      <CardTitle className="font-serif font-bold text-[#3A3A3A]">How payments work</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm text-[#6B7280]">
                      <p><span className="font-semibold text-[#3A3A3A]">Cash on Delivery:</span> Customer pays in cash when the order is delivered. The order shows as payment pending until you collect it.</p>
                      <p><span className="font-semibold text-[#3A3A3A]">Pay Online (Razorpay) — recommended:</span> Customer pays by UPI, card or netbanking in Razorpay's secure checkout. The system verifies the payment signature on the server and confirms the order automatically — the customer cannot fake it, and there is no "I have paid" button. A Razorpay webhook provides a second automatic confirmation.</p>
                      <p><span className="font-semibold text-[#3A3A3A]">UPI (Direct):</span> Customer's UPI app opens with your UPI ID and the exact bill amount pre-filled. The order stays <span className="font-semibold text-[#3A3A3A]">pending</span> until you check your bank/UPI app and approve it in the <span className="font-semibold text-[#3A3A3A]">Verify Payments</span> tab. Customers can no longer confirm their own payment.</p>
                      <p>If a customer closes the app mid-payment, they can finish paying anytime from My Account → Orders → Pay Now.</p>
                    </CardContent>
                  </Card>
                </div>

                <Card className="border-[#E8DCC4]/50">
                  <CardHeader>
                    <CardTitle className="font-serif font-bold text-[#3A3A3A] flex items-center gap-2">
                      <QrCode size={20} strokeWidth={2} className="text-[#2D5A4A]" />
                      Static QR Code (optional backup)
                    </CardTitle>
                    <CardDescription className="text-[#6B7280]">
                      Optional. The checkout now generates a QR for each bill's exact amount
                      automatically. Upload a static QR only if you want one shown as a backup.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {upiQrUrl ? (
                      <div className="text-center space-y-3">
                        <img
                          src={upiQrUrl}
                          alt="Your UPI QR code"
                          className="mx-auto w-56 h-56 object-contain rounded-2xl bg-white border border-[#E8DCC4]/60 p-2"
                        />
                        <p className="text-sm text-[#2D5A4A] font-medium">Static QR saved</p>
                        <div className="flex flex-col sm:flex-row gap-2 justify-center">
                          <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white text-sm font-medium cursor-pointer transition-colors">
                            <Upload size={16} strokeWidth={2} />
                            {uploadingQr ? "Uploading..." : "Replace QR Code"}
                            <input type="file" accept="image/*" className="hidden" onChange={handleQrUpload} disabled={uploadingQr} />
                          </label>
                          <Button
                            variant="outline"
                            onClick={handleRemoveQr}
                            className="min-h-[44px] px-4 border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <TrashIcon size={16} strokeWidth={2} className="mr-2" />
                            Remove QR
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center space-y-3 py-2">
                        <div className="w-20 h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto">
                          <QrCode size={36} strokeWidth={1.5} className="text-[#2D5A4A]" />
                        </div>
                        <p className="text-sm text-[#6B7280] px-2">
                          No static QR uploaded. That's fine — the amount-specific QR is generated
                          automatically at checkout from your UPI ID.
                        </p>
                        <label className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#2D5A4A] hover:bg-[#234a3d] text-white text-sm font-medium cursor-pointer transition-colors">
                          <Upload size={18} strokeWidth={2} />
                          {uploadingQr ? "Uploading..." : "Upload QR Code"}
                          <input type="file" accept="image/*" className="hidden" onChange={handleQrUpload} disabled={uploadingQr} />
                        </label>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default OwnerDashboard;
