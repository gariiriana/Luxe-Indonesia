import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  collection, onSnapshot, addDoc, deleteDoc,
  doc, updateDoc, serverTimestamp, query, where, Timestamp
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import {
  ChevronLeft, MapPin, Plus, Trash2, Pencil, Check,
  X, AlertCircle, ChevronDown, Home, Building2
} from "lucide-react";

const PROVINCES = [
  "DKI Jakarta", "Jawa Barat", "Jawa Tengah", "Jawa Timur", "DI Yogyakarta",
  "Bali", "Sumatra Utara", "Sumatra Barat", "Sumatra Selatan", "Riau",
  "Kalimantan Barat", "Kalimantan Timur", "Sulawesi Selatan", "Sulawesi Utara",
  "Papua", "Maluku", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Aceh",
  "Bangka Belitung", "Banten", "Bengkulu", "Gorontalo", "Jambi",
  "Kalimantan Selatan", "Kalimantan Tengah", "Kepulauan Riau", "Lampung",
  "Maluku Utara", "Papua Barat", "Sulawesi Barat", "Sulawesi Tengah",
  "Sulawesi Tenggara",
];

interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: Timestamp | null;
}

type FormData = Omit<Address, "id" | "userId" | "createdAt">;
const emptyForm: FormData = {
  label: "Rumah", recipientName: "", phone: "",
  addressLine: "", city: "", province: "DKI Jakarta",
  postalCode: "", isDefault: false
};

function InputField({ label, value, onChange, type = "text", required, placeholder }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; required?: boolean; placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-100 placeholder:text-gray-300"
      />
    </div>
  );
}

function AddressCard({ addr, onEdit, onDelete }: {
  addr: Address; onEdit: () => void; onDelete: () => void;
}) {
  const [confirmDel, setConfirmDel] = useState(false);
  const IconComp = addr.label === "Kantor" ? Building2 : Home;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {confirmDel && (
        <div className="bg-red-50 border-b border-red-100 px-4 py-3 flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <p className="text-sm text-red-700 flex-1">Hapus alamat ini?</p>
          <button onClick={onDelete} className="text-xs bg-red-500 text-white px-3 py-1.5 rounded-full hover:bg-red-600 transition">Hapus</button>
          <button onClick={() => setConfirmDel(false)} className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-full hover:bg-white transition">Batal</button>
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
              <IconComp className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{addr.label}</span>
                {addr.isDefault && (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Utama</span>
                )}
              </div>
              <p className="text-sm text-gray-900">{addr.recipientName}</p>
              <p className="text-xs text-gray-500">{addr.phone}</p>
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={onEdit} className="p-2 hover:bg-amber-50 rounded-full text-amber-500 transition">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => setConfirmDel(true)} className="p-2 hover:bg-red-50 rounded-full text-gray-400 hover:text-red-400 transition">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-50 flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
          <p className="text-xs text-gray-500 leading-relaxed">
            {addr.addressLine}, {addr.city}, {addr.province} {addr.postalCode}
          </p>
        </div>
      </div>
    </div>
  );
}

