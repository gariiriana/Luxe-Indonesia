import { useState, useEffect } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";
import {
  Wallet, ArrowDownCircle, ArrowUpCircle, Clock, CheckCircle2,
  XCircle, TrendingUp, Banknote, AlertCircle, Copy, Check,
  ChevronDown, ChevronUp, RefreshCw,
} from "lucide-react";
import {
  getWalletBalance, getWalletTransactions, getVendorWithdrawalRequests,
  requestWithdrawal, calcPlatformEarning, calcVendorEarning,
  VENDOR_CUT_PERCENT, PLATFORM_CUT_PERCENT,
  type WalletTransaction, type WithdrawalRequest,
} from "../../lib/vendorWallet";

const INDONESIAN_BANKS = [
  "Bank Mandiri", "BCA (Bank Central Asia)", "BNI (Bank Negara Indonesia)",
  "BRI (Bank Rakyat Indonesia)", "BTN (Bank Tabungan Negara)",
  "CIMB Niaga", "Bank Danamon", "Permata Bank", "Bank Syariah Indonesia (BSI)",
  "Bank BPD DIY", "OVO", "GoPay", "DANA", "ShopeePay",
];

function fmtRp(n: number) {
  return n.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending:   "bg-amber-50 text-amber-700 border-amber-200",
    failed:    "bg-red-50 text-red-600 border-red-200",
    approved:  "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected:  "bg-red-50 text-red-600 border-red-200",
  };
  const labels: Record<string, string> = {
    completed: "Selesai", pending: "Proses", failed: "Gagal",
    approved: "Disetujui", rejected: "Ditolak",
  };
  return (
    <span className={`inline-flex items-center text-[10px] px-2 py-0.5 rounded-full border ${map[status] ?? "bg-gray-100 text-gray-500 border-gray-200"}`}>
      {labels[status] ?? status}
    </span>
  );
}

interface WdForm {
  bankName: string; accountNumber: string; accountName: string;
  amount: string; notes: string;
}
const DEFAULT_FORM: WdForm = {
  bankName: "", accountNumber: "", accountName: "", amount: "", notes: "",
};

export function WalletManager() {
  const { lang } = useLanguage();
  const { userProfile } = useAuth();
  const vendorId = userProfile?.uid || "";
  const vendorName = userProfile?.vendorName || userProfile?.displayName || "Vendor";

  const [balance, setBalance]           = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [withdrawals, setWithdrawals]   = useState<WithdrawalRequest[]>([]);
  const [showWdForm, setShowWdForm]     = useState(false);
  const [form, setForm]                 = useState<WdForm>({ ...DEFAULT_FORM });
  const [submitting, setSubmitting]     = useState(false);
  const [copiedId, setCopiedId]         = useState("");
  const [expandedWd, setExpandedWd]     = useState<string | null>(null);
  const [txFilter, setTxFilter]         = useState<"all" | "earning" | "withdrawal">("all");

  const reload = () => {
    setBalance(getWalletBalance(vendorId));
    setTransactions(getWalletTransactions(vendorId));
    setWithdrawals(getVendorWithdrawalRequests(vendorId));
  };

  useEffect(() => { if (vendorId) reload(); }, [vendorId]);

  const totalEarned     = transactions.filter(t => t.type === "earning" && t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const totalWithdrawn  = withdrawals.filter(w => w.status === "approved").reduce((s, w) => s + w.amount, 0);
  const pendingWithdraw = withdrawals.find(w => w.status === "pending");
  const filteredTx      = txFilter === "all" ? transactions : transactions.filter(t => t.type === txFilter);

  const handleSubmitWithdrawal = async () => {
    const amount = parseInt(form.amount.replace(/\D/g, "")) || 0;
    if (!form.bankName)         { toast.error("Pilih bank tujuan"); return; }
    if (!form.accountNumber)    { toast.error("Nomor rekening wajib diisi"); return; }
    if (!form.accountName)      { toast.error("Nama pemilik rekening wajib diisi"); return; }
    if (amount < 50_000)        { toast.error("Minimal penarikan Rp 50.000"); return; }

    setSubmitting(true);
    const result = requestWithdrawal({
      vendorId, vendorName,
      vendorEmail: userProfile?.email,
      amount,
      bankName: form.bankName,
      accountNumber: form.accountNumber,
      accountName: form.accountName,
      notes: form.notes,
    });

    if (result.ok) {
      toast.success("Permintaan penarikan berhasil diajukan! Menunggu persetujuan admin.");
      setForm({ ...DEFAULT_FORM });
      setShowWdForm(false);
      reload();
    } else {
      toast.error(result.error || "Gagal mengajukan penarikan");
    }
    setSubmitting(false);
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  return (
    <div className="space-y-5">

      {/* ── Margin Info Banner ── */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
        <TrendingUp className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700">
          {lang === "id"
            ? `Setiap booking yang dikonfirmasi, Anda menerima ${VENDOR_CUT_PERCENT}% dari total transaksi. Platform Indonesia Luxe mengambil ${PLATFORM_CUT_PERCENT}% sebagai biaya layanan.`
            : `For every confirmed booking, you receive ${VENDOR_CUT_PERCENT}% of the total. Indonesia Luxe platform takes ${PLATFORM_CUT_PERCENT}% as service fee.`}
        </p>
      </div>

      {/* ── Balance cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-[#b8860b] to-amber-600 rounded-2xl p-5 text-white col-span-1 sm:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <button onClick={reload} className="w-7 h-7 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-white/70 text-xs mb-0.5">{lang === "id" ? "Saldo Tersedia" : "Available Balance"}</p>
          <p className="text-2xl text-white">{fmtRp(balance)}</p>
          <p className="text-white/60 text-[11px] mt-2">
            {lang === "id" ? "Bisa ditarik kapan saja" : "Withdrawable anytime"}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          <div className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center mb-3">
            <ArrowDownCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xs text-gray-400 mb-0.5">{lang === "id" ? "Total Penghasilan" : "Total Earned"}</p>
          <p className="text-emerald-700">{fmtRp(totalEarned)}</p>
          <p className="text-[11px] text-gray-400 mt-1">{transactions.filter(t => t.type === "earning").length} transaksi</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          <div className="w-8 h-8 bg-purple-50 rounded-xl flex items-center justify-center mb-3">
            <ArrowUpCircle className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-xs text-gray-400 mb-0.5">{lang === "id" ? "Total Ditarik" : "Total Withdrawn"}</p>
          <p className="text-purple-700">{fmtRp(totalWithdrawn)}</p>
          <p className="text-[11px] text-gray-400 mt-1">{withdrawals.filter(w => w.status === "approved").length} kali penarikan</p>
        </div>
      </div>

      {/* ── Withdrawal section ── */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h3 className="text-gray-900">{lang === "id" ? "Penarikan Dana" : "Withdraw Funds"}</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {lang === "id" ? "Min. penarikan Rp 50.000 · Diproses 1-3 hari kerja" : "Min. Rp 50,000 · Processed within 1-3 business days"}
            </p>
          </div>
          {!showWdForm && !pendingWithdraw && (
            <button
              onClick={() => setShowWdForm(true)}
              disabled={balance < 50_000}
              className="flex items-center gap-2 bg-[#b8860b] hover:bg-[#9a7209] disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm px-4 py-2 rounded-xl transition"
            >
              <Banknote className="w-4 h-4" />
              {lang === "id" ? "Tarik Dana" : "Withdraw"}
            </button>
          )}
        </div>

        {/* Pending withdrawal alert */}
        {pendingWithdraw && !showWdForm && (
          <div className="mx-5 my-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-amber-800">
                {lang === "id" ? "Permintaan penarikan sedang diproses" : "Withdrawal request in progress"}
              </p>
              <p className="text-xs text-amber-600 mt-0.5">
                {fmtRp(pendingWithdraw.amount)} → {pendingWithdraw.bankName} · {pendingWithdraw.accountNumber}
              </p>
              <p className="text-[11px] text-amber-400 mt-0.5">
                {lang === "id" ? "Diajukan" : "Submitted"}: {new Date(pendingWithdraw.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>
        )}

        {/* Withdrawal Form */}
        {showWdForm && (
          <div className="p-5 space-y-4 border-b border-gray-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Bank */}
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Bank / E-Wallet Tujuan *" : "Destination Bank / E-Wallet *"}</label>
                <select
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition bg-white"
                >
                  <option value="">{lang === "id" ? "— Pilih Bank/E-Wallet —" : "— Select Bank/E-Wallet —"}</option>
                  {INDONESIAN_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>

              {/* Account number */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Nomor Rekening *" : "Account Number *"}</label>
                <input
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value.replace(/\D/g, "") })}
                  placeholder="1234567890"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition"
                />
              </div>

              {/* Account name */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Nama Pemilik Rekening *" : "Account Holder Name *"}</label>
                <input
                  value={form.accountName}
                  onChange={(e) => setForm({ ...form, accountName: e.target.value.toUpperCase() })}
                  placeholder="NAMA SESUAI REKENING"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm uppercase outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  {lang === "id" ? "Jumlah Penarikan *" : "Withdrawal Amount *"} 
                  <span className="ml-1 text-gray-400">(Saldo: {fmtRp(balance)})</span>
                </label>
                <input
                  value={form.amount}
                  onChange={(e) => {
                    const num = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                    setForm({ ...form, amount: num > 0 ? num.toLocaleString("id-ID") : "" });
                  }}
                  placeholder="500.000"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition"
                />
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  {[100_000, 250_000, 500_000, balance].filter((v, i, a) => v > 0 && v <= balance && a.indexOf(v) === i).map((v) => (
                    <button key={v} onClick={() => setForm({ ...form, amount: v.toLocaleString("id-ID") })}
                      className="text-[10px] text-amber-600 border border-amber-200 px-2 py-0.5 rounded-lg hover:bg-amber-50 transition">
                      {v === balance ? "Max" : fmtRp(v)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Catatan (opsional)" : "Notes (optional)"}</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={lang === "id" ? "cth. untuk keperluan operasional" : "e.g. for operational needs"}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition"
                />
              </div>
            </div>

            {/* Insufficient balance warning */}
            {(() => {
              const amt = parseInt(form.amount.replace(/\D/g, "")) || 0;
              return amt > balance ? (
                <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Jumlah melebihi saldo tersedia
                </div>
              ) : null;
            })()}

            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button onClick={handleSubmitWithdrawal} disabled={submitting}
                className="flex items-center gap-2 bg-[#b8860b] hover:bg-[#9a7209] disabled:bg-gray-200 text-white text-sm px-5 py-2.5 rounded-xl transition">
                <Banknote className="w-4 h-4" />
                {submitting ? "Mengajukan..." : (lang === "id" ? "Ajukan Penarikan" : "Submit Withdrawal")}
              </button>
              <button onClick={() => { setForm({ ...DEFAULT_FORM }); setShowWdForm(false); }}
                className="text-sm text-gray-500 border border-gray-200 px-4 py-2.5 rounded-xl hover:bg-gray-50 transition">
                {lang === "id" ? "Batal" : "Cancel"}
              </button>
            </div>
          </div>
        )}

        {/* Withdrawal history */}
        {withdrawals.length > 0 && (
          <div className="divide-y divide-gray-50">
            <p className="text-[11px] text-gray-400 uppercase tracking-wider px-5 py-3">
              {lang === "id" ? "Riwayat Penarikan" : "Withdrawal History"}
            </p>
            {withdrawals.map((wd) => (
              <div key={wd.id} className="px-5 py-3">
                <button onClick={() => setExpandedWd(expandedWd === wd.id ? null : wd.id)}
                  className="w-full flex items-center justify-between text-left">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${wd.status === "approved" ? "bg-emerald-50" : wd.status === "rejected" ? "bg-red-50" : "bg-amber-50"}`}>
                      {wd.status === "approved" ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> :
                       wd.status === "rejected" ? <XCircle className="w-4 h-4 text-red-500" /> :
                       <Clock className="w-4 h-4 text-amber-500" />}
                    </div>
                    <div>
                      <p className="text-sm text-gray-800">{fmtRp(wd.amount)}</p>
                      <p className="text-[11px] text-gray-400">{wd.bankName} · {wd.accountNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusPill status={wd.status} />
                    {expandedWd === wd.id ? <ChevronUp className="w-3.5 h-3.5 text-gray-400" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400" />}
                  </div>
                </button>
                {expandedWd === wd.id && (
                  <div className="mt-3 bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between"><span className="text-gray-400">a/n</span><span className="text-gray-700">{wd.accountName}</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">{lang === "id" ? "Tanggal" : "Date"}</span><span className="text-gray-600">{new Date(wd.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span></div>
                    {wd.processedAt && <div className="flex justify-between"><span className="text-gray-400">{lang === "id" ? "Diproses" : "Processed"}</span><span className="text-gray-600">{new Date(wd.processedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span></div>}
                    {wd.adminRemark && <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2 mt-1"><p className="text-red-600">💬 Admin: {wd.adminRemark}</p></div>}
                    {wd.notes && <div className="flex justify-between"><span className="text-gray-400">Catatan</span><span className="text-gray-600">{wd.notes}</span></div>}
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-gray-400">ID</span>
                      <span className="font-mono text-gray-500 text-[10px]">{wd.id}</span>
                      <button onClick={() => copyText(wd.id, wd.id)} className="text-gray-400 hover:text-amber-600 transition">
                        {copiedId === wd.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Transaction history ── */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-gray-900">{lang === "id" ? "Riwayat Transaksi" : "Transaction History"}</h3>
          <div className="flex gap-1">
            {(["all", "earning", "withdrawal"] as const).map((f) => (
              <button key={f} onClick={() => setTxFilter(f)}
                className={`text-xs px-2.5 py-1 rounded-lg transition ${txFilter === f ? "bg-amber-100 text-amber-700" : "text-gray-400 hover:text-gray-700"}`}>
                {f === "all" ? "Semua" : f === "earning" ? "Masuk" : "Keluar"}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="py-16 text-center">
            <Wallet className="w-8 h-8 text-gray-200 mx-auto mb-3" />
            <p className="text-sm text-gray-400">
              {lang === "id" ? "Belum ada transaksi" : "No transactions yet"}
            </p>
            <p className="text-xs text-gray-300 mt-1">
              {lang === "id" ? "Penghasilan akan muncul setelah admin mengkonfirmasi pembayaran" : "Earnings appear after admin confirms payments"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filteredTx.map((tx) => (
              <div key={tx.id} className="px-5 py-3.5 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tx.type === "earning" ? "bg-emerald-50" : tx.status === "failed" ? "bg-red-50" : "bg-purple-50"}`}>
                  {tx.type === "earning"
                    ? <ArrowDownCircle className="w-4 h-4 text-emerald-600" />
                    : tx.status === "failed"
                      ? <XCircle className="w-4 h-4 text-red-500" />
                      : <ArrowUpCircle className="w-4 h-4 text-purple-500" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 line-clamp-1">{tx.description}</p>
                  <p className="text-[11px] text-gray-400">{new Date(tx.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm ${tx.type === "earning" ? "text-emerald-600" : tx.status === "failed" ? "text-gray-400 line-through" : "text-purple-600"}`}>
                    {tx.type === "earning" ? "+" : "-"}{fmtRp(tx.amount)}
                  </p>
                  <StatusPill status={tx.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Margin illustration ── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5">
        <h4 className="text-sm text-gray-700 mb-3">{lang === "id" ? "Ilustrasi Pembagian Margin" : "Margin Split Illustration"}</h4>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">{lang === "id" ? "Pendapatan Anda" : "Your Earnings"} ({VENDOR_CUT_PERCENT}%)</span>
              <span className="text-emerald-600">{fmtRp(calcVendorEarning(1_000_000))}/Rp 1jt</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${VENDOR_CUT_PERCENT}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Platform Fee ({PLATFORM_CUT_PERCENT}%)</span>
              <span className="text-[#b8860b]">{fmtRp(calcPlatformEarning(1_000_000))}/Rp 1jt</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400 rounded-full" style={{ width: `${PLATFORM_CUT_PERCENT}%` }} />
            </div>
          </div>
        </div>
        <p className="text-[11px] text-gray-400 mt-3">
          {lang === "id"
            ? "Margin dihitung otomatis saat admin mengkonfirmasi pembayaran dari traveler."
            : "Margin is automatically calculated when admin confirms payment from traveler."}
        </p>
      </div>
    </div>
  );
}
