// ── Vendor Wallet System ─────────────────────────────────────────────────────
// Margin config: platform takes PLATFORM_CUT%, vendor receives VENDOR_CUT%

export const PLATFORM_CUT_PERCENT = 20;  // platform margin
export const VENDOR_CUT_PERCENT   = 80;  // vendor earnings

export function calcVendorEarning(totalAmount: number): number {
  return Math.round((totalAmount * VENDOR_CUT_PERCENT) / 100);
}
export function calcPlatformEarning(totalAmount: number): number {
  return Math.round((totalAmount * PLATFORM_CUT_PERCENT) / 100);
}

// ── Interfaces ────────────────────────────────────────────────────────────────
export type WalletTxType = "earning" | "withdrawal";
export type WalletTxStatus = "completed" | "pending" | "failed";
export type WithdrawalStatus = "pending" | "approved" | "rejected";

export interface WalletTransaction {
  id: string;
  vendorId: string;
  type: WalletTxType;
  amount: number;             // always positive
  description: string;
  orderId?: string;
  tourTitle?: string;
  createdAt: string;
  status: WalletTxStatus;
}

export interface WithdrawalRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorEmail?: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  notes?: string;
  status: WithdrawalStatus;
  adminRemark?: string;
  createdAt: string;
  processedAt?: string;
}

// ── localStorage keys ─────────────────────────────────────────────────────────
const walletKey     = (vid: string) => `iluxe_wallet_${vid}`;
const TX_KEY        = (vid: string) => `iluxe_wallet_tx_${vid}`;
const WITHDRAWAL_KEY = "iluxe_withdrawals";

// ── Balance ───────────────────────────────────────────────────────────────────
export function getWalletBalance(vendorId: string): number {
  try {
    return parseFloat(localStorage.getItem(walletKey(vendorId)) || "0") || 0;
  } catch { return 0; }
}

function setWalletBalance(vendorId: string, balance: number) {
  localStorage.setItem(walletKey(vendorId), String(Math.max(0, balance)));
}

// ── Transactions ──────────────────────────────────────────────────────────────
export function getWalletTransactions(vendorId: string): WalletTransaction[] {
  try {
    return JSON.parse(localStorage.getItem(TX_KEY(vendorId)) || "[]");
  } catch { return []; }
}

function saveTransactions(vendorId: string, txs: WalletTransaction[]) {
  localStorage.setItem(TX_KEY(vendorId), JSON.stringify(txs));
}

// ── Add earning (called when admin confirms payment) ──────────────────────────
export function addEarning(params: {
  vendorId: string;
  orderId: string;
  tourTitle: string;
  totalOrderAmount: number;   // full booking amount
}): WalletTransaction {
  const earning = calcVendorEarning(params.totalOrderAmount);
  const tx: WalletTransaction = {
    id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    vendorId: params.vendorId,
    type: "earning",
    amount: earning,
    description: `Pendapatan dari order #${params.orderId.slice(-6).toUpperCase()} · ${params.tourTitle}`,
    orderId: params.orderId,
    tourTitle: params.tourTitle,
    createdAt: new Date().toISOString(),
    status: "completed",
  };

  const txs = getWalletTransactions(params.vendorId);
  // prevent double-credit for same order
  if (txs.find((t) => t.orderId === params.orderId && t.type === "earning")) return tx;
  txs.unshift(tx);
  saveTransactions(params.vendorId, txs);

  const newBalance = getWalletBalance(params.vendorId) + earning;
  setWalletBalance(params.vendorId, newBalance);
  return tx;
}

// ── Withdrawal Requests ───────────────────────────────────────────────────────
export function getAllWithdrawalRequests(): WithdrawalRequest[] {
  try {
    return JSON.parse(localStorage.getItem(WITHDRAWAL_KEY) || "[]");
  } catch { return []; }
}

export function getVendorWithdrawalRequests(vendorId: string): WithdrawalRequest[] {
  return getAllWithdrawalRequests().filter((w) => w.vendorId === vendorId);
}

export function requestWithdrawal(params: {
  vendorId: string;
  vendorName: string;
  vendorEmail?: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  notes?: string;
}): { ok: boolean; error?: string } {
  const balance = getWalletBalance(params.vendorId);
  if (params.amount <= 0) return { ok: false, error: "Jumlah penarikan tidak valid." };
  if (params.amount > balance) return { ok: false, error: "Saldo tidak mencukupi." };

  // Check no pending withdrawal
  const existing = getAllWithdrawalRequests().find(
    (w) => w.vendorId === params.vendorId && w.status === "pending"
  );
  if (existing) return { ok: false, error: "Masih ada permintaan penarikan yang sedang diproses." };

  const req: WithdrawalRequest = {
    id: `wd-${Date.now().toString(36)}`,
    ...params,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  const all = getAllWithdrawalRequests();
  all.unshift(req);
  localStorage.setItem(WITHDRAWAL_KEY, JSON.stringify(all));

  // Hold the balance (deduct immediately, refund on reject)
  setWalletBalance(params.vendorId, balance - params.amount);

  // Record as pending withdrawal tx
  const tx: WalletTransaction = {
    id: `tx-${Date.now().toString(36)}`,
    vendorId: params.vendorId,
    type: "withdrawal",
    amount: params.amount,
    description: `Permintaan penarikan ke ${params.bankName} · ${params.accountNumber}`,
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  const txs = getWalletTransactions(params.vendorId);
  txs.unshift(tx);
  saveTransactions(params.vendorId, txs);

  return { ok: true };
}

export function processWithdrawal(
  requestId: string,
  approve: boolean,
  remark?: string
): boolean {
  const all = getAllWithdrawalRequests();
  const idx = all.findIndex((w) => w.id === requestId);
  if (idx < 0) return false;

  const req = all[idx];
  req.status = approve ? "approved" : "rejected";
  req.adminRemark = remark ?? "";
  req.processedAt = new Date().toISOString();
  all[idx] = req;
  localStorage.setItem(WITHDRAWAL_KEY, JSON.stringify(all));

  if (!approve) {
    // Refund balance
    const bal = getWalletBalance(req.vendorId);
    setWalletBalance(req.vendorId, bal + req.amount);
  }

  // Update pending tx → completed / failed
  const txs = getWalletTransactions(req.vendorId);
  const txIdx = txs.findIndex((t) => t.type === "withdrawal" && t.status === "pending");
  if (txIdx >= 0) {
    txs[txIdx].status = approve ? "completed" : "failed";
    saveTransactions(req.vendorId, txs);
  }

  return true;
}

// ── Helper to get all vendors that have earned (for admin) ────────────────────
export function getAllVendorBalances(): { vendorId: string; balance: number }[] {
  const result: { vendorId: string; balance: number }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("iluxe_wallet_")) {
      const vendorId = key.replace("iluxe_wallet_", "");
      result.push({ vendorId, balance: getWalletBalance(vendorId) });
    }
  }
  return result;
}