export function DeliveryDetailsPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  useEffect(() => {
    if (!currentUser) { navigate("/login"); return; }
    const q = query(
      collection(db, "deliveryAddresses"),
      where("userId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      setAddresses(snap.docs.map(d => ({ id: d.id, ...d.data() } as Address)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [currentUser]);

  const validate = () => {
    const e: Partial<FormData> = {};
    if (!form.recipientName.trim()) e.recipientName = "Wajib diisi";
    if (!form.phone.trim()) e.phone = "Wajib diisi";
    if (!form.addressLine.trim()) e.addressLine = "Wajib diisi";
    if (!form.city.trim()) e.city = "Wajib diisi";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "deliveryAddresses", editingId), form);
      } else {
        await addDoc(collection(db, "deliveryAddresses"), {
          ...form,
          userId: currentUser!.uid,
          createdAt: serverTimestamp()
        });
      }
      resetForm();
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  };

  const startEdit = (addr: Address) => {
    setForm({
      label: addr.label, recipientName: addr.recipientName, phone: addr.phone,
      addressLine: addr.addressLine, city: addr.city, province: addr.province,
      postalCode: addr.postalCode, isDefault: addr.isDefault
    });
    setEditingId(addr.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try { await deleteDoc(doc(db, "deliveryAddresses", id)); }
    catch (e) { console.error(e); }
  };

  const f = (k: keyof FormData) => (v: string) => setForm(prev => ({ ...prev, [k]: v }));

  const LABEL_OPTIONS = ["Rumah", "Kantor", "Apartemen", "Lainnya"];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")} className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="flex-1 text-gray-900 text-base">Detail Pengiriman</h1>
            {!showForm && (
              <button
                onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
                className="flex items-center gap-1.5 text-sm bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-full transition"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm text-gray-900">
                {editingId ? "Edit Alamat" : "Tambah Alamat Baru"}
              </h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-gray-100 rounded-full">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="space-y-3">
              {/* Label selector */}
              <div>
                <label className="block text-xs text-gray-500 mb-1">Label Alamat</label>
                <div className="flex gap-2 flex-wrap">
                  {LABEL_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, label: opt }))}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${
                        form.label === opt
                          ? "bg-amber-500 text-white border-amber-500"
                          : "border-gray-200 text-gray-600 hover:border-amber-300"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <InputField label="Nama Penerima" value={form.recipientName} onChange={f("recipientName")} required placeholder="Nama lengkap penerima" />
                  {errors.recipientName && <p className="text-xs text-red-500 mt-0.5">{errors.recipientName}</p>}
                </div>
                <div className="col-span-2">
                  <InputField label="Nomor HP" value={form.phone} onChange={f("phone")} type="tel" required placeholder="0812xxxx" />
                  {errors.phone && <p className="text-xs text-red-500 mt-0.5">{errors.phone}</p>}
                </div>
                <div className="col-span-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Alamat Lengkap<span className="text-red-500 ml-0.5">*</span></label>
                    <textarea
                      value={form.addressLine}
                      onChange={e => setForm(prev => ({ ...prev, addressLine: e.target.value }))}
                      rows={2}
                      placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-100 resize-none placeholder:text-gray-300"
                    />
                    {errors.addressLine && <p className="text-xs text-red-500 mt-0.5">{errors.addressLine}</p>}
                  </div>
                </div>
                <div>
                  <InputField label="Kota/Kabupaten" value={form.city} onChange={f("city")} required placeholder="Jakarta Selatan" />
                  {errors.city && <p className="text-xs text-red-500 mt-0.5">{errors.city}</p>}
                </div>
                <InputField label="Kode Pos" value={form.postalCode} onChange={f("postalCode")} placeholder="12345" />
                <div className="col-span-2">
                  <label className="block text-xs text-gray-500 mb-1">Provinsi</label>
                  <div className="relative">
                    <select
                      value={form.province}
                      onChange={e => setForm(prev => ({ ...prev, province: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 appearance-none bg-white pr-8"
                    >
                      {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isDefaultAddr"
                  checked={form.isDefault}
                  onChange={e => setForm(prev => ({ ...prev, isDefault: e.target.checked }))}
                  className="w-4 h-4 accent-amber-500"
                />
                <label htmlFor="isDefaultAddr" className="text-sm text-gray-600">Jadikan alamat utama</label>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white text-sm px-5 py-2.5 rounded-full transition"
              >
                {saving
                  ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Menyimpan...</>
                  : <><Check className="w-3.5 h-3.5" /> Simpan</>
                }
              </button>
              <button onClick={resetForm} className="border border-gray-200 text-gray-600 text-sm px-5 py-2.5 rounded-full hover:bg-gray-50 transition">
                Batal
              </button>
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[1,2].map(i => <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />)}
          </div>
        ) : addresses.length === 0 && !showForm ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5">
            <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center">
              <MapPin className="w-12 h-12 text-amber-300" />
            </div>
            <div className="text-center">
              <p className="text-gray-900 mb-1">Belum ada alamat pengiriman</p>
              <p className="text-sm text-gray-500">Tambahkan alamat untuk mempermudah pengiriman dokumen wisata</p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition"
            >
              <Plus className="w-4 h-4" /> Tambah Alamat
            </button>
          </div>
        ) : (
          addresses
            .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0))
            .map(addr => (
              <AddressCard
                key={addr.id}
                addr={addr}
                onEdit={() => startEdit(addr)}
                onDelete={() => handleDelete(addr.id)}
              />
            ))
        )}
      </div>
    </div>
  );
}