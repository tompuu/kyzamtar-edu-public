export type ChildSlug = 'lutfi' | 'farid' | 'satria';
export type UiMode = 'JUNIOR' | 'SCHOLAR';

export interface SeedProfile {
  slug: ChildSlug;
  name: string;
  gradeLabel: string;
  phaseLabel: string;
  uiMode: UiMode;
  avatarInitial: string;
  accentColor: string;
}

export interface SeedChapter {
  orderIndex: number;
  semester: number;
  title: string;
  goalSummary: string;
  coreConceptsMd: string;
  flashcards: Array<{ front: string; back: string }>;
  isActiveThisWeek: boolean;
  youtubeVideos?: Array<{ title: string; youtubeId: string; summary: string }>;
}

export interface SeedSubject {
  code: string;
  name: string;
  sortOrder: number;
  chapters: SeedChapter[];
}

export const SEED_PROFILES: SeedProfile[] = [
  {
    slug: 'farid',
    name: 'Farid',
    gradeLabel: 'Kelas 3 SD',
    phaseLabel: 'Fase B Kurikulum Merdeka',
    uiMode: 'JUNIOR',
    avatarInitial: 'F',
    accentColor: '#74C0FC',
  },
  {
    slug: 'lutfi',
    name: 'Lutfi',
    gradeLabel: 'Kelas 5 SD',
    phaseLabel: 'Fase C Kurikulum Merdeka',
    uiMode: 'JUNIOR',
    avatarInitial: 'L',
    accentColor: '#FFD43B',
  },
  {
    slug: 'satria',
    name: 'Satria',
    gradeLabel: 'Kelas 11 SMA IPS',
    phaseLabel: 'Fase F Kurikulum Merdeka',
    uiMode: 'SCHOLAR',
    avatarInitial: 'S',
    accentColor: '#C4B5FD',
  },
];

