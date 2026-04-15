import { collection, addDoc } from "firebase/firestore";
import { db } from "./firebase";
import { TourPackage } from "../pages/HomePage";

const IMGS = {
  bajoe: [
    "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?auto=format&fit=crop&q=80&w=1080", // Komodo hiking
    "https://images.unsplash.com/photo-1724227106989-b862915c9514?auto=format&fit=crop&q=80&w=1080", // Pink beach aerial
    "https://images.unsplash.com/photo-1580844946486-f08607088f08?auto=format&fit=crop&q=80&w=1080", // Komodo dragon
    "https://images.unsplash.com/photo-1597822759119-98ac55426359?auto=format&fit=crop&q=80&w=1080", // Bajo boat
    "https://images.unsplash.com/photo-1619880938844-30735d3ea768?auto=format&fit=crop&q=80&w=1080", // Labuan Bajo
  ],
  ubud: [
    "https://images.unsplash.com/photo-1554689021-c9e70753d301?auto=format&fit=crop&q=80&w=1080", // Rice terrace
    "https://images.unsplash.com/photo-1720728659932-0233fb9b6616?auto=format&fit=crop&q=80&w=1080", // Uluwatu
    "https://images.unsplash.com/photo-1559628233-100c798642d4?auto=format&fit=crop&q=80&w=1080", // Sunrise terrace
    "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?auto=format&fit=crop&q=80&w=1080", // Cliff
    "https://images.unsplash.com/photo-1613278103929-b945a707411a?auto=format&fit=crop&q=80&w=1080", // Bali green
  ],
  raja: [
    "https://images.unsplash.com/photo-1730388403087-489789e11952?auto=format&fit=crop&q=80&w=1080", // Wayag aerial
    "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?auto=format&fit=crop&q=80&w=1080", // Diving
    "https://images.unsplash.com/photo-1770535849160-bcf1a18d1edf?auto=format&fit=crop&q=80&w=1080", // Reef
  ],
  bromo: [
    "https://images.unsplash.com/photo-1620339478629-7f0a3fac877d?auto=format&fit=crop&q=80&w=1080", // Bromo crater
    "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?auto=format&fit=crop&q=80&w=1080", // Sea of sand
    "https://images.unsplash.com/photo-1642499429179-8fde64e1bc11?auto=format&fit=crop&q=80&w=1080", // Volcano eruption
    "https://images.unsplash.com/photo-1722080768101-67d7e9a4d6b5?auto=format&fit=crop&q=80&w=1080", // Bromo sunrise
  ],
  borobudur: [
    "https://images.unsplash.com/photo-1620549146396-9024d914cd99?auto=format&fit=crop&q=80&w=1080", // Borobudur sunrise
    "https://images.unsplash.com/photo-1702437595734-61abad4b3e11?auto=format&fit=crop&q=80&w=1080", // Borobudur aerial
    "https://images.unsplash.com/photo-1769485016794-03c4834c02d9?auto=format&fit=crop&q=80&w=1080", // Local market/culture
  ],
  sumba: [
    "https://images.unsplash.com/photo-1602989988967-6d763203bcbf?auto=format&fit=crop&q=80&w=1080", // Scenic island
    "https://images.unsplash.com/photo-1552301726-fba9cdb27083?auto=format&fit=crop&q=80&w=1080", // Waterfall
    "https://images.unsplash.com/photo-1771849316083-cdcb9d07f40b?auto=format&fit=crop&q=80&w=1080", // Cabin retreat
  ],
  lombok: [
    "https://images.unsplash.com/photo-1735094365748-07b16a185749?auto=format&fit=crop&q=80&w=1080", // Tropical beach
    "https://images.unsplash.com/photo-1685975875980-f19fbd4d36a6?auto=format&fit=crop&q=80&w=1080", // Turquoise lagoon
  ],
  ijen: [
    "https://images.unsplash.com/photo-1620339478629-7f0a3fac877d?auto=format&fit=crop&q=80&w=1080", // Bromo/Ijen combo
  ],
  toraja: [
    "https://images.unsplash.com/photo-1769485016794-03c4834c02d9?auto=format&fit=crop&q=80&w=1080", // Cultural experience
  ],
  nusapenida: [
    "https://images.unsplash.com/photo-1604430288392-af6424311637?auto=format&fit=crop&q=80&w=1080", // Nusa Penida cliff
  ],
  tulamben: [
    "https://images.unsplash.com/photo-1746211516723-c4cd447ec665?auto=format&fit=crop&q=80&w=1080", // Snorkeling/Diving
    "https://images.unsplash.com/photo-1762717563092-bb36a6112716?auto=format&fit=crop&q=80&w=1080", // Divers
  ],
};

