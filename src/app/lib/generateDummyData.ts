/**
 * Dummy Data Generator — Indonesia Luxe Travel (Vendor)
 * Menghasilkan: 6 paket tour, 8 booking order, 12 review
 * Menyimpan ke Firestore + localStorage sebagai fallback
 */
import { collection, addDoc } from "firebase/firestore";
import { db } from "./firebase";

// ─── Images pool (dari Unsplash yang sudah terdokumentasi) ─────────────────
const IMGS = {
  komodo: [
    "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?w=1080&q=80",
    "https://images.unsplash.com/photo-1724227106989-b862915c9514?w=1080&q=80",
    "https://images.unsplash.com/photo-1580844946486-f08607088f08?w=1080&q=80",
  ],
  bali: [
    "https://images.unsplash.com/photo-1554689021-c9e70753d301?w=1080&q=80",
    "https://images.unsplash.com/photo-1720728659932-0233fb9b6616?w=1080&q=80",
    "https://images.unsplash.com/photo-1559628233-100c798642d4?w=1080&q=80",
  ],
  bromo: [
    "https://images.unsplash.com/photo-1620339478629-7f0a3fac877d?w=1080&q=80",
    "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?w=1080&q=80",
    "https://images.unsplash.com/photo-1722080768101-67d7e9a4d6b5?w=1080&q=80",
  ],
  rajaAmpat: [
    "https://images.unsplash.com/photo-1730388403087-489789e11952?w=1080&q=80",
    "https://images.unsplash.com/photo-1746211516723-c4cd447ec665?w=1080&q=80",
    "https://images.unsplash.com/photo-1619880938844-30735d3ea768?w=1080&q=80",
  ],
  rafting: [
    "https://images.unsplash.com/photo-1643215721864-cd4c354ac298?w=1080&q=80",
    "https://images.unsplash.com/photo-1561271484-3a69b8e31344?w=1080&q=80",
    "https://images.unsplash.com/photo-1711024069413-d3b1bb99cfaf?w=1080&q=80",
  ],
  borobudur: [
    "https://images.unsplash.com/photo-1620549146396-9024d914cd99?w=1080&q=80",
    "https://images.unsplash.com/photo-1702437595734-61abad4b3e11?w=1080&q=80",
    "https://images.unsplash.com/photo-1559628233-e9287b161a30?w=1080&q=80",
  ],
};

// ─── Helper: random date dalam rentang hari ke belakang ───────────────────
function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}
function futureDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

