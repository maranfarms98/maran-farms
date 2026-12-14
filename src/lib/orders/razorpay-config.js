import "server-only";

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return null;
  const test = keyId?.startsWith("rzp_test_");
  const production = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
  if (!test && !(production && keyId?.startsWith("rzp_live_"))) return null;
  return { keyId, keySecret, test };
}
