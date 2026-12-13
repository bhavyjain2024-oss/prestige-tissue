import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STORE_NAME = "Prestige Tissues by Laxmi Eco Ware";

function inr(n: number): string {
  return `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function shortRef(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length > 10) return digits;
  return null;
}

function paymentLabel(order: any): string {
  if (order.payment_status === "paid") {
    if (order.payment_method === "razorpay") return "Paid online (UPI / Card / Netbanking)";
    if (order.payment_method === "upi") return "Paid via UPI";
    return "Paid";
  }
  if (order.payment_method === "cash") return "Cash on Delivery — please keep the amount ready";
  return "Payment pending";
}

function buildSummary(order: any, items: any[]): { text: string; html: string } {
  const ref = shortRef(order.id);
  const lines: string[] = [];
  lines.push(`Order ${ref} — ${order.status === "confirmed" ? "CONFIRMED" : order.status}`);
  lines.push("");
  lines.push("Items ordered:");
  for (const i of items) {
    lines.push(`• ${i.product_name} × ${i.quantity} — ${inr(i.total_price)}`);
  }
  lines.push("");
  lines.push(`Subtotal: ${inr(order.subtotal)}`);
  lines.push(
    `Delivery: ${Number(order.shipping) === 0 ? "FREE" : inr(order.shipping)}`
  );
  lines.push(`Total: ${inr(order.total)}`);
  lines.push(`Payment: ${paymentLabel(order)}`);
  lines.push("");
  lines.push(`Deliver to: ${order.first_name} ${order.last_name || ""}`.trim());
  lines.push(`${order.address}, ${order.city}, ${order.state} - ${order.zip_code}`);
  if (order.phone) lines.push(`Phone: ${order.phone}`);

  const itemRows = items
    .map(
      (i) =>
        `<tr><td style="padding:8px 10px;border-bottom:1px solid #eee;">${i.product_name}</td><td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;">${i.quantity}</td><td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;">${inr(i.unit_price)}</td><td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;">${inr(i.total_price)}</td></tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#3A3A3A;">
    <div style="background:#2D5A4A;color:#fff;padding:20px 24px;border-radius:12px 12px 0 0;">
      <h1 style="margin:0;font-size:20px;">${STORE_NAME}</h1>
      <p style="margin:6px 0 0;font-size:14px;opacity:.9;">Order ${ref} — ${order.status === "confirmed" ? "Confirmed ✅" : order.status}</p>
    </div>
    <div style="border:1px solid #E8DCC4;border-top:none;border-radius:0 0 12px 12px;padding:20px 24px;">
      <p style="margin:0 0 14px;font-size:15px;">Hi ${order.first_name}, thank you for your order!</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr style="background:#FAF9F5;">
          <th style="padding:8px 10px;text-align:left;">Item</th>
          <th style="padding:8px 10px;text-align:center;">Qty</th>
          <th style="padding:8px 10px;text-align:right;">Price</th>
          <th style="padding:8px 10px;text-align:right;">Amount</th>
        </tr>
        ${itemRows}
      </table>
      <table style="width:100%;font-size:14px;margin-top:12px;">
        <tr><td style="padding:3px 0;">Subtotal</td><td style="text-align:right;">${inr(order.subtotal)}</td></tr>
        <tr><td style="padding:3px 0;">Delivery</td><td style="text-align:right;">${Number(order.shipping) === 0 ? "FREE" : inr(order.shipping)}</td></tr>
        <tr><td style="padding:6px 0;font-weight:bold;font-size:16px;">Total</td><td style="text-align:right;font-weight:bold;font-size:16px;">${inr(order.total)}</td></tr>
      </table>
      <p style="font-size:14px;margin:14px 0 0;"><strong>Payment:</strong> ${paymentLabel(order)}</p>
      <p style="font-size:14px;margin:14px 0 0;"><strong>Deliver to:</strong><br/>${order.first_name} ${order.last_name || ""}<br/>${order.address}, ${order.city}, ${order.state} - ${order.zip_code}${order.phone ? `<br/>Phone: ${order.phone}` : ""}</p>
      <p style="font-size:13px;color:#6B7280;margin:18px 0 0;">Questions about your order? Just reply to this email or contact the store. Thank you for shopping with ${STORE_NAME}!</p>
    </div>
  </div>`;

  return { text: lines.join("\n"), html };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId } = await req.json();
    if (!orderId) {
      return new Response(JSON.stringify({ error: "Missing orderId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();
    if (orderError || !order) {
      console.error("[send-order-confirmation] Order not found", { orderId, orderError });
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: items } = await supabase
      .from("order_items")
      .select("product_name, quantity, unit_price, total_price")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    const orderItems = items || [];
    const { text, html } = buildSummary(order, orderItems);
    const ref = shortRef(order.id);
    const result: Record<string, unknown> = { email: "skipped", whatsapp: "skipped" };

    // ---- Email via Resend (optional; needs RESEND_API_KEY) ----
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("ORDER_FROM_EMAIL") || "orders@prestigetissues.in";
    if (resendKey && order.email) {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `${STORE_NAME} <${fromEmail}>`,
          to: [order.email],
          subject: `Order ${ref} confirmed — ${STORE_NAME}`,
          text,
          html,
        }),
      });
      if (resp.ok) {
        result.email = "sent";
        console.log("[send-order-confirmation] Email sent", { orderId, ref });
      } else {
        const errText = await resp.text();
        result.email = "failed";
        console.error("[send-order-confirmation] Resend error", { orderId, status: resp.status, errText });
      }
    } else {
      console.log("[send-order-confirmation] Email skipped (no RESEND_API_KEY or email)", { orderId });
    }

    // ---- WhatsApp via Meta Cloud API (optional; needs WHATSAPP_TOKEN + WHATSAPP_PHONE_ID) ----
    const waToken = Deno.env.get("WHATSAPP_TOKEN");
    const waPhoneId = Deno.env.get("WHATSAPP_PHONE_ID");
    const phone = normalizePhone(order.phone);
    if (waToken && waPhoneId && phone) {
      const waText = `*${STORE_NAME}*\nOrder ${ref} confirmed ✅\n\n${text}`;
      const resp = await fetch(
        `https://graph.facebook.com/v21.0/${waPhoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: waText },
          }),
        }
      );
      if (resp.ok) {
        result.whatsapp = "sent";
        console.log("[send-order-confirmation] WhatsApp sent", { orderId, ref });
      } else {
        const errText = await resp.text();
        result.whatsapp = "failed";
        console.error("[send-order-confirmation] WhatsApp API error", { orderId, status: resp.status, errText });
      }
    } else {
      console.log("[send-order-confirmation] WhatsApp skipped (API not configured)", { orderId });
    }

    // Record what was sent so the owner dashboard can show it.
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = {};
    if (result.email === "sent") updates.confirmation_email_at = now;
    if (result.whatsapp === "sent") updates.confirmation_whatsapp_at = now;
    if (Object.keys(updates).length > 0) {
      const { error: updError } = await supabase
        .from("orders")
        .update(updates)
        .eq("id", orderId);
      if (updError) {
        console.error("[send-order-confirmation] Failed to record timestamps", { orderId, updError });
      }
    }

    return new Response(JSON.stringify({ ok: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-order-confirmation] Error", { err: String(err) });
    return new Response(JSON.stringify({ error: "Failed to send confirmation" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