// ─── Tour packages template ────────────────────────────────────────────────
export function buildDummyTours(vendorId: string, vendorName: string) {
  return [
    {
      title: "Ekspedisi Komodo Premium — 4 Hari 3 Malam",
      description:
        "Jelajahi keajaiban Pulau Komodo bersama pemandu berpengalaman. Saksikan komodo langsung di habitatnya, snorkeling di Pink Beach yang legendaris, dan nikmati sunset di atas katak tradisional Phinisi. Pengalaman tak terlupakan di salah satu UNESCO World Heritage.",
      category: "Open Trip",
      location: "Labuan Bajo, NTT",
      price: 3_500_000,
      duration: "4 Hari 3 Malam",
      maxParticipants: 12,
      images: IMGS.komodo,
      vendorId,
      vendorName,
      approved: true,
      packageType: "external",
      rating: 4.8,
      reviewCount: 24,
      highlights: [
        "Trekking melihat Komodo dragon liar",
        "Snorkeling di Pink Beach",
        "Sunset cruise di atas kapal Phinisi",
        "Kunjungi Pulau Padar yang ikonik",
        "Mancing di spot terbaik Flores",
      ],
      includes: [
        "Transportasi kapal Phinisi 2 dek",
        "Akomodasi kabin kapal (AC)",
        "3x makan sehari (masakan lokal & internasional)",
        "Ranger resmi Taman Nasional Komodo",
        "Perlengkapan snorkeling",
        "Air mineral unlimited",
      ],
      itinerary: [
        "Hari 1: Tiba Labuan Bajo, boarding kapal, snorkeling Pulau Kanawa",
        "Hari 2: Trekking Pulau Komodo, Pink Beach, sunset Padar",
        "Hari 3: Snorkeling Manta Point, Pulau Rinca, fishing",
        "Hari 4: Sunrise, city tour Labuan Bajo, check-out",
      ],
      tourStartDate: futureDays(14),
      tourEndDate: futureDays(17),
      createdAt: daysAgo(30),
    },
    {
      title: "Bali Ubud Private Luxury — 3 Hari 2 Malam",
      description:
        "Rasakan Bali dari sudut yang berbeda — nikmati villa pribadi di tengah sawah Tegallalang, workshop memasak kuliner Bali bersama chef lokal, dan upacara spiritual di Pura Tirta Empul. Paket eksklusif untuk pasangan atau keluarga kecil yang menginginkan ketenangan.",
      category: "Private Tour",
      location: "Ubud, Bali",
      price: 4_200_000,
      duration: "3 Hari 2 Malam",
      maxParticipants: 6,
      images: IMGS.bali,
      vendorId,
      vendorName,
      approved: true,
      packageType: "external",
      rating: 4.9,
      reviewCount: 31,
      highlights: [
        "Villa sawah eksklusif (private pool)",
        "Bali cooking class with local chef",
        "Upacara melukat di Tirta Empul",
        "Sunrise di Tegallalang Rice Terrace",
        "Kunjungi Ubud Art Market & Museum Blanco",
      ],
      includes: [
        "2 malam villa private pool",
        "Driver & guide pribadi selama tour",
        "Sarapan & makan siang",
        "Bahan-bahan cooking class",
        "Tiket masuk semua objek wisata",
        "Canang sari & perlengkapan upacara",
      ],
      itinerary: [
        "Hari 1: Arrival, check-in villa, spa treatment, sunset dinner",
        "Hari 2: Sunrise Tegallalang, cooking class, Tirta Empul ceremony",
        "Hari 3: Ubud Market, museum, departure transfer",
      ],
      tourStartDate: futureDays(7),
      tourEndDate: futureDays(9),
      createdAt: daysAgo(45),
    },
    {
      title: "Bromo Tengger Semeru — Sunrise Jeep Adventure",
      description:
        "Saksikan matahari terbit paling dramatis di Indonesia dari Penanjakan 1. Jeep 4WD melintasi lautan pasir vulkanik, mendaki kawah aktif Bromo, dan menikmati panorama Semeru yang megah. Pengalaman terbaik untuk pecinta alam dan fotografi.",
      category: "Jeep Adventure",
      location: "Malang, Jawa Timur",
      price: 1_850_000,
      duration: "2 Hari 1 Malam",
      maxParticipants: 16,
      images: IMGS.bromo,
      vendorId,
      vendorName,
      approved: true,
      packageType: "external",
      rating: 4.7,
      reviewCount: 58,
      highlights: [
        "Sunrise spektakuler di Penanjakan 1",
        "Jeep 4WD melintasi lautan pasir",
        "Trekking kawah aktif Gunung Bromo",
        "Savana Teletubbies yang hijau",
        "Air Terjun Madakaripura (bonus)",
      ],
      includes: [
        "Jeep 4WD per 4-5 orang",
        "1 malam penginapan Cemoro Lawang",
        "Sarapan",
        "Guide lokal berpengalaman",
        "Masker & syal (perlindungan abu)",
        "Biaya masuk TNBTS",
      ],
      itinerary: [
        "Hari 1: Malang → Cemoro Lawang, check-in, makan malam",
        "Hari 2: 03.00 berangkat sunrise, Penanjakan, lautan pasir, kawah Bromo, Madakaripura",
      ],
      tourStartDate: futureDays(21),
      tourEndDate: futureDays(22),
      createdAt: daysAgo(20),
    },
    {
      title: "Raja Ampat Diving Paradise — 5 Hari 4 Malam",
      description:
        "Menyelam di surganya bawah laut dunia — Raja Ampat. Dengan visibilitas air hingga 30 meter, temukan ribuan spesies ikan, karang biodiverse, dan manta ray yang melayang anggun. Paket full-board liveaboard dengan instruktur bersertifikat internasional.",
      category: "Snorkeling / Diving",
      location: "Raja Ampat, Papua Barat",
      price: 8_500_000,
      duration: "5 Hari 4 Malam",
      maxParticipants: 8,
      images: IMGS.rajaAmpat,
      vendorId,
      vendorName,
      approved: false,
      packageType: "external",
      rating: 0,
      reviewCount: 0,
      highlights: [
        "3-4 dive per hari di spot terbaik",
        "Manta ray encounter di Manta Sandy",
        "Kunjungi Piaynemo viewpoint",
        "Snorkeling Teluk Mayalibit",
        "Night dive untuk temukan cuttlefish",
      ],
      includes: [
        "4 malam liveaboard (kamar twin AC)",
        "Full board (3x makan + snack)",
        "10-14 fun dive termasuk equipment",
        "Instruktur bersertifikat PADI",
        "Transfers Sorong PP",
        "Marine park fee",
      ],
      itinerary: [
        "Hari 1: Sorong → boarding kapal, first dive orientation",
        "Hari 2-3: Full dive day — Manta Sandy, Cape Kri, Boo Rock",
        "Hari 4: Piaynemo, Wayag viewpoint, night dive",
        "Hari 5: Sunrise, last dive, return Sorong",
      ],
      tourStartDate: futureDays(30),
      tourEndDate: futureDays(34),
      createdAt: daysAgo(5),
    },
    {
      title: "Arung Jeram Ayung Bali — Full Day Adventure",
      description:
        "Tantang adrenalinmu di Sungai Ayung — sungai rafting terpopuler di Bali! Jeram kelas II-III sepanjang 9 km melewati hutan tropis, sawah terasering, dan tebing berukir. Cocok untuk pemula hingga yang berpengalaman. Harga sudah termasuk makan siang buffet.",
      category: "Rafting",
      location: "Ubud, Bali",
      price: 750_000,
      duration: "Full Day (±6 Jam)",
      maxParticipants: 20,
      images: IMGS.rafting,
      vendorId,
      vendorName,
      approved: true,
      packageType: "external",
      rating: 4.6,
      reviewCount: 87,
      highlights: [
        "Jeram kelas II-III sepanjang 9 km",
        "Pemandangan hutan & sawah terasering",
        "Briefing & pelatihan safety",
        "Makan siang buffet Bali",
        "Foto kenangan profesional",
      ],
      includes: [
        "Perlengkapan rafting lengkap (pelampung, helm, dayung)",
        "Pemandu berpengalaman 1:4 rasio",
        "Makan siang buffet",
        "Air mineral & buah segar",
        "Shower & locker room",
        "Asuransi perjalanan",
      ],
      itinerary: [
        "08.00: Jemput dari hotel area Ubud",
        "09.00: Briefing safety & gear fitting",
        "09.30: Start rafting di hulu Sungai Ayung",
        "12.00: Finish, mandi, makan siang",
        "14.00: Antar kembali ke hotel",
      ],
      tourStartDate: futureDays(3),
      tourEndDate: futureDays(3),
      createdAt: daysAgo(60),
    },
    {
      title: "Borobudur Sunrise & Prambanan — Jogja Cultural Tour",
      description:
        "Saksikan cahaya emas matahari terbit yang menerangi stupa Borobudur — momen yang masuk bucket list setiap wisatawan. Lanjutkan dengan tur Prambanan yang megah dan makan siang di restoran gudeg legendaris Jogja. Dipandu oleh ahli sejarah bersertifikat.",
      category: "Local Experience",
      location: "Yogyakarta, DIY",
      price: 980_000,
      duration: "1 Hari (±10 Jam)",
      maxParticipants: 15,
      images: IMGS.borobudur,
      vendorId,
      vendorName,
      approved: true,
      packageType: "external",
      rating: 4.8,
      reviewCount: 112,
      highlights: [
        "Sunrise eksklusif di puncak Borobudur",
        "Tur Candi Prambanan dengan guide sejarah",
        "Makan siang gudeg legendaris Bu Tjitro",
        "Kunjungi Keraton Yogyakarta",
        "Workshop batik tulis (opsional)",
      ],
      includes: [
        "Transportasi AC pribadi",
        "Tiket masuk Borobudur (sunrise slot)",
        "Tiket masuk Prambanan",
        "Pemandu sejarah bersertifikat",
        "Makan siang",
        "Air mineral & snack",
      ],
      itinerary: [
        "04.00: Pickup hotel, menuju Borobudur",
        "05.30: Sunrise di puncak Borobudur",
        "08.00: Sarapan di warung lokal",
        "09.30: Tur Prambanan",
        "12.30: Makan siang gudeg Bu Tjitro",
        "14.00: Keraton Yogyakarta",
        "16.00: Kembali ke hotel",
      ],
      tourStartDate: futureDays(5),
      tourEndDate: futureDays(5),
      createdAt: daysAgo(90),
    },
  ];
}

