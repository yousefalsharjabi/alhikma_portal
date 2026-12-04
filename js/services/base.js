/**
 * Service-layer helpers. Every service method returns a Promise and throws
 * H.ApiError with an Arabic, user-facing message — exactly what a fetch()-based
 * client would do. Swapping the mock store for a REST API keeps this contract.
 */
window.H = window.H || {};

H.ApiError = class ApiError extends Error {
  constructor(message, code = 'error', details) { super(message); this.code = code; this.details = details; }
};

H.svc = {
  /** Simulated network latency so loading states are visible and realistic. */
  latency: { min: 180, max: 420 },

  run(fn, opts = {}) {
    const min = opts.min != null ? opts.min : this.latency.min;
    const ms = opts.instant ? 0 : min + Math.random() * (this.latency.max - this.latency.min);
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try { resolve(fn()); } catch (e) { reject(e instanceof H.ApiError ? e : (console.error(e), new H.ApiError('حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.'))); }
      }, ms);
    });
  },

  fail(message, code, details) { throw new H.ApiError(message, code, details); },

  /** Current signed-in customer, re-read from the store (never trusted from the UI). */
  requireCustomer() {
    const s = H.store.session.get();
    if (!s || s.role !== 'customer') this.fail('انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.', 'auth');
    const c = H.store.get().customers.find((x) => x.id === s.id);
    if (!c) this.fail('الحساب غير موجود.', 'auth');
    if (!c.active) this.fail('تم إيقاف هذا الحساب. يرجى التواصل مع الإدارة.', 'auth');
    return c;
  },

  requireAdmin() {
    const s = H.store.session.get();
    if (!s || s.role !== 'admin') this.fail('غير مصرح لك بالوصول إلى لوحة التحكم.', 'auth');
    const a = H.store.get().admins.find((x) => x.id === s.id);
    if (!a) this.fail('الحساب غير موجود.', 'auth');
    return a;
  },

  /** Arabic-aware text normalisation for search. */
  norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ْـ]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[-_\s./]+/g, '');
  },

  int(v) { const n = Number(v); return Number.isFinite(n) ? Math.floor(n) : NaN; },
  clone(o) { return JSON.parse(JSON.stringify(o)); },
  now() { return new Date().toISOString(); },
};
