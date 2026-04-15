// ─── Vendor Promo, Luxe Points, Gift Card — localStorage helpers ────────────

import type { DiscountType } from "./promos";

// ── Vendor Promo Codes ──────────────────────────────────────────────────────
export interface VendorPromo {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minPrice: number;
  label: string;
  category?: string;
  promoGroup: string;
  period: string;
  isActive: boolean;
  createdAt: string;
  vendorId: string;
  vendorName?: string;
  // ── Approval fields ──
  approvalStatus: "pending" | "approved" | "rejected";
  adminRemark?: string;
  approvedAt?: string;
}

const VENDOR_PROMOS_KEY = "vendor_promos";

export function getVendorPromos(vendorId?: string): VendorPromo[] {
  try {
    const raw = localStorage.getItem(VENDOR_PROMOS_KEY);
    const all: VendorPromo[] = raw ? JSON.parse(raw) : [];
    return vendorId ? all.filter((p) => p.vendorId === vendorId) : all;
  } catch {
    return [];
  }
}

export function saveVendorPromo(promo: VendorPromo): void {
  const all = getVendorPromos();
  const idx = all.findIndex((p) => p.id === promo.id);
  if (idx >= 0) all[idx] = promo;
  else all.push(promo);
  localStorage.setItem(VENDOR_PROMOS_KEY, JSON.stringify(all));
}

export function deleteVendorPromo(id: string): void {
  const all = getVendorPromos().filter((p) => p.id !== id);
  localStorage.setItem(VENDOR_PROMOS_KEY, JSON.stringify(all));
}

export function approveVendorPromo(id: string, approved: boolean, remark?: string): void {
  const all = getVendorPromos();
  const idx = all.findIndex((p) => p.id === id);
  if (idx < 0) return;
  all[idx].approvalStatus = approved ? "approved" : "rejected";
  all[idx].adminRemark = remark || "";
  if (approved) all[idx].approvedAt = new Date().toISOString();
  localStorage.setItem(VENDOR_PROMOS_KEY, JSON.stringify(all));
}

// ── Luxe Points Config ──────────────────────────────────────────────────────
export interface LuxePointsConfig {
  enabled: boolean;
  earnRate: number;        // points earned per Rp 10,000
  redeemRate: number;      // 1 point = X Rupiah
  minRedeem: number;       // minimum points to redeem
  maxRedeemPercent: number; // max % of total payable with points
}

const LUXE_POINTS_CONFIG_KEY = "luxe_points_config";
const LUXE_POINTS_BALANCE_KEY = "luxe_points_balance";

export const DEFAULT_POINTS_CONFIG: LuxePointsConfig = {
  enabled: true,
  earnRate: 10,
  redeemRate: 100,
  minRedeem: 100,
  maxRedeemPercent: 50,
};

export function getLuxePointsConfig(): LuxePointsConfig {
  try {
    const raw = localStorage.getItem(LUXE_POINTS_CONFIG_KEY);
    return raw ? { ...DEFAULT_POINTS_CONFIG, ...JSON.parse(raw) } : DEFAULT_POINTS_CONFIG;
  } catch {
    return DEFAULT_POINTS_CONFIG;
  }
}

export function saveLuxePointsConfig(config: LuxePointsConfig): void {
  localStorage.setItem(LUXE_POINTS_CONFIG_KEY, JSON.stringify(config));
}

export function getUserLuxePoints(userId: string): number {
  try {
    return parseInt(localStorage.getItem(`${LUXE_POINTS_BALANCE_KEY}_${userId}`) || "500", 10);
  } catch {
    return 500; // default starter points for demo
  }
}

export function setUserLuxePoints(userId: string, points: number): void {
  localStorage.setItem(`${LUXE_POINTS_BALANCE_KEY}_${userId}`, String(Math.max(0, points)));
}

// ── Gift Cards ──────────────────────────────────────────────────────────────
export interface GiftCard {
  id: string;
  code: string;
  initialValue: number;       // nominal potongan per-penggunaan (Rp)
  maxUsage: number;           // batas maksimal berapa user bisa pakai kode ini
  usageCount: number;         // sudah dipakai berapa kali
  expiryDate: string;
  isActive: boolean;
  createdAt: string;
  vendorId: string;
  vendorName?: string;
  // ── Approval fields ──
  approvalStatus: "pending" | "approved" | "rejected";
  adminRemark?: string;
  approvedAt?: string;
}

const GIFT_CARDS_KEY = "vendor_gift_cards";

export function getGiftCards(vendorId?: string): GiftCard[] {
  try {
    const raw = localStorage.getItem(GIFT_CARDS_KEY);
    const all: GiftCard[] = raw ? JSON.parse(raw) : [];
    return vendorId ? all.filter((g) => g.vendorId === vendorId) : all;
  } catch {
    return [];
  }
}

export function saveGiftCard(card: GiftCard): void {
  const all = getGiftCards();
  const idx = all.findIndex((g) => g.id === card.id);
  if (idx >= 0) all[idx] = card;
  else all.push(card);
  localStorage.setItem(GIFT_CARDS_KEY, JSON.stringify(all));
}

export function deleteGiftCard(id: string): void {
  const all = getGiftCards().filter((g) => g.id !== id);
  localStorage.setItem(GIFT_CARDS_KEY, JSON.stringify(all));
}

export function approveGiftCard(id: string, approved: boolean, remark?: string): void {
  const all = getGiftCards();
  const idx = all.findIndex((g) => g.id === id);
  if (idx < 0) return;
  all[idx].approvalStatus = approved ? "approved" : "rejected";
  all[idx].adminRemark = remark || "";
  if (approved) all[idx].approvedAt = new Date().toISOString();
  localStorage.setItem(GIFT_CARDS_KEY, JSON.stringify(all));
}

export function findGiftCard(code: string): GiftCard | null {
  const all = getGiftCards();
  return all.find(
    (g) =>
      g.code.toUpperCase() === code.trim().toUpperCase() &&
      g.isActive &&
      g.approvalStatus === "approved" &&
      g.usageCount < g.maxUsage &&
      new Date(g.expiryDate) >= new Date()
  ) ?? null;
}

export function useGiftCardBalance(cardId: string, _amount: number): boolean {
  const all = getGiftCards();
  const card = all.find((g) => g.id === cardId);
  if (!card || card.usageCount >= card.maxUsage) return false;
  card.usageCount += 1;
  if (card.usageCount >= card.maxUsage) card.isActive = false;
  localStorage.setItem(GIFT_CARDS_KEY, JSON.stringify(all));
  return true;
}

// ── Generate random code ────────────────────────────────────────────────────
export function generateCode(prefix: string, length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = prefix;
  for (let i = 0; i < length; i++) result += chars[Math.floor(Math.random() * chars.length)];
  return result;
}