// ─── Dummy customers ───────────────────────────────────────────────────────
const DUMMY_CUSTOMERS = [
  { name: "Rizky Fadillah",    email: "rizky.fadillah@gmail.com",    phone: "081234567890" },
  { name: "Sari Dewi Pratiwi", email: "sari.dewi@yahoo.com",         phone: "082345678901" },
  { name: "Ahmad Maulana",     email: "ahmad.maulana@gmail.com",     phone: "083456789012" },
  { name: "Linda Kusuma",      email: "linda.kusuma@hotmail.com",    phone: "084567890123" },
  { name: "Budi Santoso",      email: "budi.santoso@gmail.com",      phone: "085678901234" },
  { name: "Nadia Rahayu",      email: "nadia.rahayu@gmail.com",      phone: "086789012345" },
  { name: "Dian Permata",      email: "dian.permata@outlook.com",    phone: "087890123456" },
  { name: "Fajar Nugroho",     email: "fajar.nugroho@gmail.com",     phone: "088901234567" },
];

// ─── Dummy order builder ───────────────────────────────────────────────────
export function buildDummyOrders(
  vendorId: string,
  vendorName: string,
  tours: Array<{ id: string; title: string; price: number }>
) {
  const statuses = ["confirmed", "pending", "confirmed", "confirmed", "pending", "rejected", "confirmed", "pending"];
  const orderStatuses = ["completed", "processing", "completed", "completed", "pending", "cancelled", "completed", "pending"];

  // Pool bukti pembayaran — foto mobile banking / transfer receipt (verified Unsplash)
  const PROOF_IMGS = [
    "https://images.unsplash.com/photo-1533234944761-2f5337579079?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
    "https://images.unsplash.com/photo-1654263736203-a289f57c0d82?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
    "https://images.unsplash.com/photo-1765226410758-9ae3d34cd791?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
    "https://images.unsplash.com/photo-1678693361607-2b7b66dce8f3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
    "https://images.unsplash.com/photo-1767449280971-46e438b1ce4a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
    "https://images.unsplash.com/photo-1630978625216-c0a82766911a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800",
  ];

  // Hanya order yang 'rejected' tidak punya bukti (simulasi customer kabur)
  const NO_PROOF_INDICES = new Set([5]);

  return DUMMY_CUSTOMERS.map((cust, i) => {
    const tour = tours[i % tours.length];
    const participants = [2, 4, 1, 3, 2, 5, 2, 3][i] ?? 2;
    const subtotal = tour.price * participants;
    const daysBack = [45, 30, 60, 15, 7, 90, 20, 3][i] ?? 10;
    const tourDate = new Date();
    tourDate.setDate(tourDate.getDate() + [0, 4, 1, 14, 2, -10, 0, 45][i]);

    return {
      isDummy: true,
      userName: cust.name,
      userEmail: cust.email,
      userPhone: cust.phone,
      userId: `dummy-user-${i + 1}`,
      items: [
        {
          tourId: tour.id,
          tourTitle: tour.title,
          vendorId,
          vendorName,
          price: tour.price,
          participants,
          date: tourDate.toISOString().split("T")[0],
          subtotal,
        },
      ],
      totalPrice: subtotal,
      paymentStatus: statuses[i],
      orderStatus: orderStatuses[i],
      paymentMethod: "Bank Transfer",
      bankName: ["Mandiri", "BCA", "BRI", "BNI", "Mandiri", "BCA", "BRI", "BNI"][i],
      paymentProof: NO_PROOF_INDICES.has(i) ? "" : PROOF_IMGS[i % PROOF_IMGS.length],
      notes: i % 3 === 0 ? "Mohon konfirmasi H-1 sebelum keberangkatan" : "",
      createdAt: daysAgo(daysBack),
    };
  });
}