export const SEED_SUBJECTS_BY_CHILD: Record<ChildSlug, SeedSubject[]> = {
  lutfi: [
    {
      code: 'matematika',
      name: 'Matematika',
      sortOrder: 1,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'KPK, FPB, dan Operasi Pecahan',
          goalSummary: 'Menentukan KPK dan FPB untuk menyamakan penyebut serta menghitung penjumlahan dan pengurangan pecahan.',
          coreConceptsMd: [
            '- KPK (Kelipatan Persekutuan Terkecil) dipakai untuk menyamakan penyebut dua pecahan berbeda.',
            '- FPB (Faktor Persekutuan Terbesar) dipakai untuk menyederhanakan pecahan ke bentuk paling kecil.',
            '- Untuk menjumlahkan pecahan berbeda penyebut, samakan penyebutnya terlebih dahulu baru jumlahkan pembilangnya.',
            '- Pecahan campuran dapat diubah ke pecahan biasa dengan mengalikan bilangan bulat dengan penyebut lalu ditambah pembilang.',
          ].join('\n'),
          flashcards: [
            { front: 'KPK dari 4 dan 6', back: '12' },
            { front: 'FPB dari 12 dan 18', back: '6' },
            { front: '1/2 + 1/4', back: '3/4' },
          ],
          isActiveThisWeek: true,
        },
        {
          orderIndex: 2,
          semester: 2,
          title: 'Bilangan Desimal, Sudut, dan Bangun Datar',
          goalSummary: 'Menghitung keliling, luas segitiga dan segi empat, serta membandingkan nilai tempat desimal.',
          coreConceptsMd: [
            '- Luas persegi panjang adalah panjang dikali lebar (p x l).',
            '- Luas segitiga adalah setengah dikali alas dikali tinggi (1/2 x a x t).',
            '- Sudut siku-siku besarnya tepat 90 derajat, sudut lancip kurang dari 90 derajat, dan sudut tumpul lebih dari 90 derajat.',
          ].join('\n'),
          flashcards: [
            { front: 'Rumus luas segitiga', back: '1/2 x alas x tinggi' },
            { front: 'Besar sudut siku-siku', back: '90 derajat' },
          ],
          isActiveThisWeek: false,
        },
      ],
    },
    {
      code: 'ipas',
      name: 'IPAS',
      sortOrder: 2,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Harmoni dalam Ekosistem dan Rantai Makanan',
          goalSummary: 'Menjelaskan peran produsen, konsumen, dan pengurai serta dampak perubahan populasi dalam ekosistem.',
          coreConceptsMd: [
            '- Produsen adalah makhluk hidup yang membuat makanan sendiri melalui fotosintesis, seperti tumbuhan hijau.',
            '- Konsumen tingkat I memakan produsen (herbivora), sedangkan konsumen tingkat II memakan konsumen tingkat I.',
            '- Pengurai (dekomposer) seperti jamur dan bakteri menguraikan sisa makhluk hidup menjadi zat hara tanah.',
            '- Jika salah satu komponen rantai makanan punah, keseimbangan ekosistem akan terganggu.',
          ].join('\n'),
          flashcards: [
            { front: 'Peran tumbuhan hijau di rantai makanan', back: 'Produsen' },
            { front: 'Contoh dekomposer', back: 'Jamur dan bakteri' },
          ],
          isActiveThisWeek: true,
        },
        {
          orderIndex: 2,
          semester: 2,
          title: 'Cahaya, Bunyi, dan Sistem Pernapasan Manusia',
          goalSummary: 'Memahami sifat cahaya dan bunyi serta urutan organ pernapasan manusia.',
          coreConceptsMd: [
            '- Cahaya merambat lurus, dapat dipantulkan, dibiaskan, dan diuraikan menjadi spektrum warna.',
            '- Bunyi dihasilkan oleh benda yang bergetar dan memerlukan medium (padat, cair, atau gas) untuk merambat.',
            '- Urutan pernapasan: hidung, tenggorokan (trakea), bronkus, hingga alveolus di paru-paru.',
          ].join('\n'),
          flashcards: [
            { front: 'Tempat pertukaran oksigen dan karbon dioksida', back: 'Alveolus' },
          ],
          isActiveThisWeek: false,
        },
      ],
    },
    {
      code: 'bindo',
      name: 'Bahasa Indonesia',
      sortOrder: 3,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Ide Pokok, Fakta, dan Opini dalam Teks',
          goalSummary: 'Membedakan kalimat fakta dan opini serta merangkum informasi penting dari teks bacaan.',
          coreConceptsMd: [
            '- Kalimat fakta menyatakan kejadian nyata yang dapat dibuktikan kebenarannya.',
            '- Kalimat opini berisi pendapat, perasaan, atau penilaian pribadi seseorang.',
            '- Ringkasan dibuat dengan mengambil ide pokok setiap paragraf secara runtut.',
          ].join('\n'),
          flashcards: [
            { front: 'Ciri utama kalimat fakta', back: 'Dapat dibuktikan kebenarannya dengan data atau kenyataan' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'pancasila',
      name: 'Pendidikan Pancasila',
      sortOrder: 4,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Norma dalam Kehidupan Bermasyarakat',
          goalSummary: 'Membedakan norma agama, kesusilaan, kesopanan, dan hukum dalam kehidupan sehari-hari.',
          coreConceptsMd: [
            '- Norma adalah aturan yang disepakati agar kehidupan bersama berjalan tertib dan adil.',
            '- Norma kesopanan berkaitan dengan tata krama, sedangkan norma hukum memiliki sanksi tegas dari negara.',
            '- Musyawarah mengutamakan kepentingan bersama di atas kepentingan pribadi.',
          ].join('\n'),
          flashcards: [
            { front: 'Norma dengan sanksi tegas dari negara', back: 'Norma hukum' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'binggris',
      name: 'Bahasa Inggris',
      sortOrder: 5,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Describing People, Hobbies, and Prices',
          goalSummary: 'Memahami kosakata sifat benda/orang, hobi, dan menyebutkan harga sederhana dalam Bahasa Inggris.',
          coreConceptsMd: [
            '- Tall artinya tinggi, friendly artinya ramah, dan diligent artinya rajin.',
            '- Pola hobi: My hobby is reading books (Hobi saya membaca buku).',
            '- Menanyakan harga: How much is this notebook? (Berapa harga buku catatan ini?).',
          ].join('\n'),
          flashcards: [
            { front: 'Diligent', back: 'Rajin' },
            { front: 'How much is it?', back: 'Berapa harganya?' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
  ],
  farid: [
    {
      code: 'ipas',
      name: 'IPAS',
      sortOrder: 1,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Wujud Zat dan Perubahannya',
          goalSummary: 'Membedakan benda padat, cair, gas, dan perubahan wujud akibat panas atau dingin.',
          coreConceptsMd: [
            '- Benda padat bentuknya tetap, contohnya batu, kayu, dan es.',
            '- Benda cair bentuknya mengikuti wadahnya, contohnya air dan minyak.',
            '- Perubahan padat menjadi cair karena dipanaskan disebut mencair.',
            '- Perubahan cair menjadi padat karena didinginkan disebut membeku.',
            '- Perubahan cair menjadi gas saat dipanaskan disebut menguap.',
          ].join('\n'),
          flashcards: [
            { front: 'Padat menjadi cair', back: 'Mencair' },
            { front: 'Cair menjadi gas', back: 'Menguap' },
            { front: 'Cair menjadi padat', back: 'Membeku' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'matematika',
      name: 'Matematika',
      sortOrder: 2,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Perkalian sebagai Penjumlahan Berulang',
          goalSummary: 'Memahami konsep perkalian dasar 1 sampai 10 dan memecahkan soal cerita sederhana.',
          coreConceptsMd: [
            '- 3 x 4 artinya ada 3 kelompok yang masing-masing berisi 4 benda: 4 + 4 + 4 = 12.',
            '- Sifat pertukaran: 3 x 4 hasilnya sama dengan 4 x 3.',
            '- Bilangan apa pun yang dikali 1 hasilnya bilangan itu sendiri, dan dikali 0 hasilnya 0.',
          ].join('\n'),
          flashcards: [
            { front: '4 x 6', back: '24' },
            { front: '7 x 3', back: '21' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'bindo',
      name: 'Bahasa Indonesia',
      sortOrder: 3,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Ide Pokok Paragraf dan Tanda Baca',
          goalSummary: 'Menemukan gagasan utama dalam paragraf pendek dan menggunakan tanda seru serta koma.',
          coreConceptsMd: [
            '- Ide pokok adalah gagasan utama yang dibahas dalam satu paragraf.',
            '- Kalimat pendukung menjelaskan ide pokok dengan contoh atau rincian.',
            '- Tanda koma digunakan untuk memisahkan rincian barang yang disebutkan berurutan.',
          ].join('\n'),
          flashcards: [
            { front: 'Fungsi ide pokok', back: 'Inti bahasan satu paragraf' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'pancasila',
      name: 'Pendidikan Pancasila',
      sortOrder: 4,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Aku, Keluarga, dan Kerja Sama',
          goalSummary: 'Menjelaskan peran anggota keluarga dan pentingnya gotong royong di lingkungan rumah.',
          coreConceptsMd: [
            '- Kerja sama membuat pekerjaan berat menjadi lebih ringan dan cepat selesai.',
            '- Setiap warga rumah memiliki hak dan kewajiban yang saling melengkapi.',
            '- Menghargai perbedaan pendapat menjaga persatuan di kelas.',
          ].join('\n'),
          flashcards: [
            { front: 'Manfaat gotong royong', back: 'Pekerjaan cepat selesai dan rukun' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'binggris',
      name: 'Bahasa Inggris',
      sortOrder: 5,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Daily Activities and Rooms at Home',
          goalSummary: 'Menceritakan kegiatan harian dan ruangan di rumah memakai kalimat sederhana.',
          coreConceptsMd: [
            '- Kitchen adalah dapur, bedroom adalah kamar tidur, dan living room adalah ruang tamu.',
            '- I study in the bedroom artinya saya belajar di kamar tidur.',
            '- Use simple present tense untuk kebiasaan sehari-hari.',
          ].join('\n'),
          flashcards: [
            { front: 'Living room', back: 'Ruang tamu' },
            { front: 'Kitchen', back: 'Dapur' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
  ],
  satria: [
    {
      code: 'ekonomi',
      name: 'Ekonomi',
      sortOrder: 1,
      chapters: [
        {
          orderIndex: 1,
          semester: 2,
          title: 'Indeks Harga, Inflasi, dan Kebijakan Moneter',
          goalSummary: 'Menganalisis penyebab inflasi dan dampak instrumen kebijakan moneter Bank Indonesia.',
          coreConceptsMd: [
            '- Inflasi adalah kenaikan harga barang dan jasa secara umum dan terus-menerus.',
            '- Demand-pull inflation dipicu kelebihan permintaan agregat dibanding kapasitas produksi.',
            '- Cost-push inflation dipicu kenaikan biaya produksi seperti energi atau bahan baku.',
            '- Saat inflasi naik, kebijakan moneter kontraktif menaikkan suku bunga acuan (BI-Rate) untuk mengurangi jumlah uang beredar.',
          ].join('\n'),
          flashcards: [
            { front: 'Demand-pull inflation', back: 'Inflasi karena permintaan agregat melampaui penawaran' },
            { front: 'BI-Rate naik', back: 'Bunga kredit dan tabungan naik sehingga uang beredar turun' },
            { front: 'Operasi Pasar Terbuka kontraktif', back: 'Bank sentral menjual surat berharga untuk menyerap uang beredar' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'sosiologi',
      name: 'Sosiologi',
      sortOrder: 2,
      chapters: [
        {
          orderIndex: 1,
          semester: 2,
          title: 'Konflik Sosial, Kekerasan, dan Integrasi',
          goalSummary: 'Mengidentifikasi faktor penyebab konflik sosial dan mekanisme resolusi menuju harmoni.',
          coreConceptsMd: [
            '- Konflik sosial timbul akibat perbedaan kepentingan, latar belakang budaya, atau ketimpangan struktur.',
            '- Mediasi melibatkan pihak ketiga netral yang membantu komunikasi tanpa memutus keputusan.',
            '- Arbitrase melibatkan pihak ketiga yang keputusannya mengikat kedua belah pihak.',
            '- Integrasi sosial menguat ketika norma bersama dihormati dan komunikasi lintas kelompok terbuka.',
          ].join('\n'),
          flashcards: [
            { front: 'Perbedaan mediasi vs arbitrase', back: 'Mediator tidak memutuskan perkara; arbiter memberi putusan mengikat' },
            { front: 'Akomodasi', back: 'Upaya meredakan konflik untuk mencapai kestabilan sementara' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'geografi',
      name: 'Geografi',
      sortOrder: 3,
      chapters: [
        {
          orderIndex: 1,
          semester: 2,
          title: 'Dinamika Kependudukan dan Bonus Demografi',
          goalSummary: 'Menghitung rasio ketergantungan dan mengevaluasi peluang bonus demografi Indonesia.',
          coreConceptsMd: [
            '- Pertumbuhan penduduk alami dihitung dari selisih kelahiran (natalitas) dan kematian (mortalitas).',
            '- Bonus demografi terjadi saat proporsi penduduk usia produktif (15 hingga 64 tahun) sangat dominan.',
            '- Dependency ratio mengukur beban tanggungan penduduk non-produktif terhadap usia produktif.',
            '- Bonus demografi hanya bermanfaat jika diimbangi kualitas pendidikan dan lapangan kerja.',
          ].join('\n'),
          flashcards: [
            { front: 'Usia produktif', back: '15 sampai 64 tahun' },
            { front: 'Natalitas vs Mortalitas', back: 'Natalitas adalah angka kelahiran; mortalitas angka kematian' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'sejarah',
      name: 'Sejarah',
      sortOrder: 4,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Pergerakan Nasional Indonesia',
          goalSummary: 'Menganalisis perubahan strategi perjuangan dari perlawanan kedaerahan ke organisasi modern.',
          coreConceptsMd: [
            '- Politik Etis membuka akses pendidikan modern yang melahirkan kaum terpelajar bumiputera.',
            '- Budi Utomo (1908) menandai lahirnya era organisasi modern di Nusantara.',
            '- Sumpah Pemuda (1928) menyatukan visi satu tanah air, satu bangsa, dan satu bahasa Indonesia.',
          ].join('\n'),
          flashcards: [
            { front: 'Tiga pilar Politik Etis', back: 'Irigasi, emigrasi, dan edukasi' },
            { front: 'Sumpah Pemuda', back: '28 Oktober 1928' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'matematika',
      name: 'Matematika Umum',
      sortOrder: 5,
      chapters: [
        {
          orderIndex: 1,
          semester: 1,
          title: 'Matriks dan Transformasi Geometri',
          goalSummary: 'Menyelesaikan operasi matriks 2x2 dan memahami penerapannya dalam soal kontekstual.',
          coreConceptsMd: [
            '- Determinan matriks [[a, b], [c, d]] adalah ad - bc.',
            '- Matriks memiliki invers hanya jika determinannya tidak sama dengan nol.',
            '- Perkalian matriks tidak bersifat komutatif (AB tidak selalu sama dengan BA).',
          ].join('\n'),
          flashcards: [
            { front: 'Syarat matriks punya invers', back: 'Determinan tidak sama dengan 0' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
    {
      code: 'literasi',
      name: 'Literasi B. Indonesia & Inggris',
      sortOrder: 6,
      chapters: [
        {
          orderIndex: 1,
          semester: 2,
          title: 'Penalaran Bacaan dan Argumen HOTS (SNBT)',
          goalSummary: 'Menarik inferensi logis, mengevaluasi bukti paragraf, dan menentukan main idea teks Inggris.',
          coreConceptsMd: [
            '- Inferensi yang tepat harus didukung bukti eksplisit dalam teks, bukan asumsi pribadi.',
            '- Kalimat utama dapat berada di awal (deduktif) atau akhir paragraf (induktif).',
            '- Pada teks Bahasa Inggris, bedakan antara main idea (gagasan keseluruhan) dan supporting detail.',
          ].join('\n'),
          flashcards: [
            { front: 'Paragraf deduktif', back: 'Ide pokok berada di awal paragraf' },
            { front: 'Inferensi teks', back: 'Simpulan logis berbasis bukti bacaan' },
          ],
          isActiveThisWeek: true,
        },
      ],
    },
  ],
};

// dayOfWeek follows JavaScript Date.getDay(): 0 = Minggu ... 6 = Sabtu
export const SEED_DEFAULT_SCHEDULES: Record<
  ChildSlug,
  Array<{ dayOfWeek: number; subjectCode: string }>
> = {
  lutfi: [
    { dayOfWeek: 0, subjectCode: 'binggris' },
    { dayOfWeek: 1, subjectCode: 'matematika' },
    { dayOfWeek: 1, subjectCode: 'bindo' },
    { dayOfWeek: 1, subjectCode: 'pancasila' },
    { dayOfWeek: 2, subjectCode: 'ipas' },
    { dayOfWeek: 2, subjectCode: 'matematika' },
    { dayOfWeek: 3, subjectCode: 'bindo' },
    { dayOfWeek: 3, subjectCode: 'binggris' },
    { dayOfWeek: 4, subjectCode: 'matematika' },
    { dayOfWeek: 4, subjectCode: 'ipas' },
    { dayOfWeek: 5, subjectCode: 'pancasila' },
    { dayOfWeek: 5, subjectCode: 'ipas' },
    { dayOfWeek: 5, subjectCode: 'matematika' },
    { dayOfWeek: 6, subjectCode: 'bindo' },
  ],
  farid: [
    { dayOfWeek: 0, subjectCode: 'binggris' },
    { dayOfWeek: 1, subjectCode: 'matematika' },
    { dayOfWeek: 1, subjectCode: 'bindo' },
    { dayOfWeek: 2, subjectCode: 'ipas' },
    { dayOfWeek: 2, subjectCode: 'pancasila' },
    { dayOfWeek: 3, subjectCode: 'bindo' },
    { dayOfWeek: 3, subjectCode: 'matematika' },
    { dayOfWeek: 4, subjectCode: 'ipas' },
    { dayOfWeek: 4, subjectCode: 'binggris' },
    { dayOfWeek: 5, subjectCode: 'pancasila' },
    { dayOfWeek: 5, subjectCode: 'ipas' },
    { dayOfWeek: 5, subjectCode: 'matematika' },
    { dayOfWeek: 6, subjectCode: 'matematika' },
  ],
  satria: [
    { dayOfWeek: 0, subjectCode: 'literasi' },
    { dayOfWeek: 1, subjectCode: 'ekonomi' },
    { dayOfWeek: 1, subjectCode: 'matematika' },
    { dayOfWeek: 1, subjectCode: 'literasi' },
    { dayOfWeek: 2, subjectCode: 'sosiologi' },
    { dayOfWeek: 2, subjectCode: 'geografi' },
    { dayOfWeek: 3, subjectCode: 'geografi' },
    { dayOfWeek: 3, subjectCode: 'matematika' },
    { dayOfWeek: 4, subjectCode: 'sejarah' },
    { dayOfWeek: 4, subjectCode: 'ekonomi' },
    { dayOfWeek: 5, subjectCode: 'matematika' },
    { dayOfWeek: 5, subjectCode: 'ekonomi' },
    { dayOfWeek: 5, subjectCode: 'sosiologi' },
    { dayOfWeek: 6, subjectCode: 'literasi' },
  ],
};

export const DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export function getJakartaDateParts(date: Date = new Date()): {
  isoDate: string;
  dayOfWeek: number;
  hour: number;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const hour = Number.isFinite(hourRaw) ? hourRaw % 24 : 12;
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    isoDate: `${year}-${month}-${day}`,
    dayOfWeek: map[weekday] ?? 1,
    hour,
  };
}

export function getStudyTargetDayParts(
  date: Date = new Date(),
  override?: 'today' | 'tomorrow'
): {
  isoDate: string;
  dayOfWeek: number;
  dayName: string;
  isTomorrow: boolean;
} {
  const nowParts = getJakartaDateParts(date);
  const isTomorrow =
    override === 'tomorrow'
      ? true
      : override === 'today'
        ? false
        : nowParts.hour >= 14;
  const targetDay = isTomorrow
    ? (nowParts.dayOfWeek + 1) % 7
    : nowParts.dayOfWeek;

  return {
    isoDate: nowParts.isoDate,
    dayOfWeek: targetDay,
    dayName: DAY_NAMES_ID[targetDay] ?? 'Senin',
    isTomorrow,
  };
}
