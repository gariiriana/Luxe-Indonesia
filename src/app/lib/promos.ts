// ─── Centralized Promo Code Registry ─────────────────────────────────────────
// Single source of truth — digunakan di TourDetailPage & CheckoutPage

export type DiscountType = "percent" | "flat";

export interface PromoCode {
  code: string;
  discountType: DiscountType;
  discountValue: number;   // persen (0-100) atau nominal Rupiah
  minPrice: number;        // minimum harga sebelum diskon (Rupiah)
  label: string;           // deskripsi singkat
  category?: string;       // kategori tour yang berlaku (undefined = semua)
  promoGroup: string;      // nama promo induk
  period: string;          // periode berlaku
}

export const PROMO_CODES: PromoCode[] = [
  // ── New User ───────────────────────────────────────────────────────────────
  {
    code: "LUXENEW20",
    discountType: "percent",
    discountValue: 20,
    minPrice: 500_000,
    label: "Diskon 20% Semua Tour – Pengguna Baru",
    promoGroup: "Pengguna Baru",
    period: "01 Jan – 31 Des 2026",
  },
  {
    code: "LUXENEW10",
    discountType: "percent",
    discountValue: 10,
    minPrice: 250_000,
    label: "Diskon 10% Open Trip – Pengguna Baru",
    category: "Open Trip",
    promoGroup: "Pengguna Baru",
    period: "01 Jan – 31 Des 2026",
  },
  {
    code: "LUXEFIRST",
    discountType: "flat",
    discountValue: 150_000,
    minPrice: 600_000,
    label: "Hemat Rp 150.000 Private Tour – Booking Pertama",
    category: "Private Tour",
    promoGroup: "Pengguna Baru",
    period: "01 Jan – 31 Des 2026",
  },
  {
    code: "LUXEB1G1",
    discountType: "percent",
    discountValue: 15,
    minPrice: 0,
    label: "Buy 1 Get 1 Open Trip – Diskon 15%",
    category: "Open Trip",
    promoGroup: "Pengguna Baru",
    period: "01 Feb – 28 Feb 2026",
  },
  {
    code: "LUXEPRIVATE",
    discountType: "percent",
    discountValue: 15,
    minPrice: 0,
    label: "Diskon 15% Private Tour",
    category: "Private Tour",
    promoGroup: "Pengguna Baru",
    period: "01 Apr – 30 Apr 2026",
  },
  {
    code: "LUXEHOTEL",
    discountType: "percent",
    discountValue: 10,
    minPrice: 0,
    label: "Free Upgrade Hotel – Diskon 10%",
    promoGroup: "Pengguna Baru",
    period: "01 Mei – 31 Mei 2026",
  },

  // ── Weekend Getaway ────────────────────────────────────────────────────────
  {
    code: "LUXEWEEKEND15",
    discountType: "percent",
    discountValue: 15,
    minPrice: 400_000,
    label: "Diskon 15% Semua Aktivitas Weekend",
    promoGroup: "Weekend Getaway",
    period: "Setiap Sabtu–Minggu 2026",
  },
  {
    code: "LUXEHIKE10",
    discountType: "percent",
    discountValue: 10,
    minPrice: 300_000,
    label: "Diskon 10% Hiking & Camping",
    category: "Hiking / Camping",
    promoGroup: "Weekend Getaway",
    period: "Setiap Sabtu–Minggu 2026",
  },
  {
    code: "LUXERAFT10",
    discountType: "percent",
    discountValue: 10,
    minPrice: 0,
    label: "Diskon 10% Rafting & Adventure",
    promoGroup: "Weekend Getaway",
    period: "Setiap Minggu 2026",
  },
  {
    code: "LUXEBIRD20",
    discountType: "percent",
    discountValue: 20,
    minPrice: 0,
    label: "Early Bird H-7: Diskon 20%",
    promoGroup: "Weekend Getaway",
    period: "Setiap Sabtu–Minggu 2026",
  },
  {
    code: "LUXEINS",
    discountType: "flat",
    discountValue: 75_000,
    minPrice: 0,
    label: "Gratis Asuransi Perjalanan – Weekend",
    promoGroup: "Weekend Getaway",
    period: "Setiap Sabtu–Minggu 2026",
  },
  {
    code: "LUXEWEEKFREE",
    discountType: "flat",
    discountValue: 75_000,
    minPrice: 500_000,
    label: "Free Asuransi Weekend Trip",
    promoGroup: "Weekend Getaway",
    period: "Setiap Sabtu–Minggu 2026",
  },

  // ── Group Deals ────────────────────────────────────────────────────────────
  {
    code: "LUXEGROUP20",
    discountType: "percent",
    discountValue: 20,
    minPrice: 0,
    label: "Diskon 20% Grup 5–9 Orang",
    promoGroup: "Group Deals",
    period: "Sepanjang Tahun 2026",
  },
  {
    code: "LUXEGROUP25",
    discountType: "percent",
    discountValue: 25,
    minPrice: 0,
    label: "Diskon 25% + Free 1 Pax – Grup 10–19 Orang",
    promoGroup: "Group Deals",
    period: "Sepanjang Tahun 2026",
  },
  {
    code: "LUXEGROUP30",
    discountType: "percent",
    discountValue: 30,
    minPrice: 0,
    label: "Diskon 30% + Free Guide Privat – Grup 20+ Orang",
    promoGroup: "Group Deals",
    period: "Sepanjang Tahun 2026",
  },
  {
    code: "LUXETRANSFER",
    discountType: "flat",
    discountValue: 100_000,
    minPrice: 0,
    label: "Gratis Airport Transfer – Semua Grup",
    promoGroup: "Group Deals",
    period: "Sepanjang Tahun 2026",
  },
];

