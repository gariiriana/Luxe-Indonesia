import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  collection, onSnapshot, addDoc, deleteDoc,
  doc, updateDoc, serverTimestamp, query, where, Timestamp
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import {
  ChevronLeft, User, Plus, Trash2, Pencil, Check, X,
  ChevronDown, AlertCircle, UserCheck
} from "lucide-react";

const TITLES = ["Mr", "Mrs", "Ms", "Mx", "Dr"];
const NATIONALITIES = [
  "Indonesia", "Malaysia", "Singapore", "Thailand", "Philippines",
  "Vietnam", "Australia", "Japan", "South Korea", "United States",
  "United Kingdom", "Germany", "France", "Netherlands", "India"
];

interface Participant {
  id: string;
  userId: string;
  title: string;
  firstName: string;
  lastName: string;
  passportNumber: string;
  nationality: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  isDefault: boolean;
  createdAt: Timestamp | null;
}

type FormData = Omit<Participant, "id" | "userId" | "createdAt">;
const emptyForm: FormData = {
  title: "Mr", firstName: "", lastName: "", passportNumber: "",
  nationality: "Indonesia", dateOfBirth: "", phone: "", email: "", isDefault: false
};

function InputField({ label, value, onChange, type = "text", required }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; required?: boolean;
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
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-100"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options, required }: {
  label: string; value: string; onChange: (v: string) => void;
  options: string[]; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 appearance-none bg-white pr-8"
        >
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </div>
  );
}

function ParticipantCard({
  p, onEdit, onDelete
}: { p: Participant; onEdit: () => void; onDelete: () => void }) {
  const [confirmDel, setConfirmDel] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {confirmDel && (
        <div className="bg-red-50 border-b border-red-100 px-4 py-3 flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <p className="text-sm text-red-700 flex-1">Hapus peserta ini?</p>
          <button onClick={onDelete} className="text-xs bg-red-500 text-white px-3 py-1.5 rounded-full hover:bg-red-600 transition">Hapus</button>
          <button onClick={() => setConfirmDel(false)} className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-full hover:bg-white transition">Batal</button>
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm text-gray-900">{p.title}. {p.firstName} {p.lastName}</p>
                {p.isDefault && (
                  <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Utama</span>
                )}
              </div>
              <p className="text-xs text-gray-500">{p.nationality}</p>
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
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500 border-t border-gray-50 pt-3">
          {p.passportNumber && <div><span className="text-gray-400">Paspor:</span> {p.passportNumber}</div>}
          {p.dateOfBirth && <div><span className="text-gray-400">TTL:</span> {p.dateOfBirth}</div>}
          {p.phone && <div><span className="text-gray-400">HP:</span> {p.phone}</div>}
          {p.email && <div className="col-span-2 truncate"><span className="text-gray-400">Email:</span> {p.email}</div>}
        </div>
      </div>
    </div>
  );
}

export function ParticipantDetailsPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  useEffect(() => {
    if (!currentUser) { navigate("/login"); return; }
    const q = query(
      collection(db, "participants"),
      where("userId", "==", currentUser.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      setParticipants(snap.docs.map(d => ({ id: d.id, ...d.data() } as Participant)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [currentUser]);

  const validate = (): boolean => {
    const e: Partial<FormData> = {};
    if (!form.firstName.trim()) e.firstName = "Wajib diisi";
    if (!form.lastName.trim()) e.lastName = "Wajib diisi";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        userId: currentUser!.uid,
        createdAt: serverTimestamp()
      };
      if (editingId) {
        await updateDoc(doc(db, "participants", editingId), form);
      } else {
        await addDoc(collection(db, "participants"), payload);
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

  const startEdit = (p: Participant) => {
    setForm({
      title: p.title, firstName: p.firstName, lastName: p.lastName,
      passportNumber: p.passportNumber, nationality: p.nationality,
      dateOfBirth: p.dateOfBirth, phone: p.phone, email: p.email,
      isDefault: p.isDefault
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try { await deleteDoc(doc(db, "participants", id)); }
    catch (e) { console.error(e); }
  };

  const f = (k: keyof FormData) => (v: string) => setForm(prev => ({ ...prev, [k]: v }));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")} className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="flex-1 text-gray-900 text-base">Detail Peserta</h1>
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
                {editingId ? "Edit Peserta" : "Tambah Peserta Baru"}
              </h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-gray-100 rounded-full">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="Gelar" value={form.title} onChange={f("title")} options={TITLES} required />
              <div /> {/* spacer */}
              <div>
                <InputField label="Nama Depan" value={form.firstName} onChange={f("firstName")} required />
                {errors.firstName && <p className="text-xs text-red-500 mt-0.5">{errors.firstName}</p>}
              </div>
              <div>
                <InputField label="Nama Belakang" value={form.lastName} onChange={f("lastName")} required />
                {errors.lastName && <p className="text-xs text-red-500 mt-0.5">{errors.lastName}</p>}
              </div>
              <div className="col-span-2">
                <InputField label="Nomor Paspor" value={form.passportNumber} onChange={f("passportNumber")} />
              </div>
              <SelectField label="Kewarganegaraan" value={form.nationality} onChange={f("nationality")} options={NATIONALITIES} />
              <InputField label="Tanggal Lahir" value={form.dateOfBirth} onChange={f("dateOfBirth")} type="date" />
              <InputField label="Nomor HP" value={form.phone} onChange={f("phone")} type="tel" />
              <InputField label="Email" value={form.email} onChange={f("email")} type="email" />
            </div>
            <div className="flex items-center gap-2 mt-3">
              <input
                type="checkbox"
                id="isDefault"
                checked={form.isDefault}
                onChange={e => setForm(prev => ({ ...prev, isDefault: e.target.checked }))}
                className="w-4 h-4 accent-amber-500"
              />
              <label htmlFor="isDefault" className="text-sm text-gray-600">Jadikan peserta utama</label>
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
        ) : participants.length === 0 && !showForm ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5">
            <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center">
              <UserCheck className="w-12 h-12 text-amber-300" />
            </div>
            <div className="text-center">
              <p className="text-gray-900 mb-1">Belum ada detail peserta</p>
              <p className="text-sm text-gray-500">Tambahkan data peserta untuk mempermudah booking</p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition"
            >
              <Plus className="w-4 h-4" /> Tambah Peserta
            </button>
          </div>
        ) : (
          participants
            .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0))
            .map(p => (
              <ParticipantCard
                key={p.id}
                p={p}
                onEdit={() => startEdit(p)}
                onDelete={() => handleDelete(p.id)}
              />
            ))
        )}
      </div>
    </div>
  );
}