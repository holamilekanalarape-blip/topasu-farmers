import Stripe from "stripe";

export function stripeSecretKey() {
  return process.env.STRIPE_SECRET_KEY?.trim() ?? "";
}

export function stripePublishableKey() {
  return process.env.STRIPE_PUBLISHABLE_KEY?.trim() ?? "";
}

export function stripeWebhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
}

export function isStripeTestMode() {
  const key = stripeSecretKey();
  return key.startsWith("sk_test_") || key.startsWith("rk_test_");
}

export function isStripeLiveKey() {
  const key = stripeSecretKey();
  const publishable = stripePublishableKey();
  return (
    key.startsWith("sk_live_") ||
    key.startsWith("rk_live_") ||
    publishable.startsWith("pk_live_")
  );
}

export function paymentsReady() {
  const publishable = stripePublishableKey();
  const webhook = stripeWebhookSecret();
  return (
    isStripeTestMode() &&
    publishable.startsWith("pk_test_") &&
    webhook.startsWith("whsec_")
  );
}

export function getStripe() {
  const key = stripeSecretKey();
  if (!isStripeTestMode() || !key) return null;
  return new Stripe(key);
}

export function appOrigin() {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") return "http://localhost:3000";
  return "https://topasufarmer.apps.grok.bot";
}
