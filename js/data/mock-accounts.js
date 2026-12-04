/**
 * MOCK DATA — demo customers and admin accounts.
 * Names are fictional. Passwords are plain text ONLY because this is a
 * front-end prototype; a real system stores salted hashes on the server.
 */
window.H = window.H || {};
H.mock = H.mock || {};

H.mock.customers = [
  { id: 'C1001', customerNo: '1001', username: 'customer1',  password: '123456', company: 'مؤسسة النخبة لقطع الغيار',     contact: 'عبدالله الحربي',  phone: '0550000101', city: 'جدة',     discountPct: 5, creditLimit: 150000, paymentTermsDays: 60, allowedBranches: ['jeddah', 'riyadh'], showAccount: true,  active: true,  specialPrices: { P1007: 19, P1014: 42 } },
  { id: 'C1002', customerNo: '1002', username: 'customer2',  password: '123456', company: 'شركة الطريق السريع للتجارة',   contact: 'فهد القحطاني',    phone: '0550000102', city: 'الرياض',  discountPct: 3, creditLimit: 200000, paymentTermsDays: 45, allowedBranches: ['riyadh', 'jeddah'], showAccount: true,  active: true,  specialPrices: {} },
  { id: 'C1003', customerNo: '1003', username: 'customer3',  password: '123456', company: 'مؤسسة درب الخليج',            contact: 'سعيد الغامدي',    phone: '0550000103', city: 'جدة',     discountPct: 0, creditLimit: 80000,  paymentTermsDays: 30, allowedBranches: ['jeddah'],           showAccount: true,  active: true,  specialPrices: {} },
  { id: 'C1004', customerNo: '1004', username: 'customer4',  password: '123456', company: 'ورشة المحرك الذهبي',          contact: 'ماجد العتيبي',    phone: '0550000104', city: 'الطائف',  discountPct: 2, creditLimit: 50000,  paymentTermsDays: 30, allowedBranches: ['jeddah', 'riyadh'], showAccount: false, active: true,  specialPrices: {} },
  { id: 'C1005', customerNo: '1005', username: 'customer5',  password: '123456', company: 'شركة الأفق لقطع الغيار',       contact: 'خالد الشهري',     phone: '0550000105', city: 'الرياض',  discountPct: 7, creditLimit: 300000, paymentTermsDays: 90, allowedBranches: ['riyadh', 'jeddah'], showAccount: true,  active: true,  specialPrices: { P1027: 360 } },
  { id: 'C1006', customerNo: '1006', username: 'customer6',  password: '123456', company: 'مؤسسة الصقر للسيارات',         contact: 'تركي الدوسري',    phone: '0550000106', city: 'الدمام',  discountPct: 0, creditLimit: 60000,  paymentTermsDays: 30, allowedBranches: ['riyadh'],           showAccount: true,  active: true,  specialPrices: {} },
  { id: 'C1007', customerNo: '1007', username: 'customer7',  password: '123456', company: 'مركز الإتقان لصيانة السيارات', contact: 'يوسف الزهراني',   phone: '0550000107', city: 'مكة المكرمة', discountPct: 4, creditLimit: 90000, paymentTermsDays: 45, allowedBranches: ['jeddah', 'riyadh'], showAccount: true, active: true, specialPrices: {} },
  { id: 'C1008', customerNo: '1008', username: 'customer8',  password: '123456', company: 'شركة المسار الحديث',           contact: 'نايف المطيري',    phone: '0550000108', city: 'القصيم',  discountPct: 3, creditLimit: 120000, paymentTermsDays: 60, allowedBranches: ['riyadh', 'jeddah'], showAccount: true,  active: true,  specialPrices: {} },
  { id: 'C1009', customerNo: '1009', username: 'customer9',  password: '123456', company: 'مؤسسة البحر الأحمر التجارية',  contact: 'أحمد البلوي',     phone: '0550000109', city: 'ينبع',    discountPct: 0, creditLimit: 40000,  paymentTermsDays: 30, allowedBranches: ['jeddah'],           showAccount: false, active: true,  specialPrices: {} },
  { id: 'C1010', customerNo: '1010', username: 'customer10', password: '123456', company: 'ورشة النجم الساطع',            contact: 'سلطان الشمري',    phone: '0550000110', city: 'حائل',    discountPct: 0, creditLimit: 30000,  paymentTermsDays: 30, allowedBranches: ['riyadh'],           showAccount: true,  active: false, specialPrices: {} },
];

H.mock.admins = [
  { id: 'A1', username: 'admin', password: 'admin123', name: 'مدير النظام', title: 'الإدارة العامة' },
  { id: 'A2', username: 'sales', password: 'sales123', name: 'موظف المبيعات', title: 'قسم المبيعات' },
];