const internalTours = [
  {
    title: "Phinisi Liveaboard Komodo — Ultimate Open Trip",
    description: "Nikmati kemewahan kapal Phinisi tradisional dengan fasilitas modern. Jelajahi Pulau Padar, Pink Beach, dan bertemu Komodo Dragon. Paket ini dirancang untuk traveler yang menginginkan kualitas premium dalam format Open Trip.",
    category: "Open Trip",
    location: "Labuan Bajo, NTT",
    price: 4500000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 14,
    images: [...IMGS.bajoe],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Sunset Dinner di Geladak Kapal", "Trekking Pulau Padar", "Snorkeling Manta Point"],
    includes: ["Makan 3x sehari (Chef on Board)", "Kabin AC Premium", "Alat Snorkeling", "Dokumentasi Drone & Mirrorless"],
    tourStartDate: "2026-06-15",
    tourEndDate: "2026-06-17",
    createdAt: new Date().toISOString()
  },
  {
    title: "Exclusive Ubud Spiritual Retreat — Zen Edition",
    description: "Paket private yang kami buka menjadi Open Trip eksklusif (maks 6 orang). Pengalaman authentic melukat di Tirta Empul, workshop organic farming, dan menginap di resort bambu desain arsitek ternama.",
    category: "Open Trip",
    location: "Ubud, Bali",
    price: 3250000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 6,
    images: [...IMGS.ubud],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Melukat Personal Ceremony", "Morning Zen Yoga", "Rice Terrace Picnic"],
    includes: ["Boutique Bamboo Resort", "Private Transport", "Healthy Breakfast & Lunch"],
    tourStartDate: "2026-07-10",
    tourEndDate: "2026-07-12",
    createdAt: new Date().toISOString()
  },
  {
    title: "Raja Ampat Wayag Expedition — Deep Blue",
    description: "Ekspedisi mendalam ke gugusan pulau Wayag yang ikonik. Paket non-private dengan standar keamanan dan kenyamanan tinggi. Cocok bagi solo traveler atau grup kecil yang ingin biaya lebih hemat tanpa mengurangi kualitas.",
    category: "Open Trip",
    location: "Raja Ampat, Papua",
    price: 9800000,
    duration: "5 Hari 4 Malam",
    maxParticipants: 10,
    images: [...IMGS.raja],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Trekking Wayag Peak", "Visit Piaynemo", "Shark Point snorkeling"],
    includes: ["Speedboat Standar Internasional", "Homestay di Atas Air", "Full Documentation"],
    tourStartDate: "2026-08-05",
    tourEndDate: "2026-08-09",
    createdAt: new Date().toISOString()
  },
  {
    title: "Sumba Adventure: Land of the Spirits",
    description: "Jelajahi keaslian budaya Sumba. Kunjungi desa adat Ratenggaro, Danau Weekuri yang jernih, dan padang savana yang megah. Paket petualangan berkelas dengan driver & guide lokal tersertifikasi.",
    category: "Private Tour",
    location: "Sumba, NTT",
    price: 5400000,
    duration: "4 Hari 3 Malam",
    maxParticipants: 4,
    images: [...IMGS.sumba],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Ratenggaro Traditional Village", "Weekuri Lagoon Sunset", "Bukit Tenau Savanna"],
    includes: ["Mobil 4x4 Nyaman", "Penginapan Eco-Resort", "Tiket Masuk & Retribusi"],
    tourStartDate: "2026-06-25",
    tourEndDate: "2026-06-28",
    createdAt: new Date().toISOString()
  },
  {
    title: "Ijen Blue Fire & Bromo Sunrise Combo",
    description: "Dua keajaiban dunia dalam satu perjalanan. Saksikan api biru abadi di Kawah Ijen dan matahari terbit legendaris di Bromo. Paket open trip dengan logistik yang sangat tertata.",
    category: "Open Trip",
    location: "Jawa Timur",
    price: 1950000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 12,
    images: [...IMGS.bromo, ...IMGS.ijen],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Blue Fire Phenomena", "Jeep 4WD Bromo", "Kawah Ijen Trekking"],
    includes: ["Transport Standar Pariwisata", "Gas Mask for Ijen", "Local Guide Ahli"],
    tourStartDate: "2026-07-01",
    tourEndDate: "2026-07-03",
    createdAt: new Date().toISOString()
  },
  {
    title: "Toraja Heritage: Sacred Highlands",
    description: "Tur budaya mendalam ke tanah Toraja. Melihat ritual pemakaman kuno, rumah adat Tongkonan, dan patung Tau-tau yang misterius. Dipandu oleh guide antropologi.",
    category: "Private Tour",
    location: "Tana Toraja, Sulsel",
    price: 5900000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 4,
    images: [...IMGS.toraja],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Lemo Burial Site", "Kete Kesu Village", "Londa Cave Expedition"],
    includes: ["Private Transport (Inova Reborn)", "Heritage Hotel Stay", "Gourmet Local Dining"],
    tourStartDate: "2026-09-12",
    tourEndDate: "2026-09-14",
    createdAt: new Date().toISOString()
  },
  {
    title: "Nusa Penida West & East Coast Discovery",
    description: "Eksplorasi lengkap pulau Nusa Penida. Dari Kelingking Beach sampai Diamond Beach. Paket non-private dengan rute yang dirancang menghindari crowd.",
    category: "Open Trip",
    location: "Nusa Penida, Bali",
    price: 1250000,
    duration: "2 Hari 1 Malam",
    maxParticipants: 10,
    images: [...IMGS.nusapenida],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Kelingking T-Rex Point", "Diamond Beach Swing", "Broken Beach Nature"],
    includes: ["Fastboat Ticket PP", "Transport AC di Pulau", "Makan Siang & Air Mineral"],
    tourStartDate: "2026-06-10",
    tourEndDate: "2026-06-11",
    createdAt: new Date().toISOString()
  },
  {
    title: "Borobudur Sunrise & Prambanan Heritage",
    description: "Tur sejarah premium ke dua candi UNESCO. Mendapatkan slot khusus sunrise di puncak Borobudur (slot terbatas/eksklusif).",
    category: "Local Experience",
    location: "Yogyakarta",
    price: 1800000,
    duration: "1 Hari Penuh",
    maxParticipants: 8,
    images: [...IMGS.borobudur],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Exclusive Sunrise Access", "Heritage Expert Guide", "Fine Dining Lunch"],
    includes: ["Private Luxury Car", "All Entrance Tickets (Slot I)", "Boutique Lunch"],
    tourStartDate: "2026-05-20",
    tourEndDate: "2026-05-20",
    createdAt: new Date().toISOString()
  },
  {
    title: "Lombok Pink Beach & Gili Island Loop",
    description: "Jelajahi sisi eksotis Lombok. Snorkeling di spot yang jarang dikunjungi di Gili-gili tersembunyi. Paket santai untuk relaksasi maksimal.",
    category: "Open Trip",
    location: "Lombok, NTB",
    price: 2400000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 12,
    images: [...IMGS.lombok],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["Pink Beach Snorkeling", "Gili Nanggu Picnic", "Sunset Senggigi"],
    includes: ["Private Boat Charter for Group", "Resort Tepi Pantai", "Full Documentation"],
    tourStartDate: "2026-06-18",
    tourEndDate: "2026-06-20",
    createdAt: new Date().toISOString()
  },
  {
    title: "Deep Sea Diving: Tulamben Wreck Bali",
    description: "Khusus pecinta bawah laut. Menyelam di bangkai kapal USAT Liberty yang bersejarah. Paket dengan instruktur diving profesional.",
    category: "Snorkeling / Diving",
    location: "Karangasem, Bali",
    price: 1850000,
    duration: "Full Day (2 Dives)",
    maxParticipants: 4,
    images: [...IMGS.tulamben],
    vendorId: "admin",
    vendorName: "Indonesia Luxe",
    approved: true,
    packageType: "internal",
    highlights: ["USAT Liberty Wreck Dive", "Coral Garden Macro", "Beachfront Lunch"],
    includes: ["Full Diving Gear", "Professional Dive Master", "Transport from Hotel"],
    tourStartDate: "2026-06-05",
    tourEndDate: "2026-06-05",
    createdAt: new Date().toISOString()
  },
];

