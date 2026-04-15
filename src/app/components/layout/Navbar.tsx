import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useLanguage, Language } from "../../context/LanguageContext";
import logo from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import {
  ShoppingCart,
  User,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Package,
  ChevronDown,
} from "lucide-react";

// Inline SVG Flag components for consistent rendering
function IndonesiaFlag({ className = "w-5 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={className} aria-label="Indonesia">
      <rect width="20" height="7" fill="#CE1126" rx="1" />
      <rect y="7" width="20" height="7" fill="#FFFFFF" rx="1" />
      <rect width="20" height="14" rx="1.5" fill="none" stroke="#e5e7eb" strokeWidth="0.5" />
    </svg>
  );
}

function UKFlag({ className = "w-5 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={className} aria-label="United Kingdom">
      <rect width="20" height="14" fill="#012169" rx="1.5" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#C8102E" strokeWidth="1.5" />
      <path d="M10 0V14M0 7H20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M10 0V14M0 7H20" stroke="#C8102E" strokeWidth="2.5" />
    </svg>
  );
}

const FLAG_COMPONENTS: Record<Language, React.FC<{ className?: string }>> = {
  id: IndonesiaFlag,
  en: UKFlag,
};

// ─── Logout Confirm Modal ──────────────────────────────────────────────────────
function LogoutConfirmModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <LogOut className="w-6 h-6 text-red-500" />
        </div>
        <h3 className="text-center text-gray-900 mb-1">Keluar dari akun?</h3>
        <p className="text-center text-sm text-gray-500 mb-6">Kamu akan keluar dari sesi ini.</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition text-sm"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white transition text-sm"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const { currentUser, userProfile, logout } = useAuth();
  const { itemCount } = useCart();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (mobileProfileRef.current && !mobileProfileRef.current.contains(e.target as Node)) {
        setMobileProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/");
    setProfileOpen(false);
    setShowLogoutConfirm(false);
  };

  const categories = [
    "Open Trip",
    "Private Tour",
    "Hiking / Camping",
    "Rafting",
    "Snorkeling / Diving",
    "Jeep Adventure",
    "Local Experience",
  ];

  const languages: { code: Language; label: string; shortCode: string }[] = [
    { code: "id", label: "Indonesia", shortCode: "ID" },
    { code: "en", label: "English", shortCode: "GB" },
  ];

  const currentLang = languages.find((l) => l.code === lang) || languages[0];
  const CurrentFlag = FLAG_COMPONENTS[currentLang.code];

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left side: Mobile hamburger + Logo */}
          <div className="flex items-center gap-1">
            {/* Hamburger for regular users */}
            {(!currentUser || (userProfile?.role !== "vendor" && userProfile?.role !== "admin")) && (
              <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            )}
            {/* Hamburger for vendor/admin — triggers vendor sidebar via custom event */}
            {currentUser && (userProfile?.role === "vendor" || userProfile?.role === "admin") && (
              <button
                className="lg:hidden p-2"
                onClick={() => window.dispatchEvent(new CustomEvent("toggle-vendor-sidebar"))}
              >
                <Menu className="w-6 h-6" />
              </button>
            )}
            <Link to="/" className="flex items-center gap-3">
              <img src={logo} alt="Indonesia Luxe" className="h-14 w-auto" />
              <span className="hidden sm:block tracking-widest" style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.15rem', color: '#b8860b', letterSpacing: '0.15em' }}>INDONESIA LUXE</span>
            </Link>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <div ref={langRef} className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-2 md:px-3 py-1.5 hover:bg-gray-50 rounded-lg transition text-sm text-gray-600 border border-gray-200"
              >
                <CurrentFlag className="w-5 h-3.5 rounded-[2px] shadow-sm" />
                <span className="hidden md:inline text-gray-500 text-xs">{currentLang.shortCode}</span>
                <span className="hidden md:inline">{currentLang.label}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-1.5 bg-white shadow-xl rounded-xl py-1.5 min-w-[180px] z-50 border border-gray-100">
                  {languages.map((l) => {
                    const FlagComp = FLAG_COMPONENTS[l.code];
                    return (
                      <button
                        key={l.code}
                        onClick={() => {
                          setLang(l.code);
                          setLangOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition ${
                          lang === l.code
                            ? "bg-amber-50 text-amber-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <FlagComp className="w-6 h-4 rounded-[2px] shadow-sm" />
                        <span className="text-xs text-gray-400">{l.shortCode}</span>
                        <span>{l.label}</span>
                        {lang === l.code && (
                          <span className="ml-auto text-amber-500">✓</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart — hidden for vendor/admin */}
            {userProfile?.role !== "vendor" && userProfile?.role !== "admin" && (
              <Link to="/cart" id="navbar-cart-icon" className="relative p-2 hover:bg-amber-50 rounded-full transition">
                <ShoppingCart className="w-5 h-5 text-gray-700" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </Link>
            )}

            {/* Mobile Profile Icon — dropdown like desktop */}
            {currentUser && userProfile ? (
              <div ref={mobileProfileRef} className="relative md:hidden">
                <button
                  onClick={() => setMobileProfileOpen(!mobileProfileOpen)}
                  className="p-2 hover:bg-amber-50 rounded-full transition"
                >
                  {userProfile.role === "vendor" ? (
                    <User className="w-5 h-5 text-amber-700" />
                  ) : userProfile.photoURL ? (
                    <img src={userProfile.photoURL} alt="" className="w-7 h-7 rounded-full object-cover border border-amber-200" />
                  ) : (
                    <div className="w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center text-white text-xs">
                      {userProfile.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>
                {mobileProfileOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white shadow-lg rounded-lg py-2 min-w-[200px] z-50 border border-gray-100">
                    <div className="px-4 py-2 border-b">
                      <p className="text-sm text-gray-900 truncate">{userProfile.displayName}</p>
                      <p className="text-xs text-gray-500 truncate">{userProfile.email}</p>
                      <span className="inline-block mt-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full capitalize">
                        {userProfile.role}
                      </span>
                    </div>
                    {userProfile.role === "user" && (
                      <>
                        <Link
                          to="/profile"
                          onClick={() => setMobileProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <User className="w-4 h-4" /> My Profile
                        </Link>
                        <Link
                          to="/bookings"
                          onClick={() => setMobileProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <Package className="w-4 h-4" /> {t("nav.myBookings")}
                        </Link>
                      </>
                    )}
                    {userProfile.role === "vendor" && (
                      <>
                        <Link
                          to="/vendor"
                          onClick={() => setMobileProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <LayoutDashboard className="w-4 h-4" /> {t("nav.vendorDashboard")}
                        </Link>
                        <button
                          onClick={() => {
                            setMobileProfileOpen(false);
                            window.dispatchEvent(new CustomEvent("vendor-tab-change", { detail: "profile" }));
                          }}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm w-full text-left"
                        >
                          <User className="w-4 h-4" /> {t("vendor.tabProfile")}
                        </button>
                      </>
                    )}
                    {userProfile.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                      >
                        <LayoutDashboard className="w-4 h-4" /> {t("nav.adminDashboard")}
                      </Link>
                    )}
                    <button
                      onClick={() => { setMobileProfileOpen(false); setShowLogoutConfirm(true); }}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 w-full text-left text-sm"
                    >
                      <LogOut className="w-4 h-4" /> {t("nav.logout")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="md:hidden p-2 hover:bg-amber-50 rounded-full transition"
              >
                <User className="w-5 h-5 text-gray-700" />
              </Link>
            )}

            {/* Desktop Profile Dropdown */}
            {currentUser && userProfile ? (
              <div ref={profileRef} className="relative hidden md:block">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-2 hover:bg-amber-50 rounded-full transition"
                >
                  {userProfile.role === "vendor" ? (
                    <User className="w-5 h-5 text-amber-700" />
                  ) : userProfile.photoURL ? (
                    <img src={userProfile.photoURL} alt="" className="w-8 h-8 rounded-full object-cover border border-amber-200" />
                  ) : (
                    <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center text-white">
                      {userProfile.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>
                {profileOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white shadow-lg rounded-lg py-2 min-w-[200px] z-50 border border-gray-100">
                    <div className="px-4 py-2 border-b">
                      <p className="text-sm text-gray-900 truncate">{userProfile.displayName}</p>
                      <p className="text-xs text-gray-500 truncate">{userProfile.email}</p>
                      <span className="inline-block mt-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full capitalize">
                        {userProfile.role}
                      </span>
                    </div>
                    {userProfile.role === "user" && (
                      <>
                        <Link
                          to="/profile"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <User className="w-4 h-4" /> My Profile
                        </Link>
                        <Link
                          to="/bookings"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <Package className="w-4 h-4" /> {t("nav.myBookings")}
                        </Link>
                      </>
                    )}
                    {userProfile.role === "vendor" && (
                      <>
                        <Link
                          to="/vendor"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm"
                        >
                          <LayoutDashboard className="w-4 h-4" /> {t("nav.vendorDashboard")}
                        </Link>
                        <button
                          onClick={() => {
                            setProfileOpen(false);
                            window.dispatchEvent(new CustomEvent("vendor-tab-change", { detail: "profile" }));
                          }}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700 text-sm w-full text-left"
                        >
                          <User className="w-4 h-4" /> {t("vendor.tabProfile")}
                        </button>
                      </>
                    )}
                    {userProfile.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-amber-50 text-gray-700"
                      >
                        <LayoutDashboard className="w-4 h-4" /> {t("nav.adminDashboard")}
                      </Link>
                    )}
                    <button
                      onClick={() => { setProfileOpen(false); setShowLogoutConfirm(true); }}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 w-full text-left"
                    >
                      <LogOut className="w-4 h-4" /> {t("nav.logout")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-amber-600 border border-amber-600 rounded-lg hover:bg-amber-50 transition"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition"
                >
                  {t("nav.register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 top-16 bg-white z-50 overflow-y-auto">
          <div className="px-4 py-3 space-y-2">
            {currentUser ? (
              <div className="border-b pb-4 mb-3">
                {/* User info */}
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-amber-500 rounded-full flex items-center justify-center text-white shrink-0">
                    {(userProfile?.displayName || currentUser.email || "U").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-gray-900 truncate">{userProfile?.displayName || currentUser.email?.split("@")[0]}</p>
                    <p className="text-xs text-gray-500 truncate">{userProfile?.email || currentUser.email}</p>
                    {userProfile?.role && (
                      <span className="inline-block mt-0.5 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full capitalize">
                        {userProfile.role}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            <Link to="/" onClick={() => setMenuOpen(false)} className="block py-2 text-gray-700">
              {t("nav.home")}
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/search?category=${encodeURIComponent(cat)}`}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-gray-600 pl-4"
              >
                {cat}
              </Link>
            ))}
            {!currentUser && (
              <div className="border-t pt-3 mt-3 space-y-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="block w-full text-center py-2.5 text-amber-600 border border-amber-600 rounded-lg hover:bg-amber-50 transition">
                  {t("nav.login")}
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="block w-full text-center py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition">
                  {t("nav.register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {showLogoutConfirm && (
        <LogoutConfirmModal
          onConfirm={handleLogout}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}
    </nav>
  );
}