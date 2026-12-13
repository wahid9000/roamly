import { api } from "@/lib/api";

export type BillingAction = "monthly" | "yearly" | "verified-badge";
type CheckoutResponse = { checkout_url: string };

export function createCheckout(billingAction: BillingAction) {
  const verifiedBadge = billingAction === "verified-badge";
  return api<CheckoutResponse>(
    verifiedBadge ? "/billing/verified-badge" : "/billing/checkout",
    {
      method: "POST",
      body: JSON.stringify(verifiedBadge ? {} : { interval: billingAction }),
    },
  );
}