/** Cari promo berdasarkan kode (case-insensitive) — checks both static & vendor promos */
export function findPromo(code: string): PromoCode | null {
  const trimmed = code.trim().toUpperCase();
  const staticPromo = PROMO_CODES.find((p) => p.code === trimmed);
  if (staticPromo) return staticPromo;

  // Also check vendor-created promos from localStorage — only approved ones
  try {
    const raw = localStorage.getItem("vendor_promos");
    if (raw) {
      const vendorPromos = JSON.parse(raw) as Array<any>;
      const vp = vendorPromos.find(
        (p) =>
          p.code === trimmed &&
          p.isActive !== false &&
          p.approvalStatus === "approved"
      );
      if (vp) return {
        code: vp.code,
        discountType: vp.discountType,
        discountValue: vp.discountValue,
        minPrice: vp.minPrice,
        label: vp.label,
        category: vp.category,
        promoGroup: vp.promoGroup,
        period: vp.period,
      };
    }
  } catch {}
  return null;
}

/** Hitung nilai diskon dalam Rupiah */
export function calcDiscount(promo: PromoCode, subtotal: number): number {
  if (promo.discountType === "percent") {
    return Math.round(subtotal * promo.discountValue / 100);
  }
  // flat
  return Math.min(promo.discountValue, subtotal);
}

/** Validasi apakah promo bisa dipakai untuk subtotal & kategori ini */
export interface ValidateResult {
  valid: boolean;
  error?: string;
}

export function validatePromo(
  promo: PromoCode,
  subtotal: number,
  tourCategory?: string
): ValidateResult {
  if (subtotal < promo.minPrice) {
    return {
      valid: false,
      error: `Minimum pembelian Rp ${promo.minPrice.toLocaleString("id-ID")} untuk kode ini.`,
    };
  }
  if (promo.category && tourCategory && promo.category !== tourCategory) {
    return {
      valid: false,
      error: `Kode ini hanya berlaku untuk kategori "${promo.category}".`,
    };
  }
  return { valid: true };
}