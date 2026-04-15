import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { ChevronLeft, Camera, Check, ChevronDown, Save, Pencil, User, Calendar, Globe, Tag } from "lucide-react";

const TITLES = ["", "Mr", "Mrs", "Ms", "Mx", "Dr"];
const COUNTRIES = [
  "Indonesia", "Malaysia", "Singapore", "Thailand", "Philippines",
  "Vietnam", "Australia", "Japan", "South Korea", "United States",
  "United Kingdom", "Germany", "France", "Netherlands", "India",
];

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function parseDOB(dob: string) {
  if (!dob) return { day: "", month: "", year: "" };
  const [y, m, d] = dob.split("-");
  return { day: d || "", month: m || "", year: y || "" };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs text-gray-500">{label}</label>
      {children}
    </div>
  );
}

// ── Read-only display row ──────────────────────────────────────────────────────
function ViewField({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-amber-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 mb-0.5">{label}</p>
        <p className="text-sm text-gray-800 truncate">{value || <span className="text-gray-300 italic">Belum diisi</span>}</p>
      </div>
    </div>
  );
}

const inputClass =
  "w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-900 focus:outline-none focus:border-amber-400 bg-white transition";

const selectClass =
  "w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-900 focus:outline-none focus:border-amber-400 appearance-none bg-white pr-8 transition";

