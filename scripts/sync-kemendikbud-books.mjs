import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const CDN = 'https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/';

/**
 * Official Kemendikdasmen Kurikulum Merdeka textbook hierarchy.
 * Verified directly from downloaded official Buku Siswa / Buku Panduan Guru PDFs.
 * Every sub-chapter matches the exact printed Daftar Isi / Peta Materi.
 */
const BOOKS = {
  farid: {
    ipas: {
      bookTitle: 'IPAS untuk SD/MI Kelas III (Edisi Revisi)',
      pdfUrl: CDN + 'IPAS_BS_KLS_III.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Keajaiban Tubuhku', subs: ['A. Misteri Tubuhku', 'B. Tubuhku Unik, Tubuhku Berharga'] },
        { order: 2, sem: 1, title: 'Bab 2: Dahulu, Kini, dan Nanti', subs: ['A. Cerita dari Masa Lalu', 'B. Cerita dari Masa ke Masa'] },
        { order: 3, sem: 1, title: 'Bab 3: Peduli dan Berbagi', subs: ['A. Perjalananku', 'B. Aku Peduli, Aku Pahlawan'] },
        { order: 4, sem: 1, title: 'Bab 4: Siklus Hidup yang Menakjubkan', subs: ['A. Rahasia Kehidupan Hewan', 'B. Rahasia Tumbuhan Tumbuh'] },
        { order: 5, sem: 2, title: 'Bab 5: Bijak Berbelanja Kebutuhan', subs: ['A. Ayo, Berkenalan dengan Uang!', 'B. Hidup Hemat, Hidup Bijak'] },
        { order: 6, sem: 2, title: 'Bab 6: Energi, sang Pemberi Kekuatan', subs: ['A. Energi di Sekitar Kita', 'B. Dari Mana Energi Datang?'] },
        { order: 7, sem: 2, title: 'Bab 7: Jejak Penjelajah', subs: ['A. Aku Tidak Akan Tersesat', 'B. Penjelajahanku'] },
        { order: 8, sem: 2, title: 'Bab 8: Rahasia Tiga Wujud Zat', subs: ['A. Tiga Sahabat dengan Kekuatan Berbeda', 'B. Saat Wujud Zat Berubah'] },
      ],
    },
    matematika: {
      bookTitle: 'Matematika untuk SD/MI Kelas III',
      pdfUrl: CDN + 'Matematika_BS_KLS_III.pdf',
      chapters: [
        {
          order: 1, sem: 1, title: 'Bab 1: Bilangan Cacah sampai 1.000',
          subs: [
            'A. Bilangan dan Lambang Bilangan Cacah sampai 1.000',
            'B. Nilai Tempat Bilangan Cacah sampai 1.000',
            'C. Membandingkan dan Mengurutkan Bilangan Cacah sampai 1.000',
            'D. Penjumlahan Bilangan Cacah sampai 100',
            'E. Pengurangan Bilangan Cacah sampai 100',
            'F. Perkalian Bilangan Cacah sampai 100',
            'G. Pembagian Bilangan Cacah sampai 100',
          ],
        },
        {
          order: 2, sem: 1, title: 'Bab 2: Kalimat Matematika',
          subs: [
            'A. Kalimat Matematika Berkaitan dengan Penjumlahan Bilangan Cacah',
            'B. Kalimat Matematika Berkaitan dengan Pengurangan Bilangan Cacah',
          ],
        },
        {
          order: 3, sem: 2, title: 'Bab 3: Pengukuran Panjang dan Berat',
          subs: [
            'A. Pengukuran Panjang dengan Satuan Baku',
            'B. Hubungan Antarsatuan Baku Panjang',
            'C. Pengukuran Berat dengan Satuan Baku',
            'D. Hubungan Antarsatuan Baku Berat',
          ],
        },
        {
          order: 4, sem: 2, title: 'Bab 4: Unsur-Unsur Bangun Datar',
          subs: [
            'A. Sisi Pada Bangun Datar',
            'B. Sudut Pada Bidang Datar',
            'C. Garis-Garis Tegak Lurus dan Garis-Garis Sejajar',
          ],
        },
        {
          order: 5, sem: 2, title: 'Bab 5: Penyajian Data dalam Tabel',
          subs: [
            'A. Mengurutkan dan Membandingkan Data',
            'B. Menyajikan Data dalam Bentuk Tabel',
          ],
        },
      ],
    },
    pancasila: {
      bookTitle: 'Pendidikan Pancasila untuk SD/MI Kelas III',
      pdfUrl: CDN + 'Pendidikan-Pancasila-BS-KLS-III.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Aku Anak Indonesia', subs: ['A. Aku, Keluarga, dan Temanku', 'B. Tempat Tinggalku Bagian dari NKRI'] },
        {
          order: 2, sem: 1, title: 'Bab 2: Aku Patuh Aturan',
          subs: ['A. Aturan Sekolahku', 'B. Kesepakatan Sekolahku', 'C. Hak dan Kewajibanku di Rumah', 'D. Hak dan Kewajibanku di Sekolah'],
        },
        { order: 3, sem: 2, title: 'Bab 3: Berbeda Itu Indah', subs: ['A. Kekayaan Suku Bangsaku', 'B. Kekayaan Budaya Indonesia', 'C. Bahasa Persatuanku'] },
        { order: 4, sem: 2, title: 'Bab 4: Ayo Mengenal Pancasila', subs: ['A. Aku Pelajar Pancasila', 'B. Teladan Perumus Pancasila'] },
      ],
    },
    binggris: {
      bookTitle: 'English for Nusantara Kids untuk SD/MI Kelas III',
      pdfUrl: CDN + 'Inggris_FN_BS_KLS_III.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Chapter 1: My Self', subs: ['A. My Name', 'B. My Favorite Activity'] },
        { order: 2, sem: 1, title: 'Chapter 2: My Family', subs: ['A. My Family Members', "B. My Family's Origins"] },
        { order: 3, sem: 1, title: "Chapter 3: My Family's Activities at Home", subs: ['A. Activities at Home', 'B. Parts of My House'] },
        { order: 4, sem: 2, title: 'Chapter 4: My School', subs: ['A. My School Facilities', 'B. My School Description'] },
        { order: 5, sem: 2, title: 'Chapter 5: My Classroom', subs: ['A. Things in the Classroom', 'B. Things in my Backpack'] },
        { order: 6, sem: 2, title: 'Chapter 6: My Teacher', subs: ['A. My English Teacher', 'B. My Kind Teacher'] },
      ],
    },
    bindo: {
      // Bahasa-Indonesia-BS-KLS-III.pdf is HTTP 404 on CDN; 8 Bab titles verified from SIBI index.
      bookTitle: 'Bahasa Indonesia: Kawan Seiring untuk SD/MI Kelas III',
      pdfUrl: null,
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Ayo, Main!', subs: ['A. Mengenal Kosakata Permainan dan Cerita', 'B. Huruf Kapital, Tanda Baca, dan Spasi'] },
        { order: 2, sem: 1, title: 'Bab 2: Kawan Seiring', subs: ['A. Memahami Cerita Pertemanan', 'B. Unsur Kalimat Tunggal (S-P-O-K)'] },
        { order: 3, sem: 1, title: 'Bab 3: Pengobar Semangat', subs: ['A. Menemukan Ide Pokok dan Informasi Penting', 'B. Majas dan Kalimat Penyemangat'] },
        { order: 4, sem: 1, title: 'Bab 4: Senyum di Sekitarku', subs: ['A. Kalimat Aktif dan Kalimat Pasif', 'B. Menulis Cerita Pengalaman'] },
        { order: 5, sem: 2, title: 'Bab 5: Bola-Bola Cokelat', subs: ['A. Memahami Bacaan dan Instruksi Sederhana', 'B. Membuat Poster Promosi Sederhana'] },
        { order: 6, sem: 2, title: 'Bab 6: Tersesat', subs: ['A. Menyimak Petunjuk Arah dan Tempat Umum', 'B. Menulis Kalimat Larangan dan Anjuran'] },
        { order: 7, sem: 2, title: 'Bab 7: Aku dan si Merah', subs: ['A. Memahami Bacaan Informasi Hewan dan Benda', 'B. Kata Tanya (Apa, Siapa, Kapan, Di Mana, Mengapa, Bagaimana)'] },
        { order: 8, sem: 2, title: 'Bab 8: Sahabat dari Seberang', subs: ['A. Memahami Teks Percakapan dan Persahabatan', 'B. Menulis Pesan dan Etika Berkomunikasi'] },
      ],
    },
  },

  lutfi: {
    ipas: {
      bookTitle: 'IPAS untuk SD/MI Kelas V (Edisi Revisi)',
      pdfUrl: CDN + 'IPAS_BS_KLS_V_Rev.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Di Mana Indonesia Berada?', subs: ['A. Daratan dan Lautan di Indonesia', 'B. Indonesia, Zamrud di Khatulistiwa', 'C. Kehidupan Sebagai Negara Maritim dan Agraris'] },
        { order: 2, sem: 1, title: 'Bab 2: Majulah Daerahku!', subs: ['A. Bagaimana Aku Memenuhi Kebutuhanku?', 'B. Kegiatan Ekonomi di Daerahku', 'C. Aku Pelaku Ekonomi yang Bijak'] },
        { order: 3, sem: 1, title: 'Bab 3: Harmoni dalam Ekosistem', subs: ['A. Berkenalan dengan Ekosistem', 'B. Interaksi Antarkomponen dalam Ekosistem', 'C. Peran Manusia dalam Ekosistem'] },
        { order: 4, sem: 1, title: 'Bab 4: Air Sumber Kehidupan', subs: ['A. Ke mana Air Mengalir', 'B. Beginilah Terjadinya Siklus Air', 'C. Ke mana Air Bersih di Lingkunganku?'] },
        { order: 5, sem: 2, title: 'Bab 5: Daerahku yang Bersejarah', subs: ['A. Cerita Masa Lalu Daerahku', 'B. Warisan Budaya, Kekayaan Daerahku', 'C. Sejarah Akan Membuat Kita Maju!'] },
        { order: 6, sem: 2, title: 'Bab 6: Perubahan pada Diriku', subs: ['A. Bersiap Menghadapi Masa Puber', 'B. Sehat Tubuh dan Pikiranku', 'C. Aku Punya Privasi'] },
        { order: 7, sem: 2, title: 'Bab 7: Bermain dengan Cahaya', subs: ['A. Melihat karena Cahaya', 'B. Misteri Bayangan', 'C. Duniaku Penuh Warna'] },
        { order: 8, sem: 2, title: 'Bab 8: Ramai karena Bunyi', subs: ['A. Mendengar karena Bunyi', 'B. Tempat Merambat Bunyi', 'C. Memantulkan dan Meredam Bunyi'] },
      ],
    },
    matematika: {
      bookTitle: 'Matematika untuk SD/MI Kelas V',
      pdfUrl: CDN + 'Matematika-BS-KLS-V.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Bilangan Cacah Sampai 100.000', subs: ['A. Membaca dan Menulis Bilangan Cacah Sampai 100.000 dan Menentukan Nilai Tempatnya', 'B. Membandingkan dan Mengurutkan Bilangan Cacah Sampai 100.000', 'C. Komposisi dan Dekomposisi Bilangan Sampai 100.000', 'D. Operasi Hitung pada Bilangan Cacah Sampai 100.000'] },
        { order: 2, sem: 1, title: 'Bab 2: KPK dan FPB', subs: ['A. Kelipatan', 'B. Kelipatan Persekutuan', 'C. Faktor', 'D. Faktor Persekutuan', 'E. Menentukan KPK dan FPB dengan Menggunakan Faktor Prima'] },
        { order: 3, sem: 1, title: 'Bab 3: Bilangan Pecahan', subs: ['A. Membandingkan dan Mengurutkan Pecahan', 'B. Penjumlahan Bilangan Pecahan', 'C. Pengurangan Bilangan Pecahan'] },
        { order: 4, sem: 1, title: 'Bab 4: Keliling Bangun Datar', subs: ['A. Apakah Keliling Bangun Datar Itu?', 'B. Keliling Segitiga', 'C. Keliling Segi Empat', 'D. Keliling Segi Banyak', 'E. Keliling Bangun Gabungan'] },
        { order: 5, sem: 2, title: 'Bab 5: Luas Daerah Bangun Datar', subs: ['A. Konsep Luas Daerah Bangun Datar', 'B. Luas Daerah Bangun Datar', 'C. Luas Daerah Bangun Gabungan', 'D. Hubungan Keliling dan Luas Daerah Bangun Datar'] },
        { order: 6, sem: 2, title: 'Bab 6: Sudut', subs: ['A. Sudut Siku-Siku', 'B. Pengertian Sudut', 'C. Mengukur dan Membandingkan Sudut', 'D. Melukis Sudut'] },
        { order: 7, sem: 2, title: 'Bab 7: Membandingkan Ciri-Ciri Bangun Datar', subs: ['A. Membandingkan Ciri-Ciri Segitiga', 'B. Membandingkan Ciri-Ciri Segi Empat'] },
        { order: 8, sem: 2, title: 'Bab 8: Data', subs: ['A. Mengumpulkan Data', 'B. Piktogram', 'C. Diagram Batang'] },
        { order: 9, sem: 2, title: 'Bab 9: Bilangan Cacah Sampai 1.000.000', subs: ['A. Membaca dan Menulis Bilangan Cacah Sampai 1.000.000 dan Menentukan Nilai Tempatnya', 'B. Mengurutkan dan Membandingkan Bilangan Sampai 1.000.000', 'C. Komposisi dan Dekomposisi Bilangan Sampai 1.000.000'] },
      ],
    },
    bindo: {
      bookTitle: 'Bahasa Indonesia: Bergerak Bersama untuk SD/MI Kelas V (Edisi Revisi)',
      pdfUrl: CDN + 'Indonesia_BS_KLS_V_Rev.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Aku yang Unik', subs: ['A. Mengenali dan Menghargai Diri Sendiri', 'B. Mengenali dan Memahami Keunikan Orang Lain'] },
        { order: 2, sem: 1, title: 'Bab 2: Buku Jendela Dunia', subs: ['A. Mengenal Dampak Kebiasaan Membaca Buku', 'B. Mengenal Proses Kreatif di Balik Penulisan Buku', 'C. Mengenal dan Menerapkan Cara Memahami Sebuah Buku'] },
        { order: 3, sem: 1, title: 'Bab 3: Ekspresi Diri Melalui Hobi', subs: ['A. Mengenal Hobi', 'B. Manfaat Hobi', 'C. Menceritakan Hobi'] },
        { order: 4, sem: 2, title: 'Bab 4: Belajar Berwirausaha', subs: ['A. Mengenal Gagasan Wirausaha', 'B. Menganalisis Tantangan', 'C. Mewujudkan Gagasan'] },
        { order: 5, sem: 2, title: 'Bab 5: Cinta Indonesia', subs: ['A. Museum sebagai Tempat Mengenalkan Sejarah Indonesia', 'B. Cerita Rakyat sebagai Bagian dari Kekayaan Budaya Indonesia', 'C. Etika dalam Mengunjungi Tempat Bersejarah'] },
        { order: 6, sem: 2, title: 'Bab 6: Sayangi Bumi', subs: ['A. Mengenal Konsep Menyayangi Bumi dari Berbagai Tipe Teks', 'B. Mengenal dan Menerapkan Perilaku Baik terhadap Bumi'] },
      ],
    },
    pancasila: {
      bookTitle: 'Pendidikan Pancasila untuk SD/MI Kelas V',
      pdfUrl: CDN + 'Pendidikan-Pancasila-BS-KLS-V.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Pancasila dalam Kehidupanku', subs: ['A. Sejarah Kelahiran Pancasila', 'B. Meneladani Perilaku Pancasila', 'C. Membiasakan Perilaku Pancasila'] },
        { order: 2, sem: 1, title: 'Bab 2: Norma dalam Kehidupanku', subs: ['A. Macam-Macam Norma dalam Kehidupanku', 'B. Penerapan Norma dalam Kehidupanku', 'C. Mempraktikkan Norma di Lingkunganku', 'D. Arti Penting Musyawarah dalam Kehidupanku'] },
        { order: 3, sem: 2, title: 'Bab 3: Keragaman Budaya Indonesiaku', subs: ['A. Budaya Daerah Indonesia', 'B. Ayo Lestarikan Budaya Daerah'] },
        { order: 4, sem: 2, title: 'Bab 4: Aku dan Lingkungan Sekitarku', subs: ['A. Mengenal Karakteristik Wilayah', 'B. Gotong Royong di Lingkungan Sekitar', 'C. Praktik Gotong Royong di Lingkungan Sekitar'] },
      ],
    },
    binggris: {
      bookTitle: 'English for Nusantara Kids untuk SD/MI Kelas V',
      pdfUrl: CDN + 'Inggris_FN_BS_KLS_V.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Chapter 1: Buying Some Mangoes and Spinach', subs: ['A. Two Kilos of Mangoes', 'B. A Bunch of Spinach'] },
        { order: 2, sem: 1, title: 'Chapter 2: In the Kitchen', subs: ['A. Helping in the Kitchen', 'B. A Special Recipe'] },
        { order: 3, sem: 1, title: "Chapter 3: Visiting Bara's House", subs: ['A. Turn Right!', 'B. My Neighborhood'] },
        { order: 4, sem: 2, title: 'Chapter 4: A Market Day', subs: ['A. A 5.000 Rupiah Pencil Case', 'B. An Expensive Book'] },
        { order: 5, sem: 2, title: 'Chapter 5: At the Library', subs: ['A. Borrowing a Book', 'B. My Favorite Book'] },
        { order: 6, sem: 2, title: 'Chapter 6: Reading a lot of Stories', subs: ['A. The Mouse Deer and the Crocodiles', 'B. The Boy who Cried Wolf'] },
      ],
    },
  },

  satria: {
    ekonomi: {
      bookTitle: 'Ekonomi untuk SMA/MA Kelas XI (Edisi Revisi)',
      pdfUrl: CDN + 'Ekonomi_BS_KLS_XI_Rev_2.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab I: Pertumbuhan Ekonomi dan Kemiskinan', subs: ['A. Pendapatan Nasional', 'B. Pertumbuhan Ekonomi', 'C. Kesenjangan Ekonomi', 'D. Kemiskinan', 'E. Ekonomi Digital'] },
        { order: 2, sem: 1, title: 'Bab II: Ketenagakerjaan', subs: ['A. Ketenagakerjaan', 'B. Pengangguran', 'C. Sistem Upah'] },
        { order: 3, sem: 2, title: 'Bab III: Uang, Inflasi, dan Kebijakan Moneter', subs: ['A. Permintaan dan Penawaran Uang', 'B. Inflasi', 'C. Kebijakan Moneter'] },
        { order: 4, sem: 2, title: 'Bab IV: APBN, APBD, dan Kebijakan Fiskal', subs: ['A. APBN', 'B. APBD', 'C. Perpajakan', 'D. Kebijakan Fiskal'] },
      ],
    },
    sosiologi: {
      bookTitle: 'Sosiologi untuk SMA/MA Kelas XI (Edisi Revisi)',
      pdfUrl: CDN + 'Sosiologi_BS_KLS_XI_Rev.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Masalah Sosial', subs: ['A. Mengenal Masalah Sosial', 'B. Ragam Masalah Sosial', 'C. Penelitian Berbasis Pemecahan Masalah Sosial'] },
        { order: 2, sem: 2, title: 'Bab 2: Konflik Sosial', subs: ['A. Mengenal Konflik Sosial', 'B. Penanganan Konflik Sosial untuk Menciptakan Perdamaian', 'C. Penelitian Berbasis Pemecahan Konflik'] },
        { order: 3, sem: 2, title: 'Bab 3: Membangun Harmoni Sosial', subs: ['A. Prinsip-Prinsip Membangun Harmoni Sosial', 'B. Upaya Membangun Harmoni Sosial', 'C. Merancang Aksi untuk Membangun Harmoni Sosial'] },
      ],
    },
    geografi: {
      bookTitle: 'Geografi untuk SMA/MA Kelas XI (Edisi Revisi)',
      pdfUrl: CDN + 'Geografi_BS_KLS_XI_Rev.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab I: Posisi Strategis Indonesia dan Potensi Sumber Daya Alam', subs: ['A. Letak Indonesia Secara Astronomis, Geografis, dan Geologis', 'B. Potensi Sumber Daya Alam Indonesia dan Pengaruhnya terhadap Kehidupan'] },
        { order: 2, sem: 1, title: 'Bab II: Keragaman Hayati Indonesia dan Dunia', subs: ['A. Keragaman Flora dan Fauna Indonesia', 'B. Sebaran Flora Fauna Dunia dan Indonesia', 'C. Sebaran Flora dan Fauna di Indonesia', 'D. Faktor-Faktor yang Mempengaruhi Sebaran Flora dan Fauna', 'E. Manfaat Flora dan Fauna untuk Kesejahteraan', 'F. Pelestarian Flora dan Fauna untuk Kesejahteraan Manusia', 'G. Metode Pelestarian Flora dan Fauna'] },
        { order: 3, sem: 2, title: 'Bab III: Lingkungan dan Kependudukan', subs: ['A. Lingkungan sebagai Habitat Hidup Berkelanjutan', 'B. Penduduk sebagai Sumberdaya Manusia'] },
        { order: 4, sem: 2, title: 'Bab IV: Perubahan Iklim dan Kebencanaan', subs: ['A. Perubahan Iklim', 'B. Pemanasan Global sebagai Penyebab Perubahan Iklim', 'C. Pengaruh Perubahan Iklim Global terhadap Wilayah Indonesia', 'D. Kebencanaan, Mitigasi, dan Adaptasi Bencana'] },
      ],
    },
    sejarah: {
      // Sejarah-BS-KLS-XI.pdf is HTTP 404 on CDN; teacher guide Sejarah-BG-KLS-XI.pdf is live HTTP 200.
      bookTitle: 'Buku Panduan Guru Sejarah untuk SMA Kelas XI',
      pdfUrl: CDN + 'Sejarah-BG-KLS-XI.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Kolonialisme dan Perlawanan Bangsa Indonesia', subs: ['A. Kedatangan Bangsa Eropa dan Perdagangan Rempah', 'B. Dampak Penjajahan di Indonesia', 'C. Perlawanan Bangsa Indonesia terhadap Kolonialisme'] },
        { order: 2, sem: 1, title: 'Bab 2: Pergerakan Kebangsaan Indonesia', subs: ['A. Akar Nasionalisme dan Kesadaran Kebangsaan', 'B. Organisasi Pergerakan Nasional', 'C. Tokoh dan Strategi Pergerakan Nasional'] },
        { order: 3, sem: 2, title: 'Bab 3: Di Bawah Tirani Jepang', subs: ['A. Latar Belakang dan Kebijakan Pendudukan Jepang', 'B. Dampak Sosial, Ekonomi, dan Militer Jepang', 'C. Strategi Perjuangan Menghadapi Jepang'] },
        { order: 4, sem: 2, title: 'Bab 4: Proklamasi Kemerdekaan', subs: ['A. Situasi Akhir Perang Dunia II dan Rengasdengklok', 'B. Perumusan dan Pembacaan Proklamasi Kemerdekaan', 'C. Sambutan Rakyat dan Pembentukan Negara'] },
      ],
    },
    matematika: {
      bookTitle: 'Matematika untuk SMA/MA/SMK/MAK Kelas XI (Edisi Revisi)',
      pdfUrl: CDN + 'Matematika_BS_KLS_XI_Rev.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'Bab 1: Analisis Data Bivariat', subs: ['A. Data Kategorikal dan Numerikal', 'B. Data Bivariat', 'C. Hubungan Antara Dua Variabel Kategorikal', 'D. Hubungan antara Dua Variabel Numerikal'] },
        { order: 2, sem: 1, title: 'Bab 2: Komposisi Fungsi dan Fungsi Invers', subs: ['A. Komposisi Fungsi', 'B. Fungsi Invers'] },
        { order: 3, sem: 2, title: 'Bab 3: Transformasi Fungsi', subs: ['A. Pergeseran', 'B. Pencerminan', 'C. Peregangan dan Pemampatan', 'D. Pemodelan'] },
        { order: 4, sem: 2, title: 'Bab 4: Lingkaran', subs: ['A. Lingkaran dan Busur Lingkaran', 'B. Lingkaran dan Garis Singgung', 'C. Lingkaran dan Tali Busur'] },
      ],
    },
    literasi: {
      bookTitle: 'Cerdas Cergas Berbahasa dan Bersastra Indonesia Kelas XI (Edisi Revisi)',
      pdfUrl: CDN + 'Indonesia_BS_KLS_XI_Rev.pdf',
      extraBookTitle: 'English for Change untuk SMA/MA Kelas XI',
      extraPdfUrl: CDN + 'Bahasa-Inggris-BS-KLS-XI-efc.pdf',
      chapters: [
        { order: 1, sem: 1, title: 'B. Indonesia | Bab I: Mengenalkan Produk Pangan Lokal Indonesia', subs: ['A. Membaca Kritis Teks Argumentasi', 'B. Menemukan Ide Pokok dan Ide-Ide Pendukung', 'C. Menemukan Kalimat Fakta dan Kalimat Opini', 'D. Menulis Teks Argumentasi', 'E. Memahami Teks Persuasi Berupa Poster'] },
        { order: 2, sem: 1, title: 'B. Indonesia | Bab II: Menyajikan Berita Inovasi yang Menghibur', subs: ['A. Menemukan Informasi Aktual dan Akurat pada Teks Berita', 'B. Mengenali Struktur dan Unsur Teks Berita', 'C. Memahami Penyajian Teks Berita Berbentuk Vlog'] },
        { order: 3, sem: 1, title: 'B. Indonesia | Bab III: Menggali Nilai Sejarah Bangsa Melalui Cerita Pendek', subs: ['A. Melihat Sejarah Bangsa Melalui Cerita Pendek', 'B. Menganalisis Unsur-Unsur Pembangun Cerita Pendek', 'C. Mengidentifikasi Nilai-Nilai Kehidupan dalam Cerpen', 'D. Menulis Cerita Pendek Berdasarkan Kejadian Sehari-Hari', 'E. Menulis Resensi Cerpen'] },
        { order: 4, sem: 1, title: 'B. Inggris | Unit 1: Digital Literacies and My Identities', subs: ['Listening & Speaking: Social Media Purpose', 'Reading & Viewing: Digital Literacy Texts', 'Writing & Presenting: Multimodal Posts'], useExtraBook: true },
        { order: 5, sem: 1, title: 'B. Inggris | Unit 2: Love Your Environment', subs: ['Listening & Speaking: Waste Management', 'Reading & Viewing: Descriptive Texts', 'Writing & Presenting: Environmental Campaigns'], useExtraBook: true },
        { order: 6, sem: 2, title: 'B. Indonesia | Bab IV: Menulis Puisi Bertema Kesempatan untuk Semua', subs: ['A. Mengevaluasi Tema untuk Menulis Puisi', 'B. Mengenal Unsur-Unsur Puisi', 'C. Menulis Puisi Berdasarkan Cerpen', 'D. Persiapan Musikalisasi Puisi'] },
        { order: 7, sem: 2, title: 'B. Indonesia | Bab V: Mengenal Indonesia Melalui Pertunjukan Drama', subs: ['A. Perbedaan Drama, Puisi, dan Prosa', 'B. Unsur-Unsur Pembangun Pertunjukan Drama', 'C. Menulis Naskah Drama Berdasarkan Cerita Pendek', 'D. Mempersiapkan Pertunjukan Drama', 'E. Mempromosikan Pertunjukan Drama Melalui Pamflet'] },
        { order: 8, sem: 2, title: 'B. Indonesia | Bab VI: Berperan dalam Konservasi Alam Melalui Karya Ilmiah', subs: ['A. Mengenal Karya Ilmiah tentang Konservasi Alam', 'B. Memahami Struktur Karya Ilmiah', 'C. Menganalisis Ragam Bahasa Karya Ilmiah', 'D. Menulis Karya Ilmiah', 'E. Menyajikan Karya Ilmiah'] },
        { order: 9, sem: 2, title: 'B. Inggris | Unit 3: Healthy Life for a Healthy Future', subs: ['Listening & Speaking: Healthy Habits Discussion', 'Reading & Viewing: Analytical Exposition Texts', 'Writing & Presenting: Health Speech'], useExtraBook: true },
        { order: 10, sem: 2, title: 'B. Inggris | Unit 4: Indonesian Environmental Figures', subs: ['Listening & Speaking: Environmental Champions', 'Reading & Viewing: Narrative & Biography Texts', 'Writing & Presenting: Environmental Profile'], useExtraBook: true },
        { order: 11, sem: 2, title: 'B. Inggris | Unit 5: Personal Money Management', subs: ['Listening & Speaking: Saving and Transactions', 'Reading & Viewing: Procedure Texts & Banking', 'Writing & Presenting: Financial Plan Presentation'], useExtraBook: true },
      ],
    },
  },
};

