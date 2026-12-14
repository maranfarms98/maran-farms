"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { formatPrice } from "@/lib/format";
import { orderRules, quantityError } from "@/lib/catalog-order";
import { Spinner } from "@/components/ui/spinner";
import { FarmPageIntro } from "@/components/ui/farm-page-intro";
import { TamilCaption } from "@/components/ui/tamil-caption";
import { PageLoader } from "@/components/ui/page-loader";
import { FarmPageShell } from "@/components/ui/farm-page-shell";
import { ErrorNote } from "@/components/ui/error-note";
import { OrderLineItems } from "@/components/ui/order-line-items";

let razorpayScript;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  razorpayScript ??= new Promise((resolve) => {
    const script = document.createElement("script");
    script.id = "razorpay-sdk";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScript = undefined;
      script.remove();
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScript;
}

export default function CheckoutPage() {
  const { user, hydrated: authHydrated, refresh } = useAuth();
  const { lines, removePurchasedItems, setOrderDrawerOpen, hydrated: cartHydrated } = useCart();
  const checkoutReason = !lines.length ? "Add a product before checking out." :
    (lines.some(({ product, quantity }) => quantityError(quantity, orderRules(product)))
      ? "Review the quantities and availability in your cart before checking out." : "");
  const subtotalPaise = checkoutReason ? 0 : lines.reduce(
    (sum, { product, quantity }) => sum + orderRules(product).paise * quantity, 0,
  );
  const total = subtotalPaise / 100;
  const { toast } = useToast();
  const router = useRouter();

  const [address, setAddress] = useState("");
  const [emailOverride, setEmailOverride] = useState(null);
  const email = emailOverride ?? user?.email ?? "";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const busy = useRef(false);
  const pendingOrder = useRef(null);
  const redirecting = useRef(false);

  useEffect(() => {
    if (!authHydrated || !cartHydrated || checkoutReason || redirecting.current) return;
    if (!user) {
      router.replace("/login?redirect=/checkout");
      return;
    }
    // OTP setSession may omit email; refresh pulls it from profiles.
    if (!("email" in user)) refresh();
  }, [authHydrated, cartHydrated, checkoutReason, user, router, refresh]);

  const verifyPayment = useCallback(async (confirmation) => {
    try {
      const { purchased, ...payment } = confirmation;
      const response = await fetch("/api/razorpay/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payment),
      });
      const data = await response.json();
      if (!response.ok || !data.verified) {
        setError(data.error || "Couldn’t confirm payment. Check payment status before paying again.");
        return;
      }
      redirecting.current = true;
      removePurchasedItems(purchased);
      toast("Payment confirmed.");
      router.replace("/account/orders");
    } catch {
      setError("Couldn’t confirm payment. Check payment status before paying again.");
    } finally {
      busy.current = false;
      if (!redirecting.current) setLoading(false);
    }
  }, [removePurchasedItems, router, toast]);

  const handlePay = useCallback(async () => {
    if (busy.current || (!receipt && (checkoutReason || !Number.isSafeInteger(subtotalPaise)))) return;
    setError("");
    if (receipt) {
      busy.current = true;
      setLoading(true);
      await verifyPayment(receipt);
      return;
    }
    if (!address.trim()) return setError("Please enter your delivery address");

    busy.current = true;
    setLoading(true);
    let opened = false;
    try {
      if (!(await loadRazorpayScript())) {
        setError("Failed to load the payment gateway. Check your connection.");
        return;
      }

      const payload = JSON.stringify({
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        expectedSubtotalPaise: subtotalPaise,
        address: address.trim(),
        email: email.trim() || undefined,
      });
      let orderData = pendingOrder.current?.payload === payload ? pendingOrder.current.data : null;
      if (!orderData) {
        const res = await fetch("/api/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        });
        orderData = await res.json();
        if (!res.ok) {
          setError(orderData.error || "Failed to initiate payment");
          return;
        }
        pendingOrder.current = { payload, data: orderData };
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Maran Farms",
        description: "Farm fresh order",
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: user?.name,
          contact: `+91${user?.phone}`,
          ...(email.trim() ? { email: email.trim() } : {}),
        },
        theme: { color: "#15321f" },
        handler: (response) => {
          const confirmation = {
            dbOrderId: orderData.dbOrderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            purchased: lines,
          };
          receivedPayment = true;
          setReceipt(confirmation);
          setError("");
          void verifyPayment(confirmation);
        },
        modal: {
          ondismiss: () => {
            if (receivedPayment) return;
            setError("Payment window closed. Your cart is saved.");
            busy.current = false;
            setLoading(false);
          },
        },
      };

      let receivedPayment = false;
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", () => {
        setError("Payment failed. You can retry in Razorpay or close it to return to checkout.");
      });
      rzp.open();
      opened = true;
    } catch {
      setError("Payment failed. Please try again.");
    } finally {
      if (!opened) {
        busy.current = false;
        setLoading(false);
      }
    }
  }, [address, email, lines, user, checkoutReason, subtotalPaise, receipt, verifyPayment]);

  if (!authHydrated || !cartHydrated || (!user && !checkoutReason)) {
    return <PageLoader label="Loading checkout…" />;
  }

  if (checkoutReason && !receipt) {
    return (
      <FarmPageShell variant="checkout">
        <FarmPageIntro title="Checkout" />
        <p className="mt-3 text-farm-sage">{checkoutReason}</p>
        <button type="button" onClick={() => setOrderDrawerOpen(true)} className="focus-ring mt-5 min-h-11 rounded-full bg-farm-green px-6 font-semibold text-white">
          Open cart
        </button>
      </FarmPageShell>
    );
  }

  return (
    <FarmPageShell variant="checkout">
      <div className="relative mx-auto max-w-2xl">
        <Link
          href="/"
          className="focus-ring mb-6 inline-flex items-center gap-2 text-sm font-medium text-farm-green hover:text-farm-accent"
        >
          <ArrowLeft className="size-4" />
          Back to shopping
        </Link>

        <div className="rounded-[1.5rem] border border-farm-green-dark/8 bg-farm-cream/95 p-5 shadow-soft backdrop-blur-sm md:rounded-[2rem] md:p-8">
          <FarmPageIntro
            eyebrow="Order"
            title="Checkout"
            tamil="ஆர்டர் உறுதிப்படுத்தல்"
          >
            <p className="mt-3 text-sm text-farm-sage">
              {user?.name} · +91 {user?.phone}
            </p>
          </FarmPageIntro>

          <div className="mt-6 rounded-2xl border border-farm-green-dark/8 bg-farm-warm p-4">
            <p className="mb-1 text-sm font-semibold text-farm-green-dark">
              Order Summary
            </p>
            <TamilCaption className="mb-3">ஆர்டர் விவரம்</TamilCaption>
            <OrderLineItems
              items={lines.map((l) => ({
                key: l.product.id,
                name: l.product.name,
                quantity: l.quantity,
                lineTotal: orderRules(l.product).paise * l.quantity / 100,
              }))}
            />
            <div className="mt-3 flex justify-between border-t border-farm-green-dark/8 pt-3 font-semibold text-farm-green-dark">
              <span>Items subtotal</span>
              <span className="font-heading text-xl">{formatPrice(total)}</span>
            </div>
            <p className="mt-2 text-sm text-farm-sage">Delivery confirmed separately</p>
          </div>

          <div className="mt-6 flex flex-col gap-1.5">
            <label
              className="text-sm font-medium text-farm-green-dark"
              htmlFor="checkout-address"
            >
              Delivery address
            </label>
            <TamilCaption className="mb-1">
              கதவு எண், தெரு, கிராமம், மாவட்டம், அஞ்சல் குறியீடு
            </TamilCaption>
            <textarea
              id="checkout-address"
              rows={3}
              placeholder="Door no, street, village, district, PIN code"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="rounded-2xl border border-farm-green-dark/15 bg-white p-4 text-sm text-farm-green-dark placeholder:text-farm-sage/60 focus:border-farm-green focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <label
              className="text-sm font-medium text-farm-green-dark"
              htmlFor="checkout-email"
            >
              Email <span className="font-normal text-farm-sage">(optional)</span>
            </label>
            <TamilCaption className="mb-1">ஆர்டர் உறுதிப்படுத்தல் மின்னஞ்சல்</TamilCaption>
            <input
              id="checkout-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmailOverride(e.target.value)}
              className="h-12 rounded-2xl border border-farm-green-dark/15 bg-white px-4 text-sm text-farm-green-dark placeholder:text-farm-sage/60 focus:border-farm-green focus:outline-none"
            />
            <p className="text-xs text-farm-sage">
              We&apos;ll send your order receipt here if you provide one.
            </p>
          </div>

          <ErrorNote className="mt-4">{error}</ErrorNote>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={loading || !Number.isSafeInteger(subtotalPaise)}
              onClick={handlePay}
              className="focus-ring flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-farm-green text-button font-semibold text-farm-green-light transition hover:bg-farm-green-dark disabled:opacity-60"
            >
              {loading && <Spinner className="size-4" />}
              {loading ? "Processing…" : receipt ? "Check payment status" : `Pay items subtotal · ${formatPrice(total)}`}
            </button>
            {!receipt && (
              <button type="button" onClick={() => setOrderDrawerOpen(true)} className="focus-ring min-h-11 px-4 text-sm font-semibold text-farm-green underline">
                Review cart
              </button>
            )}
          </div>
        </div>
      </div>
    </FarmPageShell>
  );
}
