import { NextResponse } from "next/server";
import crypto from "crypto";
import Razorpay from "razorpay";
import { getSessionFromCookies } from "@/lib/auth/session";
import { requireSupabaseAdminClient } from "@/lib/supabase/admin";
import { getRazorpayConfig } from "@/lib/orders/razorpay-config";
import { finalizePaidOrder } from "@/lib/orders/finalize-paid-order";

function signaturesMatch(expectedHex, provided) {
  if (typeof provided !== "string") return false;
  const expected = Buffer.from(expectedHex, "utf8");
  const actual = Buffer.from(provided, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export async function POST(request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Please sign in first" }, { status: 401 });
  }

  const { dbOrderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
    await request.json().catch(() => ({})) ?? {};

  if (!dbOrderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return NextResponse.json(
      { error: "Missing payment details" },
      { status: 400 },
    );
  }

  const config = getRazorpayConfig();
  if (!config) return NextResponse.json({ error: "Online payment is unavailable in this environment." }, { status: 503 });

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", config.keySecret)
    .update(body)
    .digest("hex");

  if (!signaturesMatch(expectedSignature, razorpaySignature)) {
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 400 },
    );
  }

  const supabase = requireSupabaseAdminClient();

  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("id, profile_id, razorpay_order_id, total, status")
    .eq("id", dbOrderId)
    .eq("profile_id", session.id)
    .maybeSingle();

  if (fetchError || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.razorpay_order_id !== razorpayOrderId) {
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 400 },
    );
  }

  try {
    const razorpay = new Razorpay({
      key_id: config.keyId,
      key_secret: config.keySecret,
    });
    const payment = await razorpay.payments.fetch(razorpayPaymentId);
    const expectedPaise = Math.round(Number(order.total) * 100);
    if (
      payment.order_id !== razorpayOrderId ||
      Number(payment.amount) !== expectedPaise ||
      payment.currency !== "INR"
    ) {
      return NextResponse.json(
        { error: "Payment verification failed" },
        { status: 400 },
      );
    }
    if (payment.status !== "captured") {
      return NextResponse.json({ error: "Payment is awaiting confirmation. Check again before attempting another payment." }, { status: 409 });
    }
  } catch (err) {
    console.error("[verify-payment] razorpay fetch", err);
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 400 },
    );
  }

  const result = await finalizePaidOrder(supabase, dbOrderId, {
    razorpayPaymentId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ verified: true, orderId: dbOrderId });
}
