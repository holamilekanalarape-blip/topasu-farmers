import { isStripeLiveKey, isStripeTestMode, paymentsReady } from "@/lib/stripe";

export function PaymentBanner({ compact = false }: { compact?: boolean }) {
  if (isStripeLiveKey()) {
    return (
      <div className="pay-banner" role="status">
        This deployment accepts Stripe test keys only. Live charges are turned off.
      </div>
    );
  }
  if (isStripeTestMode()) {
    return (
      <div className="pay-banner" role="status">
        Test mode — no real charges
        {paymentsReady() ? "" : ". Add the test publishable key and webhook secret before checkout can confirm payment."}
      </div>
    );
  }
  if (compact) return null;
  return (
    <div className="notice" role="note">
      <p style={{ margin: 0 }}>Payments coming soon. Stripe test keys are not configured yet, so no card is charged.</p>
    </div>
  );
}
