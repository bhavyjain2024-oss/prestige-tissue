import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) {
      console.error("[razorpay-create-order] Razorpay keys are not configured");
      return new Response(
        JSON.stringify({ error: "Online payment is not configured yet" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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

    // Amount always comes from the stored order — never from the browser.
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("id, total, payment_status, razorpay_order_id")
      .eq("id", orderId)
      .single();
    if (fetchError || !order) {
      console.error("[razorpay-create-order] Order not found", { orderId, fetchError });
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (order.payment_status === "paid") {
      return new Response(JSON.stringify({ error: "This order is already paid" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const amountPaise = Math.round(Number(order.total) * 100);
    if (!amountPaise || amountPaise <= 0) {
      return new Response(JSON.stringify({ error: "Invalid order amount" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const auth = btoa(`${keyId}:${keySecret}`);
    const resp = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: order.id.slice(0, 40),
        notes: { order_id: order.id },
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error("[razorpay-create-order] Razorpay API error", { status: resp.status, errText });
      return new Response(JSON.stringify({ error: "Could not create payment order" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rzpOrder = await resp.json();

    const { error: updateError } = await supabase
      .from("orders")
      .update({ razorpay_order_id: rzpOrder.id })
      .eq("id", order.id);
    if (updateError) throw updateError;

    console.log("[razorpay-create-order] Razorpay order created", {
      orderId: order.id,
      razorpayOrderId: rzpOrder.id,
      amountPaise,
    });

    return new Response(
      JSON.stringify({
        razorpayOrderId: rzpOrder.id,
        amountPaise,
        currency: rzpOrder.currency || "INR",
        keyId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[razorpay-create-order] Error", { err: String(err) });
    return new Response(JSON.stringify({ error: "Failed to create payment order" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