// ─── Dummy reviews ────────────────────────────────────────────────────────
const REVIEW_TEMPLATES = [
  { rating: 5, comment: "Luar biasa! Salah satu pengalaman terbaik dalam hidup saya. Guide-nya sangat profesional dan ramah, pemandangannya memukau. Pasti akan balik lagi!", status: "approved" },
  { rating: 5, comment: "Paket tournya sangat worth it! Kapal Phinisi-nya bersih dan nyaman, makanannya enak-enak. Pink Beach beneran secantik di foto. Highly recommended!", status: "approved" },
  { rating: 4, comment: "Overall bagus, pemandunya informatif dan sabar. Jadwal agak padat tapi semua destinasi dikunjungi. Harga sebanding kualitas. Satu bintang dikurangi karena delay di awal.", status: "approved" },
  { rating: 5, comment: "Sunrise di Bromo dari Penanjakan — tidak ada kata yang cukup untuk mendeskripsikannya. Jeep-nya keren, guidenya lucu dan tahu banyak spot foto terbaik!", status: "pending" },
  { rating: 5, comment: "Raja Ampat benar-benar surga bawah laut! Manta ray-nya jinak banget, karang-nya masih pristine. Tim diving-nya super profesional dan sabar dengan pemula seperti saya.", status: "pending" },
  { rating: 4, comment: "Rafting-nya seru banget, jiwa muda banget! Arusnya lumayan bikin deg-degan tapi tetap aman. Makan siangnya enak. Recommended untuk keluarga yang ingin petualangan.", status: "approved" },
  { rating: 5, comment: "Sunrise Borobudur adalah momen yang akan saya ingat seumur hidup. Stupa yang diterangi cahaya emas pagi — magis! Guide-nya sangat berpengetahuan tentang sejarah.", status: "pending" },
  { rating: 3, comment: "Paketnya oke, tapi ada beberapa keterlambatan yang mengurangi waktu di lokasi. Komunikasi vendor bisa lebih baik. Tapi pemandangannya memang luar biasa.", status: "pending" },
  { rating: 5, comment: "Villa sawah-nya private dan romantis banget, perfect buat anniversary! Cooking class-nya sangat menyenangkan, belajar banyak tentang kuliner Bali. Terima kasih!", status: "approved" },
  { rating: 4, comment: "Pengalaman yang autentik dan tak terlupakan. Upacara melukat di Tirta Empul sangat sakral dan unik. Guide spiritual-nya sangat membantu dan respectful.", status: "approved" },
  { rating: 5, comment: "Paket terbaik yang pernah saya coba! Semua sesuai deskripsi, bahkan lebih baik. Tim-nya responsif dan helpful. Sudah rekomendasikan ke semua teman-teman!", status: "pending" },
  { rating: 4, comment: "Sangat menyenangkan! Anak-anak saya senang banget. Komodo dragon-nya besar dan menakutkan tapi seru. Guide sabar dan aman selalu di sisi kami.", status: "approved" },
];

