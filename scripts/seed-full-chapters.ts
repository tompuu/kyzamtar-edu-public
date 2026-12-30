import { PrismaClient } from '@prisma/client';

interface FullChapterDef {
  orderIndex: number;
  semester: 1 | 2;
  title: string;
  goalSummary: string;
  coreConceptsMd: string;
  flashcards?: Array<{ term: string; meaning: string }>;
  isActiveThisWeek?: boolean;
}

const FULL_CHAPTERS: Record<string, Record<string, FullChapterDef[]>> = {
  farid: {
    ipas: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Keajaiban Tubuhku',
        goalSummary: 'Mengenal pancaindra manusia, fungsi tiap bagian tubuh, dan cara menjaganya.',
        coreConceptsMd:
          '- Manusia memiliki lima indra: mata, telinga, hidung, lidah, dan kulit.\n- Mata untuk melihat, telinga untuk mendengar, hidung untuk mencium bau, lidah untuk mengecap rasa, dan kulit untuk meraba.\n- Menjaga kebersihan dan pola makan bergizi membantu pancaindra bekerja dengan baik.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Bab 2: Dahulu, Kini, dan Nanti',
        goalSummary: 'Memahami perubahan cara hidup, tradisi, dan perkembangan diri dari waktu ke waktu.',
        coreConceptsMd:
          '- Setiap anak mengalami pertumbuhan dari bayi, balita, hingga masa sekolah.\n- Kebiasaan dan alat rumah tangga dapat berubah seiring perkembangan teknologi.\n- Kenangan dan tradisi keluarga tetap dijaga meski zaman terus berkembang.',
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Bab 3: Peduli dan Berbagi',
        goalSummary: 'Mengenal peran, tugas, dan tanggung jawab dalam keluarga dan masyarakat.',
        coreConceptsMd:
          '- Setiap anggota keluarga memiliki peran yang saling melengkapi.\n- Saling membantu dan berbagi membuat suasana rumah dan kelas menjadi rukun.\n- Menjalankan tugas harian di rumah melatih kemandirian sejak kecil.',
      },
      {
        orderIndex: 4,
        semester: 1,
        title: 'Bab 4: Siklus Hidup yang Menakjubkan',
        goalSummary: 'Mengenal siklus hidup hewan dan tumbuhan serta metamorfosis.',
        coreConceptsMd:
          '- Siklus hidup adalah tahapan pertumbuhan makhluk hidup dari awal hingga dewasa.\n- Metamorfosis sempurna memiliki tahap kepompong, contohnya kupu-kupu dan katak.\n- Hewan seperti ayam dan kucing mengalami pertumbuhan tanpa tahap kepompong.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Bab 5: Bijak Berbelanja Kebutuhan',
        goalSummary: 'Membedakan kebutuhan dan keinginan serta memahami fungsi uang.',
        coreConceptsMd:
          '- Kebutuhan adalah hal pokok yang harus dipenuhi, sedangkan keinginan boleh ditunda.\n- Uang berfungsi sebagai alat tukar yang sah dalam kegiatan jual beli.\n- Membiasakan menabung melatih anak mengelola uang jajan dengan bijak.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 6: Energi, sang Pemberi Kekuatan',
        goalSummary: 'Mengenal sumber energi, perubahan bentuk energi, dan cara menghemat listrik.',
        coreConceptsMd:
          '- Matahari, angin, air, dan listrik adalah sumber energi dalam kehidupan sehari-hari.\n- Energi listrik dapat berubah menjadi energi cahaya, panas, bunyi, dan gerak.\n- Mematikan lampu dan kipas saat tidak dipakai membantu menghemat energi.',
      },
      {
        orderIndex: 7,
        semester: 2,
        title: 'Bab 7: Jejak Penjelajah',
        goalSummary: 'Mengenal arah mata angin, denah lingkungan, dan ragam bentang alam.',
        coreConceptsMd:
          '- Arah mata angin utama adalah utara, timur, selatan, dan barat.\n- Denah membantu kita menemukan letak rumah, sekolah, dan fasilitas umum.\n- Indonesia memiliki beragam bentang alam seperti gunung, sungai, pantai, dan dataran rendah.',
      },
      {
        orderIndex: 8,
        semester: 2,
        title: 'Wujud Zat dan Perubahannya',
        goalSummary: 'Mengenal sifat benda padat, cair, dan gas serta perubahan wujud sederhana.',
        coreConceptsMd:
          '- Benda padat memiliki bentuk dan volume tetap.\n- Benda cair mengikuti bentuk wadahnya dan mengalir dari tempat tinggi ke rendah.\n- Benda gas mengisi seluruh ruang yang ditempatinya.\n- Pemanasan menyebabkan mencair dan menguap, pendinginan menyebabkan membeku.',
        isActiveThisWeek: true,
      },
    ],
    matematika: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Bilangan Cacah sampai 1.000',
        goalSummary: 'Membaca, menulis, membandingkan, dan menghitung bilangan cacah sampai 1.000.',
        coreConceptsMd:
          '- Nilai tempat bilangan tiga angka terdiri atas ratusan, puluhan, dan satuan.\n- Penjumlahan dan pengurangan dapat dihitung dengan cara bersusun sesuai nilai tempat.\n- Perkalian dan pembagian dasar memudahkan hitung cepat dalam soal cerita.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Perkalian sebagai Penjumlahan Berulang',
        goalSummary: 'Memahami perkalian dasar sebagai penjumlahan berulang dari kelompok bilangan yang sama.',
        coreConceptsMd:
          '- 3 x 4 artinya 4 ditambah 4 ditambah 4 sama dengan 12.\n- Bilangan apa pun dikalikan 1 hasilnya bilangan itu sendiri.\n- Bilangan apa pun dikalikan 0 hasilnya 0.\n- Sifat pertukaran: 2 x 5 sama dengan 5 x 2.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Bab 2: Kalimat Matematika',
        goalSummary: 'Menyelesaikan kalimat matematika penjumlahan dan pengurangan sederhana.',
        coreConceptsMd:
          '- Kalimat matematika menghubungkan angka dengan tanda tambah (+), kurang (-), dan sama dengan (=).\n- Bilangan yang belum diketahui dapat dicari dengan operasi kebalikannya.\n- Membaca soal cerita dengan teliti membantu menentukan operasi hitung yang tepat.',
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Bab 3: Pengukuran Panjang dan Berat',
        goalSummary: 'Mengenal satuan baku panjang (cm, m) dan berat (g, kg) serta hubungannya.',
        coreConceptsMd:
          '- Panjang diukur dengan penggaris atau meteran dalam satuan cm dan m (1 m = 100 cm).\n- Berat diukur dengan timbangan dalam satuan gram dan kilogram (1 kg = 1.000 g).\n- Pilih satuan yang sesuai dengan ukuran benda yang diukur.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Bab 4: Unsur-Unsur Bangun Datar',
        goalSummary: 'Mengenal sisi, sudut, dan garis sejajar atau tegak lurus pada bangun datar.',
        coreConceptsMd:
          '- Bangun datar dibatasi oleh ruas garis lurus yang disebut sisi.\n- Sudut terbentuk dari pertemuan dua garis pada satu titik sudut.\n- Sudut siku-siku besarnya tepat 90 derajat seperti pojok buku tulis.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 5: Penyajian Data dalam Tabel',
        goalSummary: 'Mengurutkan, membandingkan, dan menyajikan data sederhana dalam bentuk tabel.',
        coreConceptsMd:
          '- Data dikumpulkan dengan menghitung atau mencatat jumlah benda secara teliti.\n- Tabel membantu membaca data terbanyak, tersedikit, dan selisih antar kategori.\n- Turus memudahkan pencatatan data dalam kelompok lima.',
      },
    ],
    bindo: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Ayo, Main!',
        goalSummary: 'Memahami bacaan tentang permainan anak serta penggunaan huruf kapital dan tanda baca.',
        coreConceptsMd:
          '- Huruf kapital dipakai di awal kalimat dan pada nama orang.\n- Kalimat berita diakhiri titik (.) dan kalimat tanya diakhiri tanda tanya (?).\n- Cerita permainan melatih sportivitas dan kerja sama bersama teman.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Bab 2: Kawan Seiring',
        goalSummary: 'Mengenal kalimat aktif, kata hubung sederhana, dan pesan persahabatan.',
        coreConceptsMd:
          '- Kalimat lengkap memiliki subjek, predikat, dan objek atau keterangan.\n- Kata penghubung seperti dan, tetapi, atau karena menyambung dua gagasan.\n- Membaca nyaring membantu melatih intonasi dan pemahaman cerita.',
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Bab 3: Pengobar Semangat',
        goalSummary: 'Memahami teks motivasi, puisi pendek, dan rima sederhana.',
        coreConceptsMd:
          '- Rima adalah pengulangan bunyi yang serupa pada akhir baris puisi.\n- Ide pokok paragraf adalah gagasan utama yang dibahas dalam paragraf tersebut.\n- Mengungkapkan pendapat dilakukan dengan bahasa yang sopan dan jelas.',
      },
      {
        orderIndex: 4,
        semester: 1,
        title: 'Bab 4: Senyum di Sekitarku',
        goalSummary: 'Membedakan kalimat aktif dan pasif serta memahami cerita pengalaman.',
        coreConceptsMd:
          '- Paragraf terdiri atas kalimat utama dan kalimat penjelas.\n- Tanda koma (,) digunakan untuk memisahkan rincian dalam kalimat.\n- Menyimak cerita teman membantu menangkap informasi penting.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Bab 5: Bola-Bola Cokelat',
        goalSummary: 'Memahami teks prosedur sederhana, poster, dan kosakata jual beli.',
        coreConceptsMd:
          '- Teks prosedur menjelaskan langkah-langkah membuat atau melakukan sesuatu secara berurutan.\n- Kalimat perintah atau ajakan sering digunakan pada petunjuk kerja.\n- Poster memakai kalimat singkat, jelas, dan mudah dibaca.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 6: Tersesat',
        goalSummary: 'Memahami informasi petunjuk arah dan kalimat larangan atau imbauan.',
        coreConceptsMd:
          '- Petunjuk arah memakai kata depan seperti di, ke, dan dari yang ditulis terpisah dari tempat.\n- Informasi penting dalam cerita dapat dicari lewat pertanyaan apa, siapa, di mana, dan mengapa.\n- Tetap tenang dan meminta bantuan petugas resmi adalah langkah aman saat tersesat.',
      },
      {
        orderIndex: 7,
        semester: 2,
        title: 'Bab 7: Aku dan si Merah',
        goalSummary: 'Memahami cerita fiksi hewan serta penggunaan kata sifat dan tanda seru.',
        coreConceptsMd:
          '- Tanda seru (!) dipakai pada akhir kalimat perintah atau ungkapan kagum.\n- Kata sifat menjelaskan keadaan tokoh atau benda, seperti ramah, rajin, atau bersih.\n- Mengurutkan peristiwa cerita membantu memahami alur awal, tengah, dan akhir.',
      },
      {
        orderIndex: 8,
        semester: 2,
        title: 'Ide Pokok Paragraf dan Tanda Baca',
        goalSummary: 'Menemukan ide pokok bacaan pendek dan memakai tanda titik, koma, serta tanda tanya.',
        coreConceptsMd:
          '- Ide pokok adalah gagasan utama yang dibahas dalam sebuah paragraf.\n- Tanda titik (.) dipakai di akhir kalimat berita.\n- Tanda koma (,) memisahkan unsur rincian dalam kalimat.\n- Tanda tanya (?) dipakai di akhir kalimat pertanyaan.',
        isActiveThisWeek: true,
      },
    ],
    pancasila: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Aku Anak Indonesia',
        goalSummary: 'Mengenal identitas diri, alamat rumah, dan keragaman suku di sekitar.',
        coreConceptsMd:
          '- Setiap anak memiliki identitas seperti nama, usia, keluarga, dan tempat tinggal.\n- Menghormati teman dari suku dan daerah berbeda menjaga persatuan.\n- Semboyan Bhinneka Tunggal Ika berarti berbeda-beda tetapi tetap satu jua.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Bab 2: Aku Patuh Aturan',
        goalSummary: 'Memahami aturan di rumah dan sekolah serta hak dan kewajiban anak.',
        coreConceptsMd:
          '- Aturan dibuat agar kehidupan di rumah dan sekolah tertib dan aman.\n- Kewajiban adalah hal yang harus dilakukan, sedangkan hak adalah hal yang kita terima.\n- Melaksanakan kewajiban dengan jujur membuat suasana belajar menjadi nyaman.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Bab 3: Berbeda Itu Indah',
        goalSummary: 'Menghargai keberagaman budaya, bahasa daerah, dan kebiasaan teman.',
        coreConceptsMd:
          '- Indonesia kaya akan bahasa daerah, tarian, pakaian adat, dan makanan tradisional.\n- Tidak mengejek perbedaan fisik atau budaya adalah wujud sikap toleransi.\n- Musyawarah membantu menyelesaikan perbedaan pendapat dengan damai.',
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Aku, Keluarga, dan Kerja Sama',
        goalSummary: 'Memahami sikap saling menghormati, gotong royong, dan makna sila Pancasila.',
        coreConceptsMd:
          '- Kerja sama membuat pekerjaan berat menjadi lebih ringan dan cepat selesai.\n- Setiap warga rumah memiliki hak dan kewajiban yang saling melengkapi.\n- Menghargai perbedaan pendapat menjaga persatuan di kelas.\n- Kelima sila Pancasila menjadi pedoman sikap sehari-hari.',
        isActiveThisWeek: true,
      },
    ],
    binggris: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Food, Drinks, and Likes',
        goalSummary: 'Mengenal kosakata makanan, minuman, dan ungkapan suka/tidak suka.',
        coreConceptsMd:
          '- Gunakan "I like..." untuk menyatakan suka dan "I do not like..." untuk tidak suka.\n- Contoh kosakata: rice, bread, milk, water, orange juice, banana.\n- Latihan mengucapkan kalimat pendek dengan intonasi yang jelas.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Days, Time, and School Subjects',
        goalSummary: 'Mengenal nama hari, waktu sederhana, dan jadwal pelajaran di sekolah.',
        coreConceptsMd:
          '- Nama hari: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.\n- Menyebut jam tepat memakai "... o clock", misalnya "seven o clock".\n- Gunakan "On Monday, I study Math" untuk menceritakan jadwal sekolah.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Daily Activities and Rooms at Home',
        goalSummary: 'Menyebutkan ruangan di rumah dan aktivitas harian sederhana.',
        coreConceptsMd:
          '- Ruangan di rumah: bedroom, living room, kitchen, bathroom.\n- Aktivitas harian: wake up, take a bath, have breakfast, study, sleep.\n- Gunakan "I study in my bedroom" untuk menceritakan tempat kegiatan.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Places Around Town and Directions',
        goalSummary: 'Mengenal tempat umum di sekitar dan ungkapan posisi sederhana.',
        coreConceptsMd:
          '- Tempat umum: school, library, hospital, park, market, mosque.\n- Kata posisi: in, on, under, next to, behind, in front of.\n- Contoh kalimat: "The library is next to the school."',
      },
    ],
  },
  lutfi: {
    ipas: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Di Mana Indonesia Berada?',
        goalSummary: 'Memahami letak geografis dan astronomis Indonesia serta peta sederhana.',
        coreConceptsMd:
          '- Indonesia merupakan negara kepulauan yang terletak di antara dua samudra dan dua benua.\n- Negara maritim memiliki perairan luas yang kaya sumber daya laut.\n- Peta dilengkapi judul, legenda, arah mata angin, dan skala.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Bab 2: Majulah Daerahku!',
        goalSummary: 'Mengenal potensi ekonomi daerah, sumber daya alam, dan kegiatan ekonomi.',
        coreConceptsMd:
          '- Kegiatan ekonomi meliputi produksi, distribusi, dan konsumsi.\n- Potensi daerah dipengaruhi kondisi geografis seperti dataran tinggi, rendah, atau pesisir.\n- Produk unggulan daerah mendorong kesejahteraan masyarakat sekitar.',
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Harmoni dalam Ekosistem dan Rantai Makanan',
        goalSummary: 'Memahami hubungan produsen, konsumen, dan dekomposer dalam jaring makanan.',
        coreConceptsMd:
          '- Produsen seperti tumbuhan menghasilkan makanan sendiri melalui fotosintesis.\n- Konsumen memakan makhluk hidup lain sesuai tingkatannya.\n- Dekomposer menguraikan sisa makhluk hidup menjadi zat hara bagi tanah.\n- Gangguan pada satu populasi dapat memengaruhi keseimbangan ekosistem.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 1,
        title: 'Bab 4: Air Sumber Kehidupan',
        goalSummary: 'Memahami siklus air dan pentingnya menjaga ketersediaan air bersih.',
        coreConceptsMd:
          '- Siklus air terdiri atas penguapan (evaporasi), pengembunan (kondensasi), dan hujan (presipitasi).\n- Hutan dan daerah resapan membantu menyimpan cadangan air tanah.\n- Menghemat air bersih dan tidak membuang sampah ke sungai menjaga lingkungan.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Bab 5: Daerahku yang Bersejarah',
        goalSummary: 'Mengenal warisan budaya, situs sejarah, dan perjuangan tokoh daerah.',
        coreConceptsMd:
          '- Warisan budaya terdiri atas benda (candi, rumah adat) dan tak benda (tari, tradisi lisan).\n- Sejarah daerah membantu mengenal nilai perjuangan para pendahulu.\n- Melestarikan situs sejarah adalah tanggung jawab generasi muda.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 6: Perubahan pada Diriku',
        goalSummary: 'Memahami pertumbuhan manusia dan sistem organ tubuh dasar termasuk pernapasan.',
        coreConceptsMd:
          '- Manusia tumbuh dan berubah secara fisik sejak bayi, anak-anak, remaja, hingga dewasa.\n- Organ pernapasan manusia meliputi hidung, trakea, dan paru-paru.\n- Menjaga kebersihan, olahraga, dan menjauhi asap rokok menjaga kesehatan tubuh.',
      },
      {
        orderIndex: 7,
        semester: 2,
        title: 'Bab 7: Bermain dengan Cahaya',
        goalSummary: 'Memahami sifat-sifat cahaya dan cara kerja mata manusia.',
        coreConceptsMd:
          '- Cahaya merambat lurus, menembus benda bening, dapat dipantulkan, dibiaskan, dan diuraikan.\n- Cermin datar membentuk bayangan tegak dan sama besar.\n- Mata menangkap cahaya sehingga kita dapat melihat warna dan bentuk benda.',
      },
      {
        orderIndex: 8,
        semester: 2,
        title: 'Cahaya, Bunyi, dan Sistem Pernapasan Manusia',
        goalSummary: 'Mengenal sifat cahaya, perambatan bunyi, serta cara menjaga organ pernapasan.',
        coreConceptsMd:
          '- Cahaya merambat lurus, dapat dipantulkan, dibiaskan, dan menembus benda bening.\n- Bunyi dihasilkan benda bergetar dan merambat melalui zat padat, cair, maupun gas.\n- Paru-paru membutuhkan udara bersih; hindari asap dan rajin berolahraga.',
      },
    ],
    matematika: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Bilangan Cacah Sampai 100.000',
        goalSummary: 'Membaca, menulis, mengurutkan, dan mengoperasikan bilangan sampai 100.000.',
        coreConceptsMd:
          '- Nilai tempat bilangan lima angka: puluh ribuan, ribuan, ratusan, puluhan, satuan.\n- Operasi hitung campuran memperhatikan urutan tanda kurung, kali/bagi, lalu tambah/kurang.\n- Menaksir hasil hitung membantu memeriksa kewajaran jawaban soal cerita.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'KPK, FPB, dan Operasi Pecahan',
        goalSummary: 'Menentukan KPK/FPB dua bilangan dan menjumlahkan pecahan berpenyebut berbeda.',
        coreConceptsMd:
          '- KPK dipakai untuk soal jadwal bertemu lagi secara bersamaan.\n- FPB dipakai untuk membagi barang ke beberapa kelompok sama banyak.\n- Penjumlahan pecahan berpenyebut berbeda memerlukan penyamaan penyebut dengan KPK.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Bab 3: Bilangan Pecahan',
        goalSummary: 'Membandingkan, mengurutkan, menjumlahkan, dan mengurangkan pecahan.',
        coreConceptsMd:
          '- Pecahan senilai diperoleh dengan mengalikan atau membagi pembilang dan penyebut dengan bilangan sama.\n- Untuk membandingkan pecahan, samakan penyebutnya terlebih dahulu.\n- Sederhanakan hasil pecahan dengan membagi memakai FPB.',
      },
      {
        orderIndex: 4,
        semester: 1,
        title: 'Bab 4: Keliling Bangun Datar',
        goalSummary: 'Menghitung keliling persegi, persegi panjang, segitiga, dan bangun gabungan.',
        coreConceptsMd:
          '- Keliling adalah jumlah panjang seluruh sisi luar bangun datar.\n- Keliling persegi = 4 x sisi; keliling persegi panjang = 2 x (panjang + lebar).\n- Periksa satuan panjang setiap sisi agar sama sebelum dijumlahkan.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Bab 5: Luas Daerah Bangun Datar',
        goalSummary: 'Menghitung luas persegi, persegi panjang, segitiga, dan jajargenjang.',
        coreConceptsMd:
          '- Luas persegi = sisi x sisi; luas persegi panjang = panjang x lebar.\n- Luas segitiga = 1/2 x alas x tinggi.\n- Bangun gabungan dapat dihitung dengan memecahnya menjadi bangun sederhana.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 6: Sudut',
        goalSummary: 'Mengukur dan membedakan sudut lancip, siku-siku, tumpul, dan lurus.',
        coreConceptsMd:
          '- Sudut lancip kurang dari 90 derajat, siku-siku tepat 90 derajat.\n- Sudut tumpul berada antara 90 dan 180 derajat, sudut lurus tepat 180 derajat.\n- Busur derajat digunakan untuk mengukur besar sudut secara teliti.',
      },
      {
        orderIndex: 7,
        semester: 2,
        title: 'Bilangan Desimal, Sudut, dan Bangun Datar',
        goalSummary: 'Memahami ciri bangun datar, jenis sudut, dan perhitungan bilangan desimal.',
        coreConceptsMd:
          '- Persegi memiliki 4 sisi sama panjang dan 4 sudut siku-siku.\n- Jajargenjang memiliki dua pasang sisi sejajar yang sama panjang.\n- Operasi desimal meluruskan tanda koma sebelum dihitung.',
      },
      {
        orderIndex: 8,
        semester: 2,
        title: 'Bab 8: Data',
        goalSummary: 'Menyajikan dan membaca data menggunakan piktogram, tabel, dan diagram batang.',
        coreConceptsMd:
          '- Diagram batang memudahkan perbandingan nilai antar kategori secara visual.\n- Perhatikan skala pada sumbu tegak diagram sebelum menarik kesimpulan.\n- Tabel frekuensi merangkum berapa kali tiap nilai muncul.',
      },
      {
        orderIndex: 9,
        semester: 2,
        title: 'Bab 9: Bilangan Cacah Sampai 1.000.000',
        goalSummary: 'Membaca, membandingkan, dan menguraikan bilangan sampai satu juta.',
        coreConceptsMd:
          '- Bilangan enam angka memiliki nilai tempat ratus ribuan hingga satuan.\n- Tanda titik memisahkan setiap tiga angka dari kanan agar mudah dibaca.\n- Perbandingan bilangan dimulai dari nilai tempat paling kiri.',
      },
    ],
    bindo: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Aku yang Unik',
        goalSummary: 'Mengenal kata sifat, sinonim, antonim, dan kalimat majemuk setara.',
        coreConceptsMd:
          '- Sinonim adalah persamaan makna kata, sedangkan antonim adalah lawan kata.\n- Imbuhan pe- sering membentuk kata sifat atau kata benda pelaku.\n- Kalimat majemuk setara menghubungkan dua klausa dengan dan, tetapi, atau sedangkan.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Bab 2: Buku Jendela Dunia',
        goalSummary: 'Memahami unsur intrinsik cerita, majas sederhana, dan kalimat langsung.',
        coreConceptsMd:
          '- Unsur cerita mencakup tokoh, latar, alur, dan amanat.\n- Kalimat langsung memakai tanda petik ganda ("...").\n- Bagian buku meliputi sampul, daftar isi, isi buku, dan daftar pustaka.',
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Bab 3: Ekspresi Diri melalui Hobi',
        goalSummary: 'Memahami teks prosedur, imbuhan me-, -kan, -lah, dan surat pribadi.',
        coreConceptsMd:
          '- Teks prosedur menyusun tujuan, alat/bahan, dan langkah kerja berurutan.\n- Akhiran -lah dan -kan sering dipakai pada kalimat perintah yang santun.\n- Surat pribadi memakai bahasa akrab tetapi tetap sopan.',
      },
      {
        orderIndex: 4,
        semester: 1,
        title: 'Bab 4: Belajar Berwirausaha',
        goalSummary: 'Menemukan ide pokok paragraf, idiom sederhana, dan memahami teks wawancara.',
        coreConceptsMd:
          '- Ide pokok dapat berada di awal paragraf (deduktif) atau di akhir paragraf (induktif).\n- Idiom adalah ungkapan yang memiliki makna kiasan tertentu.\n- Wawancara yang baik menyiapkan daftar pertanyaan dengan kata tanya 5W+1H.',
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Ide Pokok, Fakta, dan Opini dalam Teks',
        goalSummary: 'Membedakan fakta dan opini serta menentukan ide pokok paragraf informasi.',
        coreConceptsMd:
          '- Fakta adalah informasi yang benar-benar terjadi dan dapat dibuktikan.\n- Opini berisi pendapat, penilaian, atau perasaan seseorang.\n- Ide pokok menjadi inti utama yang dijelaskan oleh kalimat penjelas.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Bab 6: Cinta Indonesia',
        goalSummary: 'Memahami penggunaan huruf kapital, singkatan, akronim, dan teks pengumuman.',
        coreConceptsMd:
          '- Huruf kapital digunakan pada nama geografis, hari besar, dan awal kalimat.\n- Singkatan seperti Rp atau SD berbeda cara bacanya dari akronim yang dilafalkan seperti kata.\n- Kalimat perintah yang baik jelas, singkat, dan sopan.',
      },
      {
        orderIndex: 7,
        semester: 2,
        title: 'Bab 7: Sayangi Bumi',
        goalSummary: 'Memahami hubungan sebab-akibat, kalimat majemuk bertingkat, dan ringkasan.',
        coreConceptsMd:
          '- Hubungan sebab-akibat ditandai kata hubung karena, sebab, sehingga, atau akibatnya.\n- Ringkasan memuat ide-ide pokok teks secara lebih singkat.\n- Poster lingkungan mengajak masyarakat menjaga bumi dengan bukti singkat.',
      },
      {
        orderIndex: 8,
        semester: 2,
        title: 'Bab 8: Bergerak Bersama',
        goalSummary: 'Memahami pantun, teks pidato sederhana, dan tanggapan terhadap suatu peristiwa.',
        coreConceptsMd:
          '- Pantun bersajak a-b-a-b; baris 1-2 sampiran dan baris 3-4 isi.\n- Memberi saran dan tanggapan harus disertai alasan yang masuk akal dan sopan.\n- Pidato terdiri atas salam pembuka, isi pesan, dan penutup.',
      },
    ],
    pancasila: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Bab 1: Pancasila dalam Kehidupanku',
        goalSummary: 'Memahami nilai luhur setiap sila Pancasila dan penerapannya sehari-hari.',
        coreConceptsMd:
          '- Pancasila merupakan dasar negara sekaligus pedoman perilaku warga Indonesia.\n- Gotong royong dan musyawarah mencerminkan persatuan dan kerakyatan.\n- Saling menghormati kebebasan beribadah mencerminkan sila pertama.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Norma dalam Kehidupan Bermasyarakat',
        goalSummary: 'Mengenal macam-macam norma (agama, kesusilaan, kesopanan, hukum) dan sanksinya.',
        coreConceptsMd:
          '- Norma agama bersumber dari ajaran Tuhan; norma hukum bersumber dari aturan negara.\n- Norma kesopanan mengatur tata krama dalam pergaulan sehari-hari.\n- Musyawarah membantu mencapai keputusan mufakat secara adil.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Bab 3: Keragaman Budaya Indonesiaku',
        goalSummary: 'Mengenal rumah adat, tarian, bahasa daerah, dan cara melestarikan budaya.',
        coreConceptsMd:
          '- Indonesia memiliki ratusan suku bangsa dengan adat dan kesenian yang unik.\n- Mempelajari dan menghargai budaya daerah lain mempererat persatuan bangsa.\n- Kerja sama lintas budaya menjadi kekuatan Bhinneka Tunggal Ika.',
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Bab 4: Aku dan Lingkungan Sekitarku',
        goalSummary: 'Memahami peran warga dalam menjaga fasilitas umum dan persatuan NKRI.',
        coreConceptsMd:
          '- Menjaga kebersihan lingkungan sekolah dan kampung adalah kewajiban bersama.\n- Fasilitas umum digunakan bersama sehingga harus dirawat dan tidak dirusak.\n- Sikap rela berkorban dan cinta tanah air memperkuat keutuhan NKRI.',
      },
    ],
    binggris: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Taste, Food, and Quantifiers',
        goalSummary: 'Menjelaskan rasa makanan dan jumlah benda menggunakan kosakata dasar.',
        coreConceptsMd:
          '- Rasa makanan: sweet, sour, salty, spicy, bitter.\n- Gunakan "a glass of water", "a bowl of noodles", "a plate of rice".\n- Tanyakan selera teman dengan "How does it taste?"',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Illnesses and Health Advice',
        goalSummary: 'Menyebutkan keluhan kesehatan sederhana dan saran yang tepat.',
        coreConceptsMd:
          '- Keluhan umum: headache, stomachache, toothache, fever, cough.\n- Gunakan "You should..." untuk memberi saran kesehatan yang sopan.\n- Contoh: "You have a fever. You should rest and drink water."',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Describing People, Hobbies, and Prices',
        goalSummary: 'Mendeskripsikan ciri seseorang, hobi, dan menyebutkan harga dalam Bahasa Inggris.',
        coreConceptsMd:
          '- Ciri fisik dan sifat: tall, short, kind, smart, curly hair.\n- Gunakan "How much is this?" untuk menanyakan harga satu barang.\n- Gunakan "He/She likes playing football" untuk hobi orang ketiga tunggal.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Parts of Body and Comparisons',
        goalSummary: 'Membandingkan dua benda atau orang memakai bentuk comparative adjectives.',
        coreConceptsMd:
          '- Tambahkan "-er" untuk kata sifat pendek: taller, shorter, bigger, faster.\n- Gunakan "than" saat membandingkan dua hal: "The giraffe is taller than the cat."\n- Kata sifat panjang memakai "more": more expensive, more interesting.',
      },
    ],
  },
  satria: {
    ekonomi: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Badan Usaha dalam Perekonomian',
        goalSummary: 'Menganalisis bentuk, peran, dan pengelolaan BUMN, BUMS, BUMD, dan koperasi.',
        coreConceptsMd:
          '- BUMN menguasai cabang produksi penting bagi hajat hidup orang banyak.\n- BUMS berperan mendorong pertumbuhan investasi dan lapangan kerja.\n- Koperasi berasaskan kekeluargaan dan bertujuan menyejahterakan anggotanya.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Pendapatan Nasional dan Kesenjangan Ekonomi',
        goalSummary: 'Menghitung pendapatan nasional dan mengevaluasi distribusi pendapatan.',
        coreConceptsMd:
          '- Pendapatan nasional dihitung dengan pendekatan produksi, pendapatan, dan pengeluaran (Y = C + I + G + X - M).\n- PDB per kapita mengukur rata-rata produksi penduduk namun belum menggambarkan ketimpangan.\n- Rasio Gini dan Kurva Lorenz digunakan untuk mengukur tingkat ketimpangan distribusi pendapatan.',
      },
      {
        orderIndex: 3,
        semester: 1,
        title: 'Ketenagakerjaan dan Pengangguran',
        goalSummary: 'Membedakan jenis pengangguran dan menganalisis cara mengatasinya.',
        coreConceptsMd:
          '- Angkatan kerja terdiri atas penduduk usia kerja yang bekerja maupun sedang mencari kerja.\n- Pengangguran struktural disebabkan perubahan struktur ekonomi atau ketidaksesuaian keterampilan.\n- Pelatihan vokasi dan padat karya menjadi instrumen strategis peningkatan kualitas tenaga kerja.',
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Indeks Harga, Inflasi, dan Kebijakan Moneter',
        goalSummary: 'Menganalisis sebab-akibat inflasi serta respons kebijakan moneter Bank Indonesia.',
        coreConceptsMd:
          '- Inflasi adalah kenaikan harga umum barang dan jasa secara terus-menerus.\n- Demand-pull inflation dipicu lonjakan permintaan agregat; cost-push inflation dipicu kenaikan biaya produksi.\n- Bank sentral menaikkan suku bunga (BI-Rate) dan GWM untuk meredam inflasi tinggi.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 5,
        semester: 2,
        title: 'Kebijakan Fiskal, APBN, dan APBD',
        goalSummary: 'Mengevaluasi fungsi APBN serta peran pajak dan belanja negara dalam stabilisasi.',
        coreConceptsMd:
          '- APBN memiliki fungsi alokasi, distribusi, dan stabilisasi perekonomian.\n- Kebijakan fiskal ekspansif menaikkan belanja atau menurunkan pajak saat resesi.\n- Defisit anggaran dapat ditutup melalui penerbitan surat utang negara atau efisiensi belanja.',
      },
      {
        orderIndex: 6,
        semester: 2,
        title: 'Perdagangan Internasional dan Pasar Modal',
        goalSummary: 'Memahami keunggulan komparatif, kurs valuta asing, dan instrumen pasar modal.',
        coreConceptsMd:
          '- Perdagangan internasional dipicu perbedaan sumber daya, teknologi, dan biaya peluang.\n- Kebijakan proteksi meliputi tarif, kuota impor, subsidi, dan larangan ekspor/impor.\n- Instrumen pasar modal mencakup saham, obligasi, dan reksa dana.',
      },
    ],
    sosiologi: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Kelompok Sosial dalam Masyarakat',
        goalSummary: 'Menganalisis pembentukan, tipe, dan dinamika kelompok sosial.',
        coreConceptsMd:
          '- Paguyuban (gemeinschaft) bersifat intim dan kekeluargaan, sedangkan patembayan (gesellschaft) bersifat kontraktual.\n- In-group dan out-group dapat memengaruhi solidaritas sekaligus prasangka sosial.\n- Kelompok referensi menjadi acuan perilaku dan nilai bagi individu.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Permasalahan Sosial dan Ketimpangan',
        goalSummary: 'Mengidentifikasi faktor penyebab masalah sosial, eksklusi, dan partikularisme.',
        coreConceptsMd:
          '- Permasalahan sosial muncul akibat kesenjangan antara nilai ideal dan kenyataan sosial.\n- Kemiskinan struktural berkaitan erat dengan akses pendidikan, aset, dan kebijakan publik.\n- Partikularisme kelompok berisiko mengabaikan kepentingan publik yang lebih luas.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Konflik Sosial, Kekerasan, dan Integrasi',
        goalSummary: 'Membedakan resolusi konflik serta syarat terwujudnya integrasi sosial.',
        coreConceptsMd:
          '- Akomodasi meliputi mediasi, arbitrase, konsiliasi, dan kompromi.\n- Arbitrase menghadirkan pihak ketiga dengan keputusan yang mengikat.\n- Kekerasan muncul saat konflik tidak dikelola melalui saluran damai dan kelembagaan.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Harmoni Sosial dan Masyarakat Multikultural',
        goalSummary: 'Merancang strategi inklusi sosial dan kohesi di tengah keberagaman.',
        coreConceptsMd:
          '- Multikulturalisme mengakui kesetaraan hak dan identitas setiap kelompok budaya.\n- Integrasi sosial kuat ditopang toleransi, komunikasi lintas kelompok, dan keadilan hukum.\n- Pemberdayaan komunitas membantu membangun kohesi sosial yang berkelanjutan.',
      },
    ],
    geografi: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Posisi Strategis Indonesia dan Poros Maritim',
        goalSummary: 'Menganalisis letak geografis, geologis, dan potensi kelautan Indonesia.',
        coreConceptsMd:
          '- Letak Indonesia di jalur ALKI menjadikannya persimpangan perdagangan dunia.\n- Pertemuan tiga lempeng tektonik menghadirkan kekayaan mineral sekaligus risiko gempa.\n- Pengelolaan poros maritim mengintegrasikan tol laut, perikanan berkelanjutan, dan pertahanan.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Keanekaragaman Hayati Flora dan Fauna',
        goalSummary: 'Memahami faktor persebaran flora-fauna serta wilayah Asiatis, Peralihan, dan Australis.',
        coreConceptsMd:
          '- Garis Wallace dan Weber memisahkan karakter fauna Indonesia barat, tengah, dan timur.\n- Iklim, tanah (edafik), topografi, dan faktor biotik menentukan persebaran ekosistem.\n- Konservasi insitu menjaga habitat asli, sedangkan eksitu dilakukan di luar habitat asli.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Dinamika Kependudukan dan Bonus Demografi',
        goalSummary: 'Menganalisis piramida penduduk, rasio ketergantungan, dan kualitas SDM.',
        coreConceptsMd:
          '- Pertumbuhan penduduk total = (kelahiran - kematian) + (imigrasi - emigrasi).\n- Bonus demografi terjadi saat proporsi usia produktif (15-64 tahun) mencapai puncak.\n- Tanpa pendidikan dan lapangan kerja berkualitas, bonus demografi dapat menjadi beban.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Mitigasi dan Adaptasi Bencana Alam',
        goalSummary: 'Merancang siklus penanggulangan bencana pada tahap pra, saat, dan pascabencana.',
        coreConceptsMd:
          '- Mitigasi struktural berupa tanggul dan bangunan tahan gempa; nonstruktural berupa edukasi dan tata ruang.\n- Tanggap darurat berfokus pada penyelamatan jiwa, evakuasi, dan logistik dasar.\n- Rehabilitasi dan rekonstruksi mengembalikan fungsi layanan dan infrastruktur pascabencana.',
      },
    ],
    sejarah: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Kolonialisme dan Perlawanan Bangsa Indonesia',
        goalSummary: 'Menganalisis dampak kebijakan kolonial dan karakter perlawanan daerah.',
        coreConceptsMd:
          '- Kebijakan Tanam Paksa dan Politik Pintu Terbuka mengubah struktur agraria dan sosial Nusantara.\n- Perlawanan sebelum abad ke-20 umumnya bersifat kedaerahan dan bergantung pada tokoh karismatik.\n- Politik Etis melahirkan golongan terpelajar yang memelopori gerakan modern.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Pendudukan Jepang di Indonesia',
        goalSummary: 'Mengevaluasi dampak mobilisasi ekonomi, militer, dan sosial pada masa pendudukan Jepang.',
        coreConceptsMd:
          '- Jepang membentuk organisasi semi-militer seperti Heiho, PETA, dan Seinendan.\n- Romusha dan setoran wajib hasil panen menimbulkan penderitaan ekonomi yang berat.\n- Penggunaan Bahasa Indonesia secara luas memperkuat kesadaran persatuan nasional.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Pergerakan Nasional Indonesia',
        goalSummary: 'Membandingkan strategi kooperatif dan nonkooperatif organisasi pergerakan.',
        coreConceptsMd:
          '- Budi Utomo (1908) menandai awal kebangkitan nasional melalui organisasi modern.\n- Sumpah Pemuda (1928) menyatukan komitmen tanah air, bangsa, dan Bahasa Indonesia.\n- Faktor eksternal pendorong meliputi kemenangan Jepang atas Rusia dan nasionalisme Asia.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Proklamasi Kemerdekaan dan Pembentukan Negara',
        goalSummary: 'Menganalisis peristiwa sekitar Rengasdengklok hingga mempertahankan kemerdekaan.',
        coreConceptsMd:
          '- Golongan muda mendorong proklamasi segera dilakukan tanpa campur tangan Jepang.\n- Sidang PPKI mengesahkan UUD 1945 serta memilih Presiden dan Wakil Presiden.\n- Perjuangan mempertahankan kemerdekaan ditempuh melalui pertempuran fisik dan jalur diplomasi.',
      },
    ],
    matematika: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Komposisi Fungsi dan Fungsi Invers',
        goalSummary: 'Menentukan domain, komposisi (f o g)(x), dan invers suatu fungsi.',
        coreConceptsMd:
          '- Fungsi komposisi (f o g)(x) berarti memasukkan hasil g(x) ke dalam fungsi f.\n- Fungsi memiliki invers jika dan hanya jika bersifat bijektif (satu-satu dan pada).\n- Grafik fungsi dan inversnya simetris terhadap garis y = x.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Lingkaran: Sudut, Tali Busur, dan Garis Singgung',
        goalSummary: 'Menerapkan hubungan sudut pusat, sudut keliling, dan garis singgung lingkaran.',
        coreConceptsMd:
          '- Besar sudut pusat selalu dua kali sudut keliling yang menghadap busur yang sama.\n- Garis singgung lingkaran selalu tegak lurus dengan jari-jari pada titik singgung.\n- Panjang garis singgung persekutuan luar dan dalam dihitung memakai teorema Pythagoras.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Matriks dan Transformasi Geometri',
        goalSummary: 'Melakukan operasi matriks dan menerapkannya pada translasi, refleksi, dan rotasi.',
        coreConceptsMd:
          '- Perkalian matriks hanya terdefinisi bila jumlah kolom matriks kiri sama dengan baris kanan.\n- Determinan matriks 2x2 adalah ad - bc.\n- Transformasi geometri dapat diwakili matriks 2x2 terhadap titik asal.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Statistika dan Regresi Linear',
        goalSummary: 'Menganalisis diagram pencar, korelasi, dan garis regresi linear sederhana.',
        coreConceptsMd:
          '- Diagram pencar memvisualisasikan arah dan kekuatan hubungan dua variabel kuantitatif.\n- Korelasi positif menunjukkan kedua variabel cenderung meningkat bersamaan.\n- Garis regresi memprediksi nilai variabel terikat, tetapi korelasi tidak otomatis berarti kausalitas.',
      },
    ],
    literasi: [
      {
        orderIndex: 1,
        semester: 1,
        title: 'Struktur Teks Argumentasi dan Eksposisi',
        goalSummary: 'Mengidentifikasi tesis, argumen, bukti pendukung, dan kesimpulan teks.',
        coreConceptsMd:
          '- Paragraf deduktif menaruh gagasan utama di awal; induktif menaruhnya di akhir.\n- Argumen kuat didukung data empiris, bukan sekadar klaim emosional.\n- Kata penghubung kausal dan pertentangan memperjelas alur logika bacaan.',
      },
      {
        orderIndex: 2,
        semester: 1,
        title: 'Reading Comprehension & Main Idea',
        goalSummary: 'Menemukan ide utama, detail tersurat, dan makna kosakata kontekstual teks Inggris.',
        coreConceptsMd:
          '- Skimming membantu menangkap topik umum, scanning membantu menemukan angka atau nama spesifik.\n- Makna kata asing dapat ditebak dari petunjuk konteks kalimat sebelum dan sesudahnya.\n- Waspadai opsi ekstrem seperti "always" atau "never" yang tidak didukung bacaan.',
      },
      {
        orderIndex: 3,
        semester: 2,
        title: 'Penalaran Bacaan dan Argumen HOTS (SNBT)',
        goalSummary: 'Membedakan fakta, opini, asumsi tersembunyi, dan simpulan logis.',
        coreConceptsMd:
          '- Simpulan yang sah tidak boleh melampaui fakta atau bukti pada bacaan.\n- Asumsi tersembunyi adalah premis tak tertulis agar argumen tetap masuk akal.\n- Evaluasi opsi yang paling presisi dan bebas bias emosional.',
        isActiveThisWeek: true,
      },
      {
        orderIndex: 4,
        semester: 2,
        title: 'Critical Reasoning & Author Tone',
        goalSummary: 'Menganalisis sikap penulis, koherensi paragraf, dan penguatan argumen.',
        coreConceptsMd:
          '- Tone penulis tercermin dari diksi: netral, kritis, optimistis, atau persuasif.\n- Bukti yang memperkuat argumen mendukung asumsi utama secara langsung.\n- Kalimat sumbang tidak selaras dengan ide pokok paragraf.',
      },
    ],
  },
};

