import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Clock, CheckCircle, MessageCircle, Mail, Phone, ArrowRight, Sparkles, Shield, RefreshCw } from "lucide-react";
import logo from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";

const CS_WHATSAPP = "+62 877-1117-2386";
const CS_WHATSAPP_RAW = "6287711172386";
const BG_IMAGE = "https://images.unsplash.com/photo-1711660559927-c7fe61f31534?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBsdXh1cnklMjB0cmF2ZWwlMjBJbmRvbmVzaWElMjBuYXR1cmV8ZW58MXx8fHwxNzcyMTgwMDQ2fDA&ixlib=rb-4.1.0&q=80&w=1080";

const STEPS = [
  { icon: CheckCircle, label: "Pendaftaran Selesai", done: true },
  { icon: Shield,       label: "Verifikasi Admin",   done: false },
  { icon: Sparkles,     label: "Akun Aktif",         done: false },
];

export function VendorWaitingApproval() {
  const { userProfile, logout } = useAuth();
  const [dots, setDots] = useState(".");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState("");

  /* animasi titik-titik */
  useEffect(() => {
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 600);
    return () => clearInterval(id);
  }, []);

  /* template pesan WA */
  const defaultWAMsg = encodeURIComponent(
    `Halo Admin Indonesia Luxe! 👋\n\nSaya baru saja mendaftar sebagai Vendor dan ingin meminta percepatan proses verifikasi.\n\n📋 Detail Akun:\n• Nama: ${userProfile?.displayName || "-"}\n• Email: ${userProfile?.email || "-"}\n• ID: ${userProfile?.uid?.slice(0, 8) || "-"}...\n\nMohon bantuannya, terima kasih! 🙏`
  );

  function openWA(customMsg?: string) {
    const msg = customMsg
      ? encodeURIComponent(customMsg)
      : defaultWAMsg;
    window.open(`https://wa.me/${CS_WHATSAPP_RAW}?text=${msg}`, "_blank");
  }

  function handleSendChat() {
    if (!chatMsg.trim()) return;
    openWA(chatMsg.trim());
    setChatMsg("");
    setChatOpen(false);
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${BG_IMAGE})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/50 to-[#b8860b]/30" />

      {/* Particle dots decoration */}
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-amber-400/20 animate-pulse"
          style={{
            width: `${8 + (i % 4) * 6}px`,
            height: `${8 + (i % 4) * 6}px`,
            top: `${10 + (i * 7) % 80}%`,
            left: `${5 + (i * 9) % 90}%`,
            animationDelay: `${i * 0.3}s`,
            animationDuration: `${2 + (i % 3)}s`,
          }}
        />
      ))}

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-6">
          <img src={logo} alt="Indonesia Luxe" className="h-14 mx-auto mb-2 drop-shadow-xl" />
        </div>

        <div className="bg-white/10 backdrop-blur-2xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden">
          {/* Header strip */}
          <div className="bg-gradient-to-r from-amber-600/80 to-amber-400/80 px-8 py-5 flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-white text-lg">Menunggu Persetujuan</h1>
              <p className="text-amber-100/80 text-xs mt-0.5">Akun vendor Anda sedang dalam proses verifikasi</p>
            </div>
          </div>

          <div className="px-8 py-7 space-y-7">
            {/* Greeting */}
            <div className="text-center">
              <p className="text-white/90 text-sm">
                Halo, <span className="text-amber-300">{userProfile?.displayName}</span>! 👋
              </p>
              <p className="text-white/60 text-xs mt-1">
                {userProfile?.email}
              </p>
            </div>

            {/* Status steps */}
            <div className="flex items-center">
              {STEPS.map((step, idx) => (
                <div key={idx} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-2 flex-none mx-auto">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
                      ${step.done
                        ? "bg-amber-500 border-amber-400 shadow-lg shadow-amber-500/30"
                        : idx === 1
                          ? "bg-white/10 border-amber-400/60 animate-pulse"
                          : "bg-white/5 border-white/20"
                      }`}
                    >
                      <step.icon className={`w-5 h-5 ${step.done ? "text-white" : idx === 1 ? "text-amber-300" : "text-white/30"}`} />
                    </div>
                    <span className={`text-center text-[10px] leading-tight ${step.done ? "text-amber-300" : idx === 1 ? "text-white/80" : "text-white/30"}`}>
                      {step.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={`h-px flex-1 mb-5 ${idx === 0 ? "bg-amber-400/60" : "bg-white/15"}`} />
                  )}
                </div>
              ))}
            </div>

            {/* Info card */}
            <div className="bg-white/8 rounded-2xl border border-white/15 p-4 space-y-2">
              <div className="flex items-start gap-3">
                <RefreshCw className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0 animate-spin" style={{ animationDuration: "3s" }} />
                <p className="text-white/80 text-xs leading-relaxed">
                  Tim admin kami sedang memverifikasi akun vendor Anda. Proses ini biasanya membutuhkan <span className="text-amber-300">1×24 jam</span>. Anda akan mendapat notifikasi via email setelah disetujui.
                </p>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <p className="text-white/60 text-xs">
                  Notifikasi dikirim ke: <span className="text-white/90">{userProfile?.email}</span>
                </p>
              </div>
            </div>

            {/* CTA: Chat CS */}
            <div className="space-y-3">
              <p className="text-center text-white/60 text-xs">
                Ingin proses lebih cepat? Hubungi CS kami langsung
              </p>

              {/* Quick WA button */}
              <button
                onClick={() => openWA()}
                className="w-full flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 active:scale-95 text-white py-3.5 rounded-2xl transition-all shadow-lg shadow-green-500/30 group"
              >
                {/* WhatsApp SVG icon */}
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.852L.054 23.5a.5.5 0 0 0 .614.614l5.78-1.515A11.944 11.944 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.931a9.908 9.908 0 0 1-5.034-1.372l-.361-.214-3.733.979.995-3.636-.235-.374A9.904 9.904 0 0 1 2.069 12C2.069 6.509 6.509 2.069 12 2.069S21.931 6.509 21.931 12 17.491 21.931 12 21.931z"/>
                </svg>
                <span className="text-sm">Chat CS — {CS_WHATSAPP}</span>
                <ArrowRight className="w-4 h-4 opacity-70 group-hover:translate-x-1 transition-transform" />
              </button>


            </div>

            {/* Logout */}
            <div className="text-center pt-1">
              <button
                onClick={logout}
                className="text-white/40 hover:text-white/70 text-xs transition underline underline-offset-2"
              >
                Keluar dari akun ini
              </button>
            </div>
          </div>
        </div>

        {/* Phone hint */}
        <div className="text-center mt-4 flex items-center justify-center gap-2 text-white/40 text-xs">
          <Phone className="w-3.5 h-3.5" />
          CS tersedia Senin–Sabtu, 08.00–20.00 WIB
        </div>
      </div>

      {/* ── Chat Modal ── */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setChatOpen(false)}>
          <div
            className="w-full max-w-md bg-[#1a1a2e] rounded-3xl shadow-2xl overflow-hidden border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Chat header */}
            <div className="bg-green-600 px-5 py-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-400/30 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.852L.054 23.5a.5.5 0 0 0 .614.614l5.78-1.515A11.944 11.944 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.931a9.908 9.908 0 0 1-5.034-1.372l-.361-.214-3.733.979.995-3.636-.235-.374A9.904 9.904 0 0 1 2.069 12C2.069 6.509 6.509 2.069 12 2.069S21.931 6.509 21.931 12 17.491 21.931 12 21.931z"/>
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-white text-sm">CS Indonesia Luxe</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-green-300 animate-pulse" />
                  <span className="text-green-200 text-xs">Online</span>
                </div>
              </div>
              <button onClick={() => setChatOpen(false)} className="text-white/60 hover:text-white text-xl leading-none">✕</button>
            </div>

            {/* Chat bubble preview */}
            <div className="px-5 py-4 bg-[#0d1117]/80 space-y-3">
              {/* Received bubble */}
              <div className="flex gap-2 items-end">
                <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-xs flex-shrink-0">CS</div>
                <div className="bg-white/10 rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-[80%]">
                  <p className="text-white/90 text-xs leading-relaxed">
                    Halo! Selamat datang di Indonesia Luxe. Ada yang bisa kami bantu? 😊
                  </p>
                  <p className="text-white/30 text-[10px] mt-1 text-right">CS</p>
                </div>
              </div>

              {/* Template suggestion */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                <p className="text-amber-300 text-[10px] mb-1.5">💡 Template pesan cepat:</p>
                <p className="text-white/70 text-[10px] leading-relaxed">
                  "Halo Admin, saya {userProfile?.displayName} ({userProfile?.email}) ingin meminta percepatan verifikasi akun vendor saya. Terima kasih!"
                </p>
                <button
                  onClick={() => setChatMsg(`Halo Admin Indonesia Luxe, saya ${userProfile?.displayName} (${userProfile?.email}) ingin meminta percepatan verifikasi akun vendor saya. ID: ${userProfile?.uid?.slice(0,8)}... Terima kasih! 🙏`)}
                  className="mt-2 text-amber-400 text-[10px] underline underline-offset-2 hover:text-amber-300"
                >
                  Pakai template ini
                </button>
              </div>
            </div>

            {/* Input */}
            <div className="px-4 py-4 bg-[#1a1a2e] border-t border-white/10 flex gap-2 items-end">
              <textarea
                value={chatMsg}
                onChange={(e) => setChatMsg(e.target.value)}
                placeholder="Ketik pesan Anda..."
                rows={3}
                className="flex-1 bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-white text-xs placeholder-white/30 outline-none focus:ring-2 focus:ring-green-500/50 resize-none"
              />
              <button
                onClick={handleSendChat}
                disabled={!chatMsg.trim()}
                className="w-10 h-10 rounded-xl bg-green-500 hover:bg-green-600 disabled:opacity-40 flex items-center justify-center transition flex-shrink-0"
              >
                <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4 rotate-45">
                  <path d="M2 21L23 12 2 3v7l15 2-15 2v7z"/>
                </svg>
              </button>
            </div>
            <p className="text-center text-white/30 text-[10px] pb-3">
              Pesan akan dikirim via WhatsApp ke {CS_WHATSAPP}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}