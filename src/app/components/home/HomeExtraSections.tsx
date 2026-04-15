import React from "react";
import { Link } from "react-router";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { useLanguage } from "../../context/LanguageContext";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Tag,
  Users,
  Smile,
  Gift,
  MapPinned,
  ShieldCheck,
  SendHorizontal,
  ArrowRight,
  Percent,
  Calendar,
  UserPlus,
} from "lucide-react";

const PROMO_CARDS = [
  {
    id: "new-user",
    titleKey: "home.promoNewUser",
    descKey: "home.promoNewUserDesc",
    gradient: "from-amber-500 via-orange-500 to-rose-500",
    discount: "20%",
    icon: UserPlus,
    image: "https://images.unsplash.com/photo-1653959747793-c7c3775665f0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0cm9waWNhbCUyMGJlYWNoJTIwcGFyYWRpc2UlMjBhZXJpYWwlMjBkcm9uZXxlbnwxfHx8fDE3NzIwNDc1Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080",
  },
  {
    id: "weekend",
    titleKey: "home.promoWeekend",
    descKey: "home.promoWeekendDesc",
    gradient: "from-emerald-500 via-teal-500 to-cyan-500",
    discount: "15%",
    icon: Calendar,
    image: "https://images.unsplash.com/photo-1771849316083-cdcb9d07f40b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3ZWVrZW5kJTIwbW91bnRhaW4lMjByZXRyZWF0JTIwY2FiaW4lMjBjb3p5fGVufDF8fHx8MTc3MjA0NzU4MHww&ixlib=rb-4.1.0&q=80&w=1080",
  },
  {
    id: "group",
    titleKey: "home.promoGroup",
    descKey: "home.promoGroupDesc",
    gradient: "from-violet-500 via-purple-500 to-fuchsia-500",
    discount: "25%",
    icon: Users,
    image: "https://images.unsplash.com/photo-1769175053179-09b2f117becd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxncm91cCUyMGZyaWVuZHMlMjBhZHZlbnR1cmUlMjBoa2lubmluJTIwcm90cGljYWx8ZW58MXx8fHwxNzcyMDQ1NzU4MHww&ixlib=rb-4.1.0&q=80&w=1080",
  },
];

const DESTINATIONS = [
  { name: "Jakarta", count: 85, image: "https://images.unsplash.com/photo-1680244116826-467f252cf503?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxKYWthcnRhJTIwY2l0eSUyMHNreWxpbmUlMjBJbmRvbmVzaWF8ZW58MXx8fHwxNzcyMDQ1MjI1fDA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Bali", count: 210, image: "https://images.unsplash.com/photo-1680188700328-a320f3698474?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdGVtcGxlJTIwdHJvcGljYWwlMjBJbmRvbmVzaWF8ZW58MXx8fHwxNzcyMDQ1MjI2fDA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Yogyakarta", count: 120, image: "https://images.unsplash.com/photo-1702437595734-61abad4b3e11?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxZb2d5YWthcnRhJTIwQm9yb2J1ZHVyJTIwdGVtcGxlfGVufDF8fHx8MTc3MjAwNjU5NXww&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Lombok", count: 75, image: "https://images.unsplash.com/photo-1685975875980-f19fbd4d36a6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMb21ib2slMjBiZWFjaCUyMHR1cnF1b2lzZSUyMHdhdGVyfGVufDF8fHx8MTc3MjAwNjU5Nnww&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Raja Ampat", count: 45, image: "https://images.unsplash.com/photo-1730388403087-489789e11952?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBpc2xhbmRzJTIwYWVyaWFsfGVufDF8fHx8MTc3MjA0NTIyN3ww&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Labuan Bajo", count: 65, image: "https://images.unsplash.com/photo-1619880938844-30735d3ea768?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMYWJ1YW4lMjBCYWpvJTIwS29tb2RvJTIwSW5kb25lc2lhfGVufDF8fHx8MTc3MjA0NTIyOHww&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Malang", count: 55, image: "https://images.unsplash.com/photo-1634263987584-2a95a67f7dc2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNYWxhbmclMjBFYXN0JTIwSmF2YSUyMEluZG9uZXNpYXxlbnwxfHx8fDE3NzIwNDUyMjh8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Bandung", count: 90, image: "https://images.unsplash.com/photo-1730080783427-be87be437db3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYW5kdW5nJTIwdGVhJTIwcGxhbnRhdGlvbiUyMGhpbGxzfGVufDF8fHx8MTc3MjA0NTIyOXww&ixlib=rb-4.1.0&q=80&w=1080" },
];