const prisma = new PrismaClient();

async function main() {
  let createdCount = 0;
  let updatedCount = 0;

  for (const [childSlug, subjectsMap] of Object.entries(FULL_CHAPTERS)) {
    const child = await prisma.childProfile.findUnique({
      where: { slug: childSlug },
      include: { subjects: { include: { chapters: true } } },
    });
    if (!child) continue;

    for (const [subjectCode, chapterDefs] of Object.entries(subjectsMap)) {
      const subject = child.subjects.find((s) => s.code === subjectCode);
      if (!subject) continue;

      const hasAnyActive = subject.chapters.some((c) => c.isActiveThisWeek);

      for (const def of chapterDefs) {
        const existing = subject.chapters.find(
          (c) => c.title.toLowerCase() === def.title.toLowerCase()
        );

        if (existing) {
          await prisma.chapter.update({
            where: { id: existing.id },
            data: {
              orderIndex: def.orderIndex,
              semester: def.semester,
              goalSummary: def.goalSummary,
            },
          });
          updatedCount += 1;
        } else {
          const ch = await prisma.chapter.create({
            data: {
              subjectId: subject.id,
              orderIndex: def.orderIndex,
              semester: def.semester,
              title: def.title,
              goalSummary: def.goalSummary,
              coreConceptsMd: def.coreConceptsMd,
              flashcardsJson: JSON.stringify(def.flashcards ?? []),
              isActiveThisWeek: !hasAnyActive && Boolean(def.isActiveThisWeek),
            },
          });
          await prisma.materialSource.create({
            data: {
              chapterId: ch.id,
              type: 'KEMENDIKBUD',
              title: `Konsep Inti: ${def.title}`,
              extractedText: def.coreConceptsMd,
            },
          });
          createdCount += 1;
        }
      }
    }
  }

  const rows = await prisma.childProfile.findMany({
    orderBy: { slug: 'asc' },
    include: {
      subjects: {
        orderBy: { sortOrder: 'asc' },
        include: { chapters: { select: { semester: true } } },
      },
    },
  });

  console.log(`\nDONE! Created: ${createdCount}, Updated existing: ${updatedCount}`);
  let grand = 0;
  for (const c of rows) {
    console.log(`\n${c.name} (${c.gradeLabel}):`);
    for (const s of c.subjects) {
      const s1 = s.chapters.filter((ch) => ch.semester === 1).length;
      const s2 = s.chapters.filter((ch) => ch.semester === 2).length;
      grand += s.chapters.length;
      console.log(`  - ${s.name}: ${s.chapters.length} bab (Sem 1: ${s1}, Sem 2: ${s2})`);
    }
  }
  console.log(`\nGRAND TOTAL BAB DI SQLITE: ${grand} bab`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
