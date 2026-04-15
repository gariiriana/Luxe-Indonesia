import React from "react";
import { Link } from "react-router";
import { useLanguage } from "../../context/LanguageContext";
import logo from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import { Phone, Mail, MapPin, Instagram, Facebook, MessageCircle } from "lucide-react";

export function Footer() {
  const { t } = useLanguage();
  const whatsappLink = "https://wa.me/6287711172386";

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src={logo} alt="Indonesia Luxe" className="h-16 w-auto brightness-200" />
              <span className="tracking-widest text-amber-400" style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', letterSpacing: '0.15em' }}>INDONESIA LUXE</span>
            </div>
            <p className="text-gray-400 text-sm">
              {t("footer.tagline")}
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-amber-400 mb-4">{t("footer.activities")}</h3>
            <div className="space-y-2">
              {["Open Trip", "Private Tour", "Hiking / Camping", "Rafting", "Snorkeling / Diving", "Jeep Adventure", "Local Experience"].map((cat) => (
                <Link
                  key={cat}
                  to={`/search?category=${encodeURIComponent(cat)}`}
                  className="block text-gray-400 hover:text-amber-400 text-sm transition"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>

          {/* Info */}
          <div>
            <h3 className="text-amber-400 mb-4">{t("footer.information")}</h3>
            <div className="space-y-2">
              <Link to="/search" className="block text-gray-400 hover:text-amber-400 text-sm transition">
                {t("footer.searchTour")}
              </Link>
              <Link to="/login" className="block text-gray-400 hover:text-amber-400 text-sm transition">
                {t("footer.loginAccount")}
              </Link>
              <Link to="/register" className="block text-gray-400 hover:text-amber-400 text-sm transition">
                {t("footer.registerVendor")}
              </Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-amber-400 mb-4">{t("footer.contactUs")}</h3>
            <div className="space-y-3">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-gray-400 hover:text-green-400 text-sm transition"
              >
                <MessageCircle className="w-4 h-4" /> +62 877-1117-2386
              </a>
              <a
                href="mailto:partners@indonesialuxetravel.com"
                className="flex items-center gap-2 text-gray-400 hover:text-amber-400 text-sm transition"
              >
                <Mail className="w-4 h-4" /> partners@indonesialuxetravel.com
              </a>
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <MapPin className="w-4 h-4" /> Jakarta, Indonesia
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <a href="#" className="text-gray-400 hover:text-amber-400 transition">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-amber-400 transition">
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-green-400 transition"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-500 text-sm">
          &copy; 2026 {t("footer.copyright")}
        </div>
      </div>
    </footer>
  );
}