export function buildDummyReviews(
  vendorId: string,
  tours: Array<{ id: string; title: string }>
) {
  return REVIEW_TEMPLATES.map((tmpl, i) => ({
    tourId: tours[i % tours.length].id,
    tourTitle: tours[i % tours.length].title,
    userId: `dummy-user-${(i % 8) + 1}`,
    userName: DUMMY_CUSTOMERS[i % 8].name,
    vendorId,
    rating: tmpl.rating,
    comment: tmpl.comment,
    status: tmpl.status as "pending" | "approved" | "rejected",
    createdAt: daysAgo([3, 7, 14, 5, 21, 30, 2, 45, 10, 8, 1, 60][i] ?? 10),
  }));
}

// ─── MAIN GENERATOR ───────────────────────────────────────────────────────
export interface GenerateResult {
  toursAdded: number;
  ordersAdded: number;
  reviewsAdded: number;
  errors: string[];
}

/**
 * Clear all dummy data for a specific vendor from localStorage
 */
export function clearDummyData(vendorId: string) {
  // Clear dummy orders
  try {
    const orders = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
    const cleaned = orders.filter((o: any) => !o.isDummy || !o.items?.some((i: any) => i.vendorId === vendorId));
    localStorage.setItem("iluxe_orders", JSON.stringify(cleaned));
  } catch {}

  // Clear dummy reviews
  try {
    const reviews = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]");
    const cleaned = reviews.filter((r: any) => r.vendorId !== vendorId || !r.userId?.startsWith("dummy-user-"));
    localStorage.setItem("iluxe_reviews", JSON.stringify(cleaned));
  } catch {}
}

