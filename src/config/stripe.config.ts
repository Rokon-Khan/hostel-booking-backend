import Stripe from "stripe";
import config from "./index";

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!config.stripe.secret_key) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  if (!stripeInstance) {
    stripeInstance = new Stripe(config.stripe.secret_key);
  }
  return stripeInstance;
}

export function isStripeConfigured(): boolean {
  return Boolean(config.stripe.secret_key);
}