export async function seedInternalPackages() {
  const toursCol = collection(db, "tours");
  let localTours: TourPackage[] = [];
  try {
    localTours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
  } catch {}

  const stats = { added: 0, updated: 0, failed: 0 };

  for (const tour of internalTours) {
    // Cari apakah tour dengan judul ini sudah ada di local
    const existingIdx = localTours.findIndex(lt => lt.title === tour.title && (lt.packageType === "internal" || lt.vendorId === "admin"));
    
    if (existingIdx >= 0) {
      // Update data yang sudah ada (terutama foto dan metadata baru)
      localTours[existingIdx] = {
        ...localTours[existingIdx],
        ...tour,
        id: localTours[existingIdx].id // tetapkan id lama
      } as TourPackage;
      stats.updated++;
    } else {
      // Tambah baru
      try {
        const docRef = await addDoc(toursCol, tour);
        localTours.push({ id: docRef.id, ...tour } as TourPackage);
        stats.added++;
      } catch (e) {
        const localId = `internal-dummy-${Date.now()}-${stats.added}`;
        localTours.push({ id: localId, ...tour } as TourPackage);
        stats.added++;
        stats.failed++;
      }
    }
  }

  localStorage.setItem("iluxe_tours", JSON.stringify(localTours));
  return stats;
}