export function EditProfilePage() {
  const { userProfile, updateProfile } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // ── mode: "view" = read-only setelah simpan, "edit" = bisa ubah ──────────────
  const [mode, setMode] = useState<"view" | "edit">("view");

  // Form state
  const [displayName, setDisplayName] = useState("");
  const [title, setTitle] = useState("");
  const [dobDay, setDobDay] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobYear, setDobYear] = useState("");
  const [country, setCountry] = useState("Indonesia");
  const [photoURL, setPhotoURL] = useState("");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => String(currentYear - i));
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"));

  // Populate dari userProfile
  useEffect(() => {
    if (!userProfile) return;
    setDisplayName(userProfile.displayName || "");
    setTitle(userProfile.title || "");
    setPhotoURL(userProfile.photoURL || "");
    setCountry(userProfile.country || "Indonesia");
    const dob = parseDOB(userProfile.dateOfBirth || "");
    setDobDay(dob.day);
    setDobMonth(dob.month);
    setDobYear(dob.year);

    // Jika belum ada data nama → langsung mode edit supaya user bisa isi
    if (!userProfile.displayName) setMode("edit");
  }, [userProfile]);

  useEffect(() => {
    if (!userProfile) navigate("/login");
  }, [userProfile, navigate]);

  if (!userProfile) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoURL(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    const monthIndex = MONTHS.findIndex((_, i) => String(i + 1).padStart(2, "0") === dobMonth);
    const dateOfBirth =
      dobDay && dobMonth && dobYear
        ? `${dobYear}-${dobMonth.padStart(2, "0")}-${dobDay.padStart(2, "0")}`
        : "";

    await updateProfile({ displayName, title, dateOfBirth, country, photoURL } as any);

    setSaving(false);
    setSaved(true);
    setMode("view"); // ← kunci: balik ke mode lihat setelah simpan
    setTimeout(() => setSaved(false), 2500);
  };

  const initials = displayName?.charAt(0)?.toUpperCase() || "?";

  // ── Label tampilan tanggal lahir ──────────────────────────────────────────────
  const dobLabel = (() => {
    if (!dobDay || !dobMonth || !dobYear) return "";
    const monthName = MONTHS[parseInt(dobMonth) - 1] || "";
    return `${parseInt(dobDay)} ${monthName} ${dobYear}`;
  })();

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")}
                className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <h1 className="text-gray-900 text-base">
                {mode === "view" ? "Profil Saya" : "Edit Profil"}
              </h1>
            </div>

            {/* Tombol Edit (mode view) */}
            {mode === "view" && (
              <button
                onClick={() => setMode("edit")}
                className="flex items-center gap-1.5 text-sm text-amber-500 hover:text-amber-600 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-full transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Toast sukses */}
      {saved && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white text-sm px-5 py-2.5 rounded-full shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" /> Perubahan berhasil disimpan
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 py-6 pb-28">

        {/* ── Foto Profil ── */}
        <div className="flex flex-col items-center mb-6">
          <div
            className={`relative w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center ${mode === "edit" ? "cursor-pointer group" : ""}`}
            onClick={() => mode === "edit" && inputRef.current?.click()}
          >
            {photoURL ? (
              <img src={photoURL} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-white text-3xl">{initials}</span>
            )}
            {mode === "edit" && (
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                <Camera className="w-5 h-5 text-white" />
              </div>
            )}
          </div>
          {mode === "edit" && (
            <button
              onClick={() => inputRef.current?.click()}
              className="mt-2 text-amber-500 text-sm hover:text-amber-600 transition"
            >
              Ganti foto
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
        </div>

        {/* ══════════════ MODE: VIEW (read-only) ══════════════ */}
        {mode === "view" && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-5 pt-2 pb-1">
            <ViewField icon={User}     label="Nama lengkap"              value={displayName} />
            <ViewField icon={Tag}      label="Titel / Sapaan"            value={title} />
            <ViewField icon={Calendar} label="Tanggal lahir"             value={dobLabel} />
            <ViewField icon={Globe}    label="Negara/wilayah tempat tinggal" value={country} />
          </div>
        )}

        {/* ══════════════ MODE: EDIT ══════════════ */}
        {mode === "edit" && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-5">

            {/* Nama */}
            <Field label="Nama lengkap">
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Masukkan nama lengkap"
                className={inputClass}
              />
            </Field>

            {/* Title */}
            <Field label="Titel / Sapaan">
              <div className="relative">
                <select value={title} onChange={e => setTitle(e.target.value)} className={selectClass}>
                  <option value="">— Pilih titel —</option>
                  {TITLES.filter(t => t).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </Field>

            {/* Tanggal Lahir */}
            <Field label="Tanggal lahir">
              <div className="grid grid-cols-3 gap-2">
                <div className="relative">
                  <select value={dobDay} onChange={e => setDobDay(e.target.value)} className={selectClass}>
                    <option value="">Hari</option>
                    {days.map(d => <option key={d} value={d}>{parseInt(d)}</option>)}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <div className="relative">
                  <select value={dobMonth} onChange={e => setDobMonth(e.target.value)} className={selectClass}>
                    <option value="">Bulan</option>
                    {MONTHS.map((m, i) => (
                      <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <div className="relative">
                  <select value={dobYear} onChange={e => setDobYear(e.target.value)} className={selectClass}>
                    <option value="">Tahun</option>
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </Field>

            {/* Negara */}
            <Field label="Negara/wilayah tempat tinggal">
              <div className="relative">
                <select value={country} onChange={e => setCountry(e.target.value)} className={selectClass}>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </Field>
          </div>
        )}
      </div>

      {/* ── Sticky button: Simpan (edit mode) / Edit (view mode, mobile) ── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          {mode === "edit" ? (
            <div className="flex gap-3">
              {/* Batal — kembali ke view tanpa simpan */}
              <button
                onClick={() => setMode("view")}
                className="flex-1 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-2xl py-4 text-sm transition active:scale-[0.98]"
              >
                Batal
              </button>
              {/* Simpan */}
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-[2] flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white rounded-2xl py-4 text-sm transition active:scale-[0.98]"
              >
                {saving ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Simpan Perubahan
                  </>
                )}
              </button>
            </div>
          ) : (
            /* Mode view: tombol Edit di bawah (untuk UX mobile) */
            <button
              onClick={() => setMode("edit")}
              className="w-full flex items-center justify-center gap-2 border border-amber-400 text-amber-500 hover:bg-amber-50 rounded-2xl py-4 text-sm transition active:scale-[0.98]"
            >
              <Pencil className="w-4 h-4" />
              Edit Profil
            </button>
          )}
        </div>
      </div>
    </div>
  );
}