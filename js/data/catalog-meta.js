/**
 * Static reference data (lookups) used across the prototype.
 * In a production system these would come from the backend/ERP.
 */
window.H = window.H || {};

H.meta = {
  VAT_RATE: 0.15,
  CURRENCY: 'ر.س',

  branches: [
    { id: 'jeddah', name: 'فرع جدة', short: 'جدة', address: 'جدة — حي الصناعية، شارع الملك فهد', phone: '012 000 0000', hours: 'السبت – الخميس، 8 ص – 10 م' },
    { id: 'riyadh', name: 'فرع الرياض', short: 'الرياض', address: 'الرياض — حي السلي، طريق الخرج', phone: '011 000 0000', hours: 'السبت – الخميس، 8 ص – 10 م' },
  ],

  categories: [
    { id: 'brakes', name: 'الفرامل', icon: 'disc' },
    { id: 'filters', name: 'الفلاتر', icon: 'filter' },
    { id: 'engine', name: 'المحرك والإشعال', icon: 'engine' },
    { id: 'suspension', name: 'نظام التعليق', icon: 'spring' },
    { id: 'electrical', name: 'الكهرباء والبطاريات', icon: 'bolt' },
    { id: 'cooling', name: 'نظام التبريد', icon: 'thermo' },
    { id: 'lighting', name: 'الإضاءة', icon: 'bulb' },
    { id: 'transmission', name: 'ناقل الحركة', icon: 'gear' },
    { id: 'oils', name: 'الزيوت والسوائل', icon: 'drop' },
  ],

  makes: ['تويوتا', 'هيونداي', 'نيسان', 'كيا', 'لكزس', 'هوندا', 'شيفروليه', 'فورد'],

  /**
   * Order status workflow. `next` lists the statuses an admin may move to.
   * `open` statuses hold a stock reservation.
   */
  statuses: {
    received:  { label: 'تم استلام الطلب', tone: 'info',    icon: 'inbox',   open: true,  next: ['reviewing', 'approved', 'rejected', 'cancelled'] },
    reviewing: { label: 'قيد المراجعة',    tone: 'warn',    icon: 'search',  open: true,  next: ['approved', 'rejected', 'cancelled'] },
    approved:  { label: 'تمت الموافقة',    tone: 'primary', icon: 'check',   open: true,  next: ['preparing', 'rejected', 'cancelled'] },
    preparing: { label: 'قيد التجهيز',     tone: 'violet',  icon: 'box',     open: true,  next: ['ready', 'cancelled'] },
    ready:     { label: 'جاهز للاستلام',   tone: 'teal',    icon: 'store',   open: true,  next: ['delivered', 'cancelled'] },
    delivered: { label: 'تم التسليم',      tone: 'success', icon: 'done',    open: false, next: [] },
    rejected:  { label: 'مرفوض',           tone: 'danger',  icon: 'x',       open: false, next: [] },
    cancelled: { label: 'ملغي',            tone: 'muted',   icon: 'ban',     open: false, next: [] },
  },

  /** Progress steps shown on the customer tracking timeline. */
  flow: ['received', 'reviewing', 'approved', 'preparing', 'ready', 'delivered'],

  /** Statuses the customer may cancel from. */
  customerCancellable: ['received', 'reviewing'],
};