const TRAVELER_CARDS = [
  {
    titleKey: "home.travelerCard1Title",
    descKey: "home.travelerCard1Desc",
    image: "https://images.unsplash.com/photo-1759441876688-e327085efe83?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0cm9waWNhbCUyMGJlYWNoJTIwcmVzb3J0JTIwdmFjYXRpb24lMjBwcm9tb3xlbnwxfHx8fDE3NzIwNDUyMjl8MA&ixlib=rb-4.1.0&q=80&w=1080",
    color: "from-amber-600/80 to-amber-900/80",
    link: "/search?category=Open+Trip",
  },
  {
    titleKey: "home.travelerCard2Title",
    descKey: "home.travelerCard2Desc",
    image: "https://images.unsplash.com/photo-1762717563092-bb36a6112716?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbm9ya2VsaW5nJTIwZGl2aW5nJTIwY29yYWwlMjByZWVmfGVufDF8fHx8MTc3MjA0NTIzMHww&ixlib=rb-4.1.0&q=80&w=1080",
    color: "from-sky-600/80 to-sky-900/80",
    link: "/search?q=bali",
  },
  {
    titleKey: "home.travelerCard3Title",
    descKey: "home.travelerCard3Desc",
    image: "https://images.unsplash.com/photo-1619880938844-30735d3ea768?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMYWJ1YW4lMjBCYWpvJTIwS29tb2RvJTIwSW5kb25lc2lhfGVufDF8fHx8MTc3MjA0NTIyOHww&ixlib=rb-4.1.0&q=80&w=1080",
    color: "from-emerald-600/80 to-emerald-900/80",
    link: "/search?q=labuan+bajo",
  },
];

const EXPLORE_TAGS = [
  "Gunung Batur", "Nusa Penida", "Waterborn Bali", "Ubud", "Likupang",
  "Banyuwangi", "Pantai Seminyak", "Canggu", "Nusa Lembongan", "Jimbaran",
  "Gilimanuk", "Nusa Dua", "Sanur", "Pura Ulun Danu", "Kuta",
  "Alam Hutan Bali", "Legian", "Elephant Cave", "Pura Tirto Empul", "Bali Bird Park",
];