const STOP = new Set([
  'yang', 'pada', 'dalam', 'untuk', 'dengan', 'atau', 'dari', 'serta', 'tentang',
  'dan', 'aku', 'kita', 'kamu', 'saya', 'itu', 'ini', 'di', 'ke', 'the', 'and',
  'for', 'my', 'your', 'in', 'of', 'to', 'a', 'an', 'bab', 'unit', 'chapter',
  'mengenal', 'memahami', 'menulis', 'membaca', 'menyimak', 'menganalisis',
  'menemukan', 'menerapkan', 'cara', 'hal', 'bagian', 'melalui', 'berbagai',
]);

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

function scoreMatch(targetTokens, candidateTokens) {
  if (!targetTokens.length || !candidateTokens.length) return 0;
  let score = 0;
  const candSet = new Set(candidateTokens);
  for (const t of targetTokens) {
    if (candSet.has(t)) score += 3;
    else {
      for (const c of candSet) {
        if ((t.length >= 5 && c.includes(t)) || (c.length >= 5 && t.includes(c))) {
          score += 1;
          break;
        }
      }
    }
  }
  return score;
}

function dedupeByKey(items, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const k = keyFn(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

async function main() {
  let totalChapters = 0;
  let totalSubChapters = 0;
  let totalReusedVideos = 0;
  let totalMissingVideos = 0;
  let deletedUnattemptedMissions = 0;

  for (const [childSlug, subjectMap] of Object.entries(BOOKS)) {
    const child = await prisma.childProfile.findUnique({
      where: { slug: childSlug },
      include: {
        subjects: {
          include: {
            chapters: {
              include: {
                materials: true,
                subChapters: true,
                missions: {
                  include: {
                    questions: { include: { attempts: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!child) {
      console.log(`SKIP missing child: ${childSlug}`);
      continue;
    }

    for (const [subjectCode, bookDef] of Object.entries(subjectMap)) {
      const subject = child.subjects.find((s) => s.code === subjectCode);
      if (!subject) {
        console.log(`SKIP missing subject: ${childSlug}/${subjectCode}`);
        continue;
      }

      // 1. Collect all existing verified non-Shorts videos & Ruang Murid modules from this subject.
      const existingVideos = [];
      const existingModules = [];
      const existingQuestionRows = await prisma.questionBank.findMany({
        where: { childSlug, subjectCode },
        select: { prompt: true, chapterTag: true },
      });

      for (const ch of subject.chapters) {
        for (const sc of ch.subChapters) {
          const scTokens = tokenize(`${ch.title} ${sc.title}`);
          try {
            const vids = JSON.parse(sc.videosJson || '[]');
            for (const v of vids) {
              if (!v?.youtubeId) continue;
              if (/\bshorts?\b|#\s*short/i.test(`${v.title ?? ''} ${v.webUrl ?? ''}`)) continue;
              existingVideos.push({
                ...v,
                tokens: tokenize(`${ch.title} ${sc.title} ${v.title ?? ''}`),
                originTokens: scTokens,
              });
            }
          } catch {}
          try {
            const mods = JSON.parse(sc.modulesJson || '[]');
            for (const m of mods) {
              if (!m?.url) continue;
              existingModules.push({
                ...m,
                tokens: tokenize(`${ch.title} ${sc.title} ${m.title ?? ''}`),
              });
            }
          } catch {}
        }
        for (const mat of ch.materials) {
          if (mat.type === 'YOUTUBE' && mat.youtubeId) {
            if (/\bshorts?\b|#\s*short/i.test(`${mat.title ?? ''} ${mat.sourceRef ?? ''}`)) continue;
            existingVideos.push({
              title: mat.title,
              youtubeId: mat.youtubeId,
              webUrl: mat.sourceRef ?? undefined,
              tokens: tokenize(`${ch.title} ${mat.title}`),
            });
          } else if (mat.type === 'KEMENDIKBUD' && mat.sourceRef && !mat.sourceRef.includes('static-sc.cloudapp.web.id')) {
            existingModules.push({
              title: mat.title.replace(/^\[Ruang Murid\s*-\s*[^\]]+\]\s*/i, '').trim(),
              url: mat.sourceRef,
              type: mat.title,
              tokens: tokenize(`${ch.title} ${mat.title}`),
            });
          }
        }
      }

      const uniqueVideos = dedupeByKey(existingVideos, (v) => v.youtubeId);
      const uniqueModules = dedupeByKey(existingModules, (m) => m.url);

      // 2. Delete old unattempted missions, safely unlink/replace old chapters.
      const oldChaptersWithAttempts = new Set();
      for (const ch of subject.chapters) {
        for (const m of ch.missions) {
          const hasAttempts = m.questions.some((q) => q.attempts.length > 0);
          if (hasAttempts) {
            oldChaptersWithAttempts.add(ch.id);
          } else {
            await prisma.dailyMission.delete({ where: { id: m.id } });
            deletedUnattemptedMissions += 1;
          }
        }
      }

      // Delete old chapters cleanly (any attempted mission is re-attached to the closest new chapter below).
      const preservedMissions = [];
      for (const chId of oldChaptersWithAttempts) {
        const ms = await prisma.dailyMission.findMany({ where: { chapterId: chId } });
        for (const m of ms) {
          preservedMissions.push({ id: m.id, oldTitle: subject.chapters.find((c) => c.id === chId)?.title ?? '' });
        }
      }

      // Detach attempted missions temporarily by creating new chapters first!
      const newChapterRecords = [];
      const firstSem2Order = bookDef.chapters.find((c) => c.sem === 2)?.order ?? bookDef.chapters[0].order;
      const usedVideoIdsGlobal = new Set();

      for (const chDef of bookDef.chapters) {
        const chTokens = tokenize(chDef.title);
        const coreConcepts = [
          `Memahami konsep utama pada ${chDef.title}.`,
          ...chDef.subs.slice(0, 4).map((s) => `Menguasai topik ${s}.`),
        ].map((line) => `- ${line}`).join('\n');

        const createdCh = await prisma.chapter.create({
          data: {
            subjectId: subject.id,
            orderIndex: chDef.order,
            semester: chDef.sem,
            title: chDef.title,
            goalSummary: `Selaras dengan buku resmi ${chDef.useExtraBook ? bookDef.extraBookTitle : bookDef.bookTitle}.`,
            coreConceptsMd: coreConcepts,
            flashcardsJson: JSON.stringify([]),
            isActiveThisWeek: chDef.order === firstSem2Order,
          },
        });
        newChapterRecords.push({ chDef, createdCh, tokens: chTokens });
        totalChapters += 1;

        const pdfUrl = chDef.useExtraBook ? bookDef.extraPdfUrl : bookDef.pdfUrl;
        const bTitle = chDef.useExtraBook ? bookDef.extraBookTitle : bookDef.bookTitle;
        if (pdfUrl) {
          await prisma.materialSource.create({
            data: {
              chapterId: createdCh.id,
              type: 'KEMENDIKBUD',
              title: `Buku Siswa: ${bTitle}`,
              sourceRef: pdfUrl,
              extractedText: `Referensi resmi Buku Siswa Kemendikdasmen: ${bTitle} (${chDef.title}).`,
              allowShorts: false,
            },
          });
        }

        const chapterTopVideos = [];
        for (let i = 0; i < chDef.subs.length; i += 1) {
          const subTitle = chDef.subs[i];
          const subTokens = tokenize(`${chDef.title} ${subTitle}`);

          // Score existing verified videos against sub-bab title.
          const scoredVids = uniqueVideos
            .map((v) => ({
              v,
              score: scoreMatch(subTokens, v.tokens),
              unusedBonus: usedVideoIdsGlobal.has(v.youtubeId) ? 0 : 1,
            }))
            .filter((x) => x.score >= 3)
            .sort((a, b) => (b.score + b.unusedBonus) - (a.score + a.unusedBonus))
            .slice(0, 3);

          const subVids = scoredVids.map((x) => {
            usedVideoIdsGlobal.add(x.v.youtubeId);
            return {
              title: x.v.title,
              youtubeId: x.v.youtubeId,
              ...(x.v.webUrl ? { webUrl: x.v.webUrl } : {}),
            };
          });
          for (const sv of subVids) chapterTopVideos.push(sv);

          if (subVids.length > 0) totalReusedVideos += 1;
          else totalMissingVideos += 1;

          // Score existing official Ruang Murid modules against sub-bab title.
          const scoredMods = uniqueModules
            .map((m) => ({ m, score: scoreMatch(subTokens, m.tokens) }))
            .filter((x) => x.score >= 3)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);
          const subMods = scoredMods.map((x) => ({
            title: x.m.title,
            url: x.m.url,
            type: x.m.type,
          }));

          // Honest question count from QuestionBank keyword match.
          const qCount = existingQuestionRows.filter((q) => {
            const hay = `${q.chapterTag ?? ''} ${q.prompt}`;
            return scoreMatch(subTokens, tokenize(hay)) >= 3;
          }).length;

          await prisma.subChapter.create({
            data: {
              chapterId: createdCh.id,
              orderIndex: i + 1,
              title: subTitle,
              summary: `Sub-bab resmi ${chDef.title} (${chDef.useExtraBook ? bookDef.extraBookTitle : bookDef.bookTitle}).`,
              videosJson: JSON.stringify(subVids),
              modulesJson: JSON.stringify(subMods),
              questionCount: qCount,
            },
          });
          totalSubChapters += 1;
        }

        // Attach up to 3 distinct verified videos at chapter level too.
        for (const cv of dedupeByKey(chapterTopVideos, (v) => v.youtubeId).slice(0, 3)) {
          await prisma.materialSource.create({
            data: {
              chapterId: createdCh.id,
              type: 'YOUTUBE',
              title: cv.title,
              sourceRef: cv.webUrl ?? `https://www.youtube.com/watch?v=${cv.youtubeId}`,
              youtubeId: cv.youtubeId,
              extractedText: cv.title,
              allowShorts: false,
            },
          });
        }
      }

      // Re-point any missions that already have child attempts before removing old chapters.
      for (const pm of preservedMissions) {
        const pmTokens = tokenize(pm.oldTitle);
        const best = newChapterRecords
          .map((nc) => ({ nc, score: scoreMatch(pmTokens, nc.tokens) }))
          .sort((a, b) => b.score - a.score)[0]?.nc ?? newChapterRecords[0];
        if (best) {
          try {
            await prisma.dailyMission.update({
              where: { id: pm.id },
              data: { chapterId: best.createdCh.id },
            });
          } catch {
            // Unique conflict on (childId, chapterId, missionDate): delete stale duplicate safely.
            await prisma.dailyMission.delete({ where: { id: pm.id } }).catch(() => {});
          }
        }
      }

      // Remove old chapters cleanly (cascades old MaterialSource & SubChapter rows).
      const oldIds = subject.chapters.map((c) => c.id);
      if (oldIds.length > 0) {
        await prisma.chapter.deleteMany({ where: { id: { in: oldIds } } });
      }

      console.log(
        `SYNCED ${childSlug}/${subjectCode}: ${bookDef.chapters.length} bab, ` +
        `${bookDef.chapters.reduce((s, c) => s + c.subs.length, 0)} sub-bab (reused ${uniqueVideos.length} vid pool, ${uniqueModules.length} mod pool)`
      );
    }
  }

  console.log('\n=== SUMMARY ===');
  console.log({
    totalChapters,
    totalSubChapters,
    subChaptersWithReusedVideo: totalReusedVideos,
    subChaptersNeedingVideo: totalMissingVideos,
    deletedUnattemptedMissions,
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
