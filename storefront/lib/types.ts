export type Product = {
  id: string;
  title: string;
  handle: string;
  thumbnail: string | null;
  description: string;
  metadata?: { category?: string };
  variants: { id: string; title: string; calculated_price?: { calculated_amount: number }; inventory_quantity?: number }[];
};

export type Cart = {
  id: string;
  completed_at: string | null;
  subtotal: number;
  shipping_total: number;
  total: number;
  payment_collection?: { id: string; payment_sessions?: PaymentSession[] };
  items: { id: string; title: string; product_title: string; variant_title: string; quantity: number; unit_price: number; thumbnail: string | null }[];
};

export type PaymentSession = {
  id: string;
  provider_id: string;
  data: { checkoutUrl?: string };
};

export type Tracking = {
  payment: string;
  shipping: string;
  orderNumber?: number;
  labels?: { number: string; url?: string }[];
  reviewable?: { id: string; title: string; submitted: boolean }[];
};

export type Review = { id: string; rating: number; comment: string | null; created_at: string };

export const cop = (amount: number) => new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", maximumFractionDigits: 0,
}).format(amount);
