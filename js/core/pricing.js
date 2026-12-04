/**
 * Pricing rules — single source of truth for how a customer's price is derived.
 * In production this logic lives on the server; the UI only displays results.
 */
window.H = window.H || {};

H.pricing = {
  round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; },

  /** Special per-customer price wins, otherwise list price minus the customer's general discount. */
  unitPrice(product, customer) {
    if (!product) return 0;
    if (customer && customer.specialPrices && customer.specialPrices[product.id] != null) {
      return this.round2(customer.specialPrices[product.id]);
    }
    const pct = (customer && customer.discountPct) || 0;
    return this.round2(product.price * (1 - pct / 100));
  },

  /** Which rule produced the price — shown as a hint to the customer/admin. */
  priceRule(product, customer) {
    if (customer && customer.specialPrices && customer.specialPrices[product.id] != null) return 'special';
    if (customer && customer.discountPct) return 'discount';
    return 'list';
  },

  totals(lines) {
    const subtotal = this.round2(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0));
    const vat = this.round2(subtotal * H.meta.VAT_RATE);
    return {
      subtotal, vat, total: this.round2(subtotal + vat),
      itemsCount: lines.length,
      totalQty: lines.reduce((s, l) => s + l.qty, 0),
    };
  },
};