export async function generateDummyData(
  vendorId: string,
  vendorName: string,
  existingTours?: Array<{ id: string; title: string; price: number }>,
  onProgress?: (step: string, pct: number) => void
): Promise<GenerateResult> {
  const result: GenerateResult = { toursAdded: 0, ordersAdded: 0, reviewsAdded: 0, errors: [] };

  // First clear any existing dummy orders/reviews for this vendor to avoid duplicates
  clearDummyData(vendorId);

  let savedTourIds: Array<{ id: string; title: string; price: number }> = [];

  // ── 1. Tours — skip if vendor already has tours ──
  if (existingTours && existingTours.length > 0) {
    onProgress?.("Tour sudah ada, skip pembuatan tour...", 10);
    savedTourIds = existingTours.slice(0, 6); // Use up to 6 existing tours
    result.toursAdded = 0; // No new tours added
  } else {
    onProgress?.("Membuat paket tour...", 10);
    const tourTemplates = buildDummyTours(vendorId, vendorName);

    let localTours: any[] = [];
    try { localTours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]"); } catch {}

    for (const [i, tourData] of tourTemplates.entries()) {
      onProgress?.(`Membuat tour ${i + 1}/${tourTemplates.length}...`, 10 + (i / tourTemplates.length) * 30);
      try {
        const docRef = await addDoc(collection(db, "tours"), tourData);
        savedTourIds.push({ id: docRef.id, title: tourData.title, price: tourData.price });
        localTours.push({ id: docRef.id, ...tourData });
        result.toursAdded++;
      } catch (e: any) {
        const localId = `dummy-tour-${Date.now()}-${i}`;
        savedTourIds.push({ id: localId, title: tourData.title, price: tourData.price });
        localTours.push({ id: localId, ...tourData });
        result.toursAdded++;
        result.errors.push(`Tour ${i + 1} localStorage fallback`);
      }
    }
    localStorage.setItem("iluxe_tours", JSON.stringify(localTours));
  }

  // ── 2. Orders ──
  onProgress?.("Membuat data booking...", 45);
  const orderTemplates = buildDummyOrders(vendorId, vendorName, savedTourIds);
  const localOrders: any[] = [];

  for (const [i, orderData] of orderTemplates.entries()) {
    onProgress?.(`Membuat order ${i + 1}/${orderTemplates.length}...`, 45 + (i / orderTemplates.length) * 30);
    try {
      const docRef = await addDoc(collection(db, "orders"), orderData);
      localOrders.push({ id: docRef.id, ...orderData });
      result.ordersAdded++;
    } catch (e: any) {
      const localId = `dummy-order-${Date.now()}-${i}`;
      localOrders.push({ id: localId, ...orderData });
      result.ordersAdded++;
      result.errors.push(`Order ${i + 1} localStorage fallback`);
    }
  }
  let existingOrders: any[] = [];
  try { existingOrders = JSON.parse(localStorage.getItem("iluxe_orders") || "[]"); } catch {}
  localStorage.setItem("iluxe_orders", JSON.stringify([...existingOrders, ...localOrders]));

  // ── 3. Reviews ──
  onProgress?.("Membuat data review...", 78);
  const reviewTemplates = buildDummyReviews(vendorId, savedTourIds);
  const localReviews: any[] = [];

  for (const [i, reviewData] of reviewTemplates.entries()) {
    onProgress?.(`Membuat review ${i + 1}/${reviewTemplates.length}...`, 78 + (i / reviewTemplates.length) * 18);
    try {
      const docRef = await addDoc(collection(db, "reviews"), reviewData);
      localReviews.push({ id: docRef.id, ...reviewData });
      result.reviewsAdded++;
    } catch (e: any) {
      const localId = `dummy-review-${Date.now()}-${i}`;
      localReviews.push({ id: localId, ...reviewData });
      result.reviewsAdded++;
      result.errors.push(`Review ${i + 1} localStorage fallback`);
    }
  }
  let existingReviews: any[] = [];
  try { existingReviews = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]"); } catch {}
  localStorage.setItem("iluxe_reviews", JSON.stringify([...existingReviews, ...localReviews]));

  onProgress?.("Selesai!", 100);
  return result;
}