export function HomeExtraSections() {
  const { t } = useLanguage();
  const destRef = React.useRef<HTMLDivElement>(null);

  const scrollDest = (dir: "left" | "right") => {
    if (!destRef.current) return;
    const amount = 300;
    destRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  return (
    <>
      {/* Promo Section — Redesigned */}
      <section id="promo-section" className="py-12 md:py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl text-gray-900 mb-1">{t("home.promoTitle")}</h2>
              <p className="text-gray-500 text-sm">{t("home.promoSubtitle") !== "home.promoSubtitle" ? t("home.promoSubtitle") : "Jangan lewatkan penawaran terbaik dari kami"}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {PROMO_CARDS.map((promo, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                viewport={{ once: true }}
              >
                <Link to={`/promo/${promo.id}`} className="group block">
                  <div className="relative rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-shadow duration-300 aspect-[16/9] md:aspect-[4/3]">
                    {/* Background Image */}
                    <ImageWithFallback
                      src={promo.image}
                      alt={t(promo.titleKey)}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    {/* Gradient Overlay */}
                    <div className={`absolute inset-0 bg-gradient-to-t ${promo.gradient} opacity-80`} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                    {/* Content */}
                    <div className="absolute inset-0 p-5 md:p-6 flex flex-col justify-between">
                      {/* Top: Discount Badge */}
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 bg-white/25 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full border border-white/20">
                          <Percent className="w-3 h-3" />
                          {t("home.promoDiscount")} {promo.discount}
                        </span>
                        <div className="w-10 h-10 bg-white/15 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20">
                          <promo.icon className="w-5 h-5 text-white" />
                        </div>
                      </div>

                      {/* Bottom: Title + Desc + CTA */}
                      <div>
                        <h3 className="text-white text-lg md:text-xl mb-1 drop-shadow-md">{t(promo.titleKey)}</h3>
                        <p className="text-white/85 text-sm mb-3 line-clamp-2">{t(promo.descKey)}</p>
                        <span className="inline-flex items-center gap-1.5 text-white text-xs bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white/20 group-hover:bg-white/30 transition">
                          {t("home.promoClaimBtn") !== "home.promoClaimBtn" ? t("home.promoClaimBtn") : "Klaim Sekarang"}
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Destinations Section */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl md:text-3xl text-gray-900">{t("home.destTitle")}</h2>
            <div className="hidden md:flex items-center gap-2">
              <button onClick={() => scrollDest("left")} className="p-2 rounded-full border border-gray-300 hover:bg-gray-100 transition">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => scrollDest("right")} className="p-2 rounded-full border border-gray-300 hover:bg-gray-100 transition">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div
            ref={destRef}
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {DESTINATIONS.map((dest, i) => (
              <motion.div
                key={dest.name}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
                className="shrink-0"
              >
                <Link
                  to={`/search?q=${encodeURIComponent(dest.name)}`}
                  className="group block"
                >
                  <div className="relative w-36 md:w-44 aspect-[3/4] rounded-2xl overflow-hidden">
                    <ImageWithFallback
                      src={dest.image}
                      alt={dest.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <h3 className="text-white text-sm md:text-base">{dest.name}</h3>
                      <p className="text-white/70 text-xs">{dest.count} {t("home.destActivities")}</p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 px-6 py-2.5 border border-gray-300 rounded-full text-gray-700 hover:bg-gray-50 transition text-sm"
            >
              {t("home.viewAll")}
            </Link>
          </div>
        </div>
      </section>

      {/* Activities for Travelers */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl text-gray-900 mb-6">{t("home.travelerTitle")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TRAVELER_CARDS.map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Link to={card.link} className="group block">
                  <div className="relative rounded-2xl overflow-hidden aspect-[4/3]">
                    <ImageWithFallback
                      src={card.image}
                      alt={t(card.titleKey)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t ${card.color}`} />
                    <div className="absolute inset-0 p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-white text-lg mb-1 line-clamp-2">{t(card.titleKey)}</h3>
                        <p className="text-white/70 text-sm line-clamp-2">{t(card.descKey)}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 bg-white text-gray-800 text-xs px-4 py-2 rounded-lg w-fit hover:bg-gray-100 transition">
                        {t("home.travelerViewBtn")}
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Info / App Download Banner — Redesigned for Mobile */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-3xl overflow-hidden"
          >
            {/* Desktop layout */}
            <div className="hidden md:grid md:grid-cols-2">
              <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 p-10 lg:p-12 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full mb-4 w-fit">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t("home.infoTitle")}
                </div>
                <h3 className="text-3xl text-white mb-3">{t("home.infoAppTitle")}</h3>
                <p className="text-white/85 mb-8 max-w-md">{t("home.infoAppDesc")}</p>
                <div>
                  <p className="text-white/90 text-sm mb-3">{t("home.infoEmailLabel")}</p>
                  <div className="flex gap-2 max-w-sm">
                    <input
                      type="email"
                      placeholder={t("home.infoEmailPlaceholder")}
                      className="flex-1 px-4 py-3 rounded-xl text-sm outline-none bg-white/95 text-gray-800 placeholder:text-gray-400 shadow-lg"
                    />
                    <button className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-3 rounded-xl text-sm transition flex items-center gap-2 shadow-lg">
                      {t("home.infoEmailBtn")} <SendHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="relative min-h-[320px]">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1758365817075-b40399f2f8f2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmYW1pbHklMjB2YWNhdGlvbiUyMHRyb3BpY2FsJTIwdHJhdmVsfGVufDF8fHx8MTc3MjA0NTIzMHww&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Travel"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-rose-500/50 to-transparent" />
              </div>
            </div>

            {/* Mobile layout — cleaner, properly sized */}
            <div className="md:hidden bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 p-6">
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full mb-4">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t("home.infoTitle")}
                </div>
                <h3 className="text-xl text-white mb-2">{t("home.infoAppTitle")}</h3>
                <p className="text-white/85 text-sm max-w-xs mx-auto">{t("home.infoAppDesc")}</p>
              </div>
              <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 border border-white/20">
                <p className="text-white/90 text-xs mb-2 text-center">{t("home.infoEmailLabel")}</p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    placeholder="Email"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-sm outline-none bg-white/95 text-gray-800 placeholder:text-gray-400"
                  />
                  <button className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2.5 rounded-xl text-sm transition flex items-center gap-1.5 shrink-0">
                    {t("home.infoEmailBtn")} <SendHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl text-gray-900 mb-8 text-center">{t("home.benefitTitle")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[
              { icon: Smile, titleKey: "home.benefit1Title", descKey: "home.benefit1Desc" },
              { icon: Gift, titleKey: "home.benefit2Title", descKey: "home.benefit2Desc" },
              { icon: MapPinned, titleKey: "home.benefit3Title", descKey: "home.benefit3Desc" },
              { icon: ShieldCheck, titleKey: "home.benefit4Title", descKey: "home.benefit4Desc" },
            ].map((b, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="text-center p-4 md:p-6"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 md:w-14 md:h-14 bg-amber-100 text-amber-600 rounded-2xl mb-3 md:mb-4">
                  <b.icon className="w-6 h-6 md:w-7 md:h-7" />
                </div>
                <h3 className="text-gray-900 text-sm md:text-base mb-1 md:mb-2">{t(b.titleKey)}</h3>
                <p className="text-gray-500 text-xs md:text-sm">{t(b.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Explore Tags Section */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl text-gray-900 mb-2">{t("home.exploreTitle")}</h2>
          <p className="text-gray-500 mb-6">{t("home.explorePopular")}</p>
          <div className="flex flex-wrap gap-2">
            {EXPLORE_TAGS.map((tag) => (
              <Link
                key={tag}
                to={`/search?q=${encodeURIComponent(tag)}`}
                className="px-4 py-2 border border-gray-200 rounded-full text-sm text-gray-600 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700 transition"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}