/**
 * Seeds mock orders for monitoring:
 * - 5 for today (Running)
 * - 5 for H-4 (Departing Soon)
 */
export async function seedMonitoringOrders() {
  const ordersCol = collection(db, "orders");
  const tours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
  if (tours.length === 0) throw new Error("Seed tours first!");

  const NAMES = [
    "Ahmad Fauzi", "Siti Aminah", "Budi Santoso", "Indah Permata", "Reza Pahlevi",
    "Dewi Lestari", "Bambang Pamungkas", "Anisa Putri", "Guntur Pratama", "Maya Sari",
    "Joko Widodo", "Megawati Soekarnoputri", "Prabowo Subianto", "Agus Harimurti", "Puan Maharani"
  ];

  const stats = { added: 0 };
  const today = new Date();
  
  // 1. Create 5 Running Today Orders
  for (let i = 0; i < 5; i++) {
    const tour = tours[i % tours.length];
    const participantsCount = Math.floor(Math.random() * 4) + 2; // 2-5 people
    const participantsList = Array.from({ length: participantsCount }, () => NAMES[Math.floor(Math.random() * NAMES.length)]);
    
    const dateStr = today.toISOString().split('T')[0];
    const orderData = {
      userId: `user-${i}`,
      userName: NAMES[i],
      userEmail: `${NAMES[i].toLowerCase().replace(" ", ".")}@example.com`,
      userPhone: `0812345678${i}`,
      totalPrice: tour.price * participantsCount,
      paymentStatus: "confirmed",
      orderStatus: "confirmed",
      paymentProof: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=400", // dummy receipt
      createdAt: new Date().toISOString(),
      notes: "Seed: Running Today",
      items: [{
        tourId: tour.id,
        tourTitle: tour.title,
        price: tour.price,
        qty: participantsCount,
        participants: participantsCount,
        participantsList: participantsList,
        date: dateStr,
        vendorId: tour.vendorId,
        vendorName: tour.vendorName
      }]
    };

    try {
      const docRef = await addDoc(ordersCol, orderData);
      const local = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
      local.push({ id: docRef.id, ...orderData });
      localStorage.setItem("iluxe_orders", JSON.stringify(local));
      stats.added++;
    } catch (e) {
      console.error("Firestore seed failed, using local only", e);
      const local = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
      local.push({ id: `seed-today-${i}`, ...orderData });
      localStorage.setItem("iluxe_orders", JSON.stringify(local));
      stats.added++;
    }
  }

  // 2. Create 5 Soon (H-4) Orders
  const soonDate = new Date();
  soonDate.setDate(soonDate.getDate() + 4);
  const soonDateStr = soonDate.toISOString().split('T')[0];

  for (let i = 0; i < 5; i++) {
    const tour = tours[(i + 5) % tours.length];
    const participantsCount = Math.floor(Math.random() * 3) + 1; // 1-3 people
    const participantsList = Array.from({ length: participantsCount }, () => NAMES[Math.floor(Math.random() * NAMES.length)]);

    const orderData = {
      userId: `user-soon-${i}`,
      userName: NAMES[i + 5],
      userEmail: `${NAMES[i + 5].toLowerCase().replace(" ", ".")}@example.com`,
      userPhone: `0877123456${i}`,
      totalPrice: tour.price * participantsCount,
      paymentStatus: "confirmed",
      orderStatus: "confirmed",
      paymentProof: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=400",
      createdAt: new Date().toISOString(),
      notes: "Seed: Departing Soon",
      items: [{
        tourId: tour.id,
        tourTitle: tour.title,
        price: tour.price,
        qty: participantsCount,
        participants: participantsCount,
        participantsList: participantsList,
        date: soonDateStr,
        vendorId: tour.vendorId,
        vendorName: tour.vendorName
      }]
    };

    try {
      const docRef = await addDoc(ordersCol, orderData);
      const local = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
      local.push({ id: docRef.id, ...orderData });
      localStorage.setItem("iluxe_orders", JSON.stringify(local));
      stats.added++;
    } catch (e) {
      const local = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
      local.push({ id: `seed-soon-${i}`, ...orderData });
      localStorage.setItem("iluxe_orders", JSON.stringify(local));
      stats.added++;
    }
  }

  return stats;
}
