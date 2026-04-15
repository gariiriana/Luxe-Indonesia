import { TourPackage } from "../pages/HomePage";

export interface PriceOverride {
  id: string;
  tourId: string;
  tourTitle: string;
  vendorId: string;
  vendorName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  newPrice: number;
  approvalStatus: "pending" | "approved" | "rejected";
  adminRemark?: string;
  vendorNote?: string;
  createdAt: string;
  updatedAt?: string;
  approvedAt?: string;
}

const PRICE_OVERRIDES_KEY = "tour_price_overrides";

export function getAllPriceOverrides(): PriceOverride[] {
  try {
    const raw = localStorage.getItem(PRICE_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getTourPriceOverrides(tourId: string): PriceOverride[] {
  return getAllPriceOverrides().filter((p) => p.tourId === tourId);
}

export function getVendorPriceOverrides(vendorId: string): PriceOverride[] {
  return getAllPriceOverrides().filter((p) => p.vendorId === vendorId);
}

export function savePriceOverride(override: PriceOverride): void {
  const all = getAllPriceOverrides();
  const idx = all.findIndex((o) => o.id === override.id);
  if (idx >= 0) all[idx] = override;
  else all.push(override);
  localStorage.setItem(PRICE_OVERRIDES_KEY, JSON.stringify(all));
}

export function deletePriceOverride(id: string): void {
  const all = getAllPriceOverrides().filter((o) => o.id !== id);
  localStorage.setItem(PRICE_OVERRIDES_KEY, JSON.stringify(all));
}

export function approvePriceOverride(id: string, approved: boolean, remark?: string): void {
  const all = getAllPriceOverrides();
  const idx = all.findIndex((o) => o.id === id);
  if (idx < 0) return;
  all[idx].approvalStatus = approved ? "approved" : "rejected";
  all[idx].adminRemark = remark || "";
  if (approved) all[idx].approvedAt = new Date().toISOString();
  localStorage.setItem(PRICE_OVERRIDES_KEY, JSON.stringify(all));
}

/**
 * Mendapatkan harga aktif untuk tour pada tanggal tertentu.
 */
export function calcActivePrice(basePrice: number, dateStr: string | undefined, overrides?: PriceOverride[]): number {
  if (!dateStr) return basePrice;

  const activeOverrides = (overrides || []).filter(
    (o) => o.approvalStatus === "approved"
  );

  if (activeOverrides.length === 0) return basePrice;

  const targetDate = new Date(dateStr);
  targetDate.setHours(0, 0, 0, 0);

  const activeOverride = activeOverrides.find((o) => {
    const start = new Date(o.startDate);
    const end = new Date(o.endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    return targetDate >= start && targetDate <= end;
  });

  return activeOverride ? activeOverride.newPrice : basePrice;
}

/**
 * Mengecek apakah ada harga spesial aktif pada tanggal tertentu.
 */
export function getActiveOverride(tourId: string, dateStr: string): PriceOverride | null {
  const overrides = getAllPriceOverrides().filter(
    (o) => o.tourId === tourId && o.approvalStatus === "approved"
  );

  const targetDate = new Date(dateStr);
  targetDate.setHours(0, 0, 0, 0);

  return overrides.find((o) => {
    const start = new Date(o.startDate);
    const end = new Date(o.endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    return targetDate >= start && targetDate <= end;
  }) || null;
}

/**
 * Seeding sistem dengan harga spesial untuk paket internal Indoluxe.
 */
export function seedSystemPriceOverrides() {
  let tours: TourPackage[] = [];
  try {
    tours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
  } catch { return; }

  const internalTours = tours.filter(t => t.vendorId === "admin" || t.packageType === "internal");
  if (internalTours.length === 0) return;

  const today = new Date();
  const date20 = "2026-04-20";
  const date30 = "2026-04-30";
  
  const promos = [
    { note: "✨ Special Anniversary Indoluxe!", end: date30, discount: 0.8 }, // 20% off
    { note: "🌙 Promo Berkah Ramadan ✨", end: date20, discount: 0.85 }, // 15% off
    { note: "🔥 Flash Sale Liburan Seru!", end: date20, discount: 0.75 }, // 25% off
    { note: "🌴 Eksklusif Indoluxe Paradise", end: date30, discount: 0.9 }, // 10% off
    { note: "✦ Promo Opening Spesial!", end: date30, discount: 0.88 }, // 12% off
  ];

  const currentOverrides = getAllPriceOverrides();
  let added = 0;

  internalTours.forEach((tour, i) => {
    // Cek jika sudah ada override untuk tour ini
    const exists = currentOverrides.some(o => o.tourId === tour.id);
    if (exists) return;

    const promo = promos[i % promos.length];
    const newOverride: PriceOverride = {
      id: `sys-promo-${tour.id}-${Date.now()}`,
      tourId: tour.id,
      tourTitle: tour.title,
      vendorId: tour.vendorId || "admin",
      vendorName: tour.vendorName || "Indonesia Luxe",
      startDate: today.toISOString().split("T")[0],
      endDate: promo.end,
      newPrice: Math.floor(tour.price * promo.discount / 1000) * 1000, // round to nearest 1000
      approvalStatus: "approved",
      vendorNote: promo.note,
      adminRemark: "Auto-seeded professional promo",
      createdAt: new Date().toISOString(),
      approvedAt: new Date().toISOString()
    };
    
    currentOverrides.push(newOverride);
    added++;
  });

  if (added > 0) {
    localStorage.setItem(PRICE_OVERRIDES_KEY, JSON.stringify(currentOverrides));
    console.log(`[Price Seeding] Added ${added} special price overrides for internal packages.`);
  }
}
