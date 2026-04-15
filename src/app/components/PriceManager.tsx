import React, { useState, useEffect } from "react";
import { PlusCircle, Tag, X, CheckCircle, Clock, Trash2, Edit2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { 
  getVendorPriceOverrides, 
  savePriceOverride, 
  deletePriceOverride, 
  PriceOverride 
} from "../lib/priceOverrides";
import { TourPackage } from "../pages/HomePage";
import { ScrollableTable } from "./vendor/ScrollableTable";

// Internal StatusBadge for PriceManager to avoid dependency issues
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    rejected: "bg-red-50 text-red-600 border border-red-200",
    pending: "bg-amber-50 text-amber-700 border border-amber-200",
  };
  
  const labels: Record<string, string> = {
    approved: "Approved",
    rejected: "Rejected",
    pending: "Pending",
  };

  return (
    <span className={`inline-flex items-center text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap border ${map[status] ?? "bg-gray-100 text-gray-500 border-gray-200"}`}>
      {labels[status] ?? status}
    </span>
  );
}

interface PriceManagerProps {
  tours: TourPackage[];
  targetTour?: TourPackage;
  onClose?: () => void;
  initialShowForm?: boolean;
  openConfirm: (cfg: any) => void;
  closeConfirm: () => void;
  onSubmitSuccess?: (tourId: string) => void;
  hideHistory?: boolean;
  forceApproved?: boolean; // For Admin usage
  customVendorId?: string; // For Admin usage
  customVendorName?: string; // For Admin usage
}

export function PriceManager({
  tours,
  targetTour,
  onClose,
  initialShowForm = false,
  openConfirm,
  closeConfirm,
  onSubmitSuccess,
  hideHistory = false,
  forceApproved = false,
  customVendorId,
  customVendorName
}: PriceManagerProps) {
  const { userProfile } = useAuth();
  const { lang } = useLanguage();
  const [overrides, setOverrides] = useState<PriceOverride[]>([]);
  const [showForm, setShowForm] = useState(initialShowForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  // Effective vendor info
  const effectiveVendorId = customVendorId || userProfile?.uid;
  const effectiveVendorName = customVendorName || (userProfile?.vendorName || userProfile?.displayName || "Vendor");

  useEffect(() => {
    if (initialShowForm) {
      setShowForm(true);
    }
  }, [initialShowForm]);

  useEffect(() => {
    if (effectiveVendorId) {
      const all = getVendorPriceOverrides(effectiveVendorId);
      if (targetTour) {
        setOverrides(all.filter((o) => o.tourId === targetTour.id));
      } else {
        setOverrides(all);
      }
    }
  }, [effectiveVendorId, targetTour]);

  const [form, setForm] = useState({
    tourId: targetTour?.id || "",
    startDate: "",
    endDate: "",
    newPrice: "",
    vendorNote: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.tourId || !form.startDate || !form.endDate || !form.newPrice) {
      toast.error("Semua field wajib diisi");
      return;
    }

    const isUpdate = !!editingId;
    const priceFormatted = `Rp ${form.newPrice}`;

    openConfirm({
      title: isUpdate ? "Konfirmasi Update" : "Konfirmasi Pengajuan",
      message: forceApproved 
        ? `Apakah Anda yakin ingin menetapkan harga spesial ${priceFormatted} untuk periode tersebut? Perubahan akan langsung aktif.`
        : isUpdate
          ? `Apakah Anda yakin ingin mengubah pengajuan ini menjadi harga spesial ${priceFormatted}? Status akan kembali menjadi Menunggu (Pending) untuk ditinjau Admin.`
          : `Apakah Anda yakin ingin mengajukan harga spesial ${priceFormatted} untuk periode tersebut? Admin akan meninjau pengajuan ini sebelum aktif di marketplace.`,
      confirmLabel: forceApproved ? "Ya, Simpan" : (isUpdate ? "Ya, Update Sekarang" : "Ya, Kirim Sekarang"),
      confirmColor: "bg-emerald-600 hover:bg-emerald-700",
      onConfirm: () => {
        closeConfirm();
        submitAction();
      },
    });
  };

  const submitAction = () => {
    const selectedTour = tours.find((t) => t.id === form.tourId);
    if (!selectedTour) return;

    const newOverride: PriceOverride = {
      id: editingId || `po_${Date.now()}`,
      tourId: form.tourId,
      tourTitle: selectedTour.title,
      vendorId: effectiveVendorId!,
      vendorName: effectiveVendorName,
      startDate: form.startDate,
      endDate: form.endDate,
      newPrice: parseInt(form.newPrice.replace(/\D/g, "")),
      approvalStatus: forceApproved ? "approved" : "pending",
      vendorNote: form.vendorNote,
      createdAt: editingId
        ? overrides.find((o) => o.id === editingId)?.createdAt || new Date().toISOString()
        : new Date().toISOString(),
      updatedAt: editingId ? new Date().toISOString() : undefined,
      approvedAt: forceApproved ? new Date().toISOString() : undefined,
    };

    savePriceOverride(newOverride);
    const all = getVendorPriceOverrides(effectiveVendorId!);
    setOverrides(targetTour ? all.filter((o) => o.tourId === targetTour.id) : all);
    setShowForm(false);
    setEditingId(null);
    if (!targetTour) setForm({ tourId: "", startDate: "", endDate: "", newPrice: "", vendorNote: "" });
    
    toast.success(
      forceApproved 
        ? "Harga spesial berhasil disimpan!" 
        : (editingId ? "Pengajuan berhasil diperbarui!" : "Pengajuan perubahan harga berhasil dikirim!")
    );
    
    if (onSubmitSuccess) onSubmitSuccess(newOverride.tourId);
    else if (onClose && targetTour) onClose();
  };

  const handleEditSelect = (ov: PriceOverride) => {
    setEditingId(ov.id);
    setForm({
      tourId: ov.tourId,
      startDate: ov.startDate,
      endDate: ov.endDate,
      newPrice: ov.newPrice.toLocaleString("id-ID"),
      vendorNote: ov.vendorNote || "",
    });
    setShowForm(true);
    if (targetTour) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleDelete = (id: string) => {
    openConfirm({
      title: "Hapus Harga Spesial?",
      message: forceApproved 
        ? "Apakah Anda yakin ingin menghapus harga spesial ini? Harga akan kembali normal di periode tersebut."
        : "Apakah Anda yakin ingin menghapus/membatalkan pengajuan harga ini?",
      confirmLabel: "Ya, Hapus",
      confirmColor: "bg-red-500 hover:bg-red-600",
      onConfirm: () => {
        closeConfirm();
        deletePriceOverride(id);
        const all = getVendorPriceOverrides(effectiveVendorId!);
        setOverrides(targetTour ? all.filter((o) => o.tourId === targetTour.id) : all);
        toast.success("Berhasil dihapus");
      },
    });
  };

  return (
    <div className={`space-y-4 ${targetTour ? "bg-amber-50/40 p-5 rounded-2xl border border-amber-100" : ""}`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className={targetTour ? "text-sm font-semibold text-amber-900" : "text-gray-800"}>
            {targetTour ? "Kelola Harga Spesial (Date-Based)" : "Manajemen Harga Khusus"}
          </h2>
          <p className="text-[10px] text-gray-400 mt-0.5">
            {forceApproved 
              ? "Atur harga berbeda untuk tanggal tertentu. Perubahan langsung aktif."
              : "Ajukan harga berbeda untuk tanggal tertentu (misal: Hari Libur)"}
          </p>
        </div>
        {!targetTour && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-[#b8860b] hover:bg-[#9a7009] text-white text-sm px-4 py-2 rounded-xl transition shadow-sm"
          >
            {showForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            {showForm ? "Batal" : "Tambah Harga Khusus"}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 shadow-sm border border-amber-100 space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="grid sm:grid-cols-2 gap-4">
            {!targetTour ? (
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider block mb-1.5">Pilih Paket Tour</label>
                <select
                  value={form.tourId}
                  onChange={(e) => setForm({ ...form, tourId: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
                >
                  <option value="">— Pilih Paket —</option>
                  {tours.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="bg-amber-50 px-3 py-2 rounded-xl border border-amber-100">
                <p className="text-[10px] text-amber-600 uppercase tracking-wider">Target Paket</p>
                <p className="text-sm font-medium text-amber-900 truncate">{targetTour.title}</p>
              </div>
            )}
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider block mb-1.5 font-medium">Harga Spesial (Rp)</label>
              <input
                type="text"
                value={form.newPrice}
                onChange={(e) => setForm({ ...form, newPrice: e.target.value })}
                placeholder="Contoh: 300.000"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider block mb-1.5">Tanggal Mulai</label>
              <input
                type="date"
                min={today}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider block mb-1.5">Tanggal Selesai</label>
              <input
                type="date"
                min={form.startDate || today}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs text-gray-400 uppercase tracking-wider block mb-1.5 font-medium">
                {forceApproved ? "Catatan Internal Admin (Opsional)" : "Catatan / Alasan Perubahan (Opsional)"}
              </label>
              <textarea
                value={form.vendorNote}
                onChange={(e) => setForm({ ...form, vendorNote: e.target.value })}
                placeholder="Berikan alasan atau keterangan tambahan..."
                rows={2}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end items-center gap-3 pt-2">
            {(editingId || (targetTour && showForm)) && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  if (!targetTour) setForm({ tourId: "", startDate: "", endDate: "", newPrice: "", vendorNote: "" });
                  setShowForm(false);
                }}
                className="text-xs text-red-500 hover:text-red-600 font-medium px-4 py-2"
              >
                {editingId ? "Batal Edit" : "Tutup Panel"}
              </button>
            )}
            {!editingId && !targetTour && (
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              className="bg-[#b8860b] hover:bg-[#9a7009] text-white text-sm px-6 py-2.5 rounded-xl transition shadow-md shadow-amber-100 font-semibold"
            >
              {editingId ? "Update Data" : (forceApproved ? "Aktifkan Harga Sempurna" : "Kirim Pengajuan")}
            </button>
          </div>
        </form>
      )}

      {!hideHistory && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <ScrollableTable
            title="Riwayat / Daftar Harga Khusus"
            scrollHint="Geser untuk melihat detail"
            lang={lang}
            isEmpty={overrides.length === 0}
            emptyIcon={<Tag className="w-10 h-10 text-gray-200" />}
            emptyText="Belum ada data harga khusus"
          >
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-400 uppercase tracking-wider">
                  <th className="px-5 py-3">Paket</th>
                  <th className="px-5 py-3">Periode</th>
                  <th className="px-5 py-3">Harga Baru</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {overrides.length > 0 &&
                  overrides
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((o) => (
                      <tr key={o.id} className="hover:bg-gray-50/80 transition">
                        <td className="px-5 py-4 font-medium text-gray-900">{o.tourTitle}</td>
                        <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                          {new Date(o.startDate).toLocaleDateString("id-ID")} - {new Date(o.endDate).toLocaleDateString("id-ID")}
                        </td>
                        <td className="px-5 py-4 text-amber-600 font-medium whitespace-nowrap">
                          Rp {o.newPrice.toLocaleString("id-ID")}
                          {o.vendorNote && (
                            <p className="text-[10px] text-gray-400 font-normal mt-1 italic max-w-[150px] truncate" title={o.vendorNote}>
                              📝 {o.vendorNote}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col items-start gap-1.5">
                            <StatusBadge status={o.approvalStatus} />
                            {o.approvalStatus === "rejected" && o.adminRemark && (
                              <div className="mt-1 bg-red-50/50 border border-red-100 rounded-lg p-2 max-w-[180px]">
                                <p className="text-[9px] uppercase tracking-wider text-red-400 font-bold mb-0.5">Alasan Admin:</p>
                                <p className="text-[10px] text-red-600 leading-relaxed italic">{o.adminRemark}</p>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditSelect(o)}
                              className="p-2 text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(o.id)}
                              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </ScrollableTable>
        </div>
      )}
    </div>
  );
}
