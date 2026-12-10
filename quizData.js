/* CekTautan — Bank Soal Latihan Phishing Spotter (18 Skenario Indonesia & Global) */
(function (global) {
  'use strict';

  const QUIZ_SCENARIOS = [
    {
      id: 'q1',
      channel: 'WhatsApp',
      sender: '+62 852-9910-4412 (Tidak Dikenal)',
      subject: 'Undangan Pernikahan Digital',
      message: 'Assalamualaikum Kak, maaf mengganggu. Kami mengundang Bapak/Ibu untuk hadir di acara pernikahan kami. Silakan buka detail undangan di tautan berikut:',
      url: 'https://undangan-resmi-nikah.my.id/Undangan_Resmi_Digital.apk',
      answer: 'phishing',
      technique: 'File APK Palsu',
      highlightPart: '.apk',
      explanation: 'Tautan berujung ekstensi .apk yang merupakan installer aplikasi Android, bukan file foto atau halaman web undangan. Aplikasi ini kerap meminta izin baca SMS untuk mencuri OTP m-banking.'
    },
    {
      id: 'q2',
      channel: 'SMS',
      sender: 'INFO-BCA',
      subject: 'Pemberitahuan Perubahan Tarif Transaksi',
      message: 'Nasabah Yth, tarif transaksi BCA naik menjadi Rp150.000/bulan. Jika tidak setuju, silakan isi formulir konfirmasi penolakan tarif sekarang juga:',
      url: 'https://bca.co.id.tarif-konfirmasi.xyz/formulir',
      answer: 'phishing',
      technique: 'Subdomain Spoofing',
      highlightPart: 'tarif-konfirmasi.xyz',
      explanation: 'Bagian "bca.co.id" diletakkan sebagai subdomain. Pemilik domain sebenarnya adalah bagian paling kanan sebelum garis miring, yaitu "tarif-konfirmasi.xyz" dengan TLD berisiko tinggi (.xyz).'
    },
    {
      id: 'q3',
      channel: 'Email',
      sender: 'no-reply@pajak.go.id',
      subject: 'Pengingat Lapor SPT Tahunan',
      message: 'Wajib Pajak Yth, batas pelaporan SPT Tahunan semakin dekat. Anda dapat mengakses layanan pelaporan pajak resmi melalui portal DJP Online:',
      url: 'https://djponline.pajak.go.id/account/login',
      answer: 'safe',
      technique: 'Domain Resmi Pemerintah',
      highlightPart: 'pajak.go.id',
      explanation: 'Domain utamanya adalah "pajak.go.id" (domain resmi Direktorat Jenderal Pajak) dan "djponline" adalah subdomain resminya dengan protokol HTTPS.'
    },
    {
      id: 'q4',
      channel: 'WhatsApp',
      sender: 'Kurir J&T (Nomor Baru)',
      subject: 'Konfirmasi Paket Tertahan',
      message: 'Halo kak paket atas nama kakak tertahan di gudang karena alamat kurang jelas. Mohon cek resi dan konfirmasi ulang alamat lewat aplikasi kurir kami:',
      url: 'http://cek-paket-jnt.click/resi_pengiriman.apk',
      answer: 'phishing',
      technique: 'File APK Palsu & TLD Berisiko',
      highlightPart: 'cek-paket-jnt.click ... .apk',
      explanation: 'Kombinasi ciri bahaya: memakai HTTP tanpa enkripsi, domain tiruan berakhiran .click (bukan jnt.co.id), kata kunci pancingan paket/resi, dan mengarah ke file .apk.'
    },
    {
      id: 'q5',
      channel: 'Email',
      sender: 'security@paypa1-support.com',
      subject: 'Your Account Has Been Limited',
      message: 'Kami mendeteksi aktivitas mencurigakan. Segera login ulang dalam 24 jam agar saldo PayPal Anda tidak dibekukan permanen:',
      url: 'https://www.paypa1.com/signin/verify',
      answer: 'phishing',
      technique: 'Typosquatting',
      highlightPart: 'paypa1.com',
      explanation: 'Huruf "l" pada "paypal" diganti dengan angka "1" menjadi "paypa1.com". Menggunakan font monospace membuat perbedaan "1" dan "l" langsung terlihat.'
    },
    {
      id: 'q6',
      channel: 'WhatsApp',
      sender: 'Shopee Official (Centang Hijau)',
      subject: 'Status Pesanan Dikirim',
      message: 'Pesananmu sudah diserahkan ke kurir. Kamu dapat memantau detail pengiriman langsung melalui halaman resmi Shopee:',
      url: 'https://shopee.co.id/user/purchase/',
      answer: 'safe',
      technique: 'Domain Resmi E-Commerce',
      highlightPart: 'shopee.co.id',
      explanation: 'Protokol HTTPS dengan domain utama tepat "shopee.co.id", tidak ada subdomain aneh, tidak ada ekstensi berbahaya, dan tidak ada pengaburan karakter.'
    },
    {
      id: 'q7',
      channel: 'WhatsApp',
      sender: 'Grup Keluarga (Pesan Terusan)',
      subject: 'Bagi-Bagi DANA Kaget Rp500.000',
      message: 'Alhamdulillah beneran cair guys! Buruan klaim link DANA Kaget edisi ulang tahun sebelum kuota habis:',
      url: 'https://bit.ly/klaim-danakaget-resmi-2026',
      answer: 'phishing',
      technique: 'Shortlink Pancingan',
      highlightPart: 'bit.ly',
      explanation: 'Tautan memakai pemendek bit.ly sehingga tujuan akhirnya disembunyikan, dipadukan dengan iming-iming hadiah "dana kaget". Link DANA Kaget resmi memakai domain link.dana.id.'
    },
    {
      id: 'q8',
      channel: 'SMS',
      sender: '+62 813-7721-0098',
      subject: 'Pemblokiran Rekening BRI',
      message: 'PENTING: Akun BRImo Anda akan diblokir hari ini. Segera lakukan update-rekening melalui tautan verifikasi berikut:',
      url: 'http://103.145.22.19/bri-verifikasi/login.html',
      answer: 'phishing',
      technique: 'Alamat IP Langsung',
      highlightPart: '103.145.22.19',
      explanation: 'Bank resmi tidak pernah meminta nasabah login melalui alamat IP mentah (103.145.22.19) dan protokol HTTP yang tidak terenkripsi.'
    },
    {
      id: 'q9',
      channel: 'Email',
      sender: 'info@bca.co.id',
      subject: 'Informasi Produk myBCA',
      message: 'Nikmati kemudahan transaksi perbankan dalam satu genggaman. Pelajari informasi lengkap fitur myBCA di situs resmi BCA:',
      url: 'https://www.bca.co.id/id/individu/produk/e-banking/myBCA',
      answer: 'safe',
      technique: 'Domain Resmi Perbankan',
      highlightPart: 'bca.co.id',
      explanation: 'Domain utamanya adalah "bca.co.id" dengan subdomain standar "www" dan koneksi HTTPS. Tidak ada teknik penyamaran atau pengalihan.'
    },
    {
      id: 'q10',
      channel: 'WhatsApp',
      sender: 'CS Tokopedia Care (Akun Pribadi)',
      subject: 'Hadiah Undian Pelanggan Setia',
      message: 'Selamat! Akun Anda terpilih memenangkan voucher Rp2 Juta dari Tokopedia. Klaim sekarang di tautan ini:',
      url: 'https://tokopedla.co.id/hadiah-pelanggan',
      answer: 'phishing',
      technique: 'Typosquatting',
      highlightPart: 'tokopedla.co.id',
      explanation: 'Terdapat dua jebakan sekaligus: huruf "i" diganti menjadi huruf "l" kecil ("tokopedla"), dan TLD diubah menjadi .co.id padahal situs resmi Tokopedia adalah tokopedia.com.'
    },
    {
      id: 'q11',
      channel: 'Email',
      sender: 'noreply@accounts.google.com',
      subject: 'Aktivitas Keamanan Akun Google',
      message: 'Kami mendeteksi login baru pada perangkat Anda. Jika itu bukan Anda, periksa aktivitas perangkat melalui halaman keamanan Google:',
      url: 'https://myaccount.google.com/security',
      answer: 'safe',
      technique: 'Subdomain & Domain Resmi',
      highlightPart: 'google.com',
      explanation: 'Subdomain "myaccount" berada langsung di bawah domain utama resmi "google.com" dengan protokol HTTPS.'
    },
    {
      id: 'q12',
      channel: 'WhatsApp',
      sender: 'Notifikasi Instagram',
      subject: 'Pelanggaran Hak Cipta Akun',
      message: 'Akun Anda akan dihapus dalam 12 jam karena pelanggaran hak cipta. Ajukan banding segera melalui tautan pusat bantuan:',
      url: 'https://help.instagram.com@verif-akun-ig.top/appeal',
      answer: 'phishing',
      technique: 'URL Obfuscation (@)',
      highlightPart: '@verif-akun-ig.top',
      explanation: 'Teks "help.instagram.com" sebelum tanda "@" diabaikan browser sebagai username, sementara situs yang benar-benar dibuka adalah "verif-akun-ig.top".'
    },
    {
      id: 'q13',
      channel: 'SMS',
      sender: 'JNE-EXPRESS',
      subject: 'Pelacakan Resi Pengiriman',
      message: 'Paket Anda dengan nomor resi JP882910 sedang dalam perjalanan. Cek status pengiriman di situs resmi JNE:',
      url: 'https://www.jne.co.id/id/tracking/trace',
      answer: 'safe',
      technique: 'Domain Resmi Ekspedisi',
      highlightPart: 'jne.co.id',
      explanation: 'Domain utama "jne.co.id" adalah situs resmi JNE Express menggunakan HTTPS dan jalur halaman pelacakan standar (/tracking/trace).'
    },
    {
      id: 'q14',
      channel: 'Email',
      sender: 'mandiri-care@mandiri-update.com',
      subject: 'Aktivasi Ulang Livin by Mandiri',
      message: 'Demi keamanan transaksi, seluruh nasabah diwajibkan melakukan login-ulang dan aktivasi sistem baru pada link berikut:',
      url: 'https://xn--bankmandri-r8a.com/livin/login',
      answer: 'phishing',
      technique: 'Homograph / Punycode',
      highlightPart: 'xn--bankmandri-r8a.com',
      explanation: 'Awalan "xn--" menandakan domain Punycode yang menyamarkan karakter asing agar terlihat seperti tulisan normal. Domain resmi Bank Mandiri adalah bankmandiri.co.id.'
    },
    {
      id: 'q15',
      channel: 'WhatsApp',
      sender: 'Admin BNI Mobile',
      subject: 'Pembaruan Data Nasabah',
      message: 'Kepada Yth nasabah BNI, silakan perbarui data rekening Anda agar tidak terkena tarif bulanan baru:',
      url: 'https://bni-update-rekening.buzz/login-ulang',
      answer: 'phishing',
      technique: 'Combosquatting & TLD Berisiko',
      highlightPart: 'bni-update-rekening.buzz',
      explanation: 'Pelaku menggabungkan nama merek "bni" dengan kata pancingan "update-rekening" pada TLD .buzz. Situs resmi BNI hanya menggunakan domain bni.co.id.'
    },
    {
      id: 'q16',
      channel: 'Email',
      sender: 'no-reply@support.whatsapp.com',
      subject: 'Pusat Bantuan Keamanan WhatsApp',
      message: 'Pelajari cara mengaktifkan Verifikasi Dua Langkah untuk melindungi akun WhatsApp Anda dari pembajakan:',
      url: 'https://faq.whatsapp.com/1278661612895630',
      answer: 'safe',
      technique: 'Domain Resmi Global',
      highlightPart: 'whatsapp.com',
      explanation: 'Subdomain "faq" merupakan subbagian sah dari domain utama "whatsapp.com" dengan koneksi HTTPS.'
    },
    {
      id: 'q17',
      channel: 'WhatsApp',
      sender: '+62 878-3309-1120',
      subject: 'Pencairan Saldo GoPay Gratis',
      message: 'Selamat nomor kamu mendapatkan saldo GoPay Rp250.000! Klik link di bawah untuk klaim sebelum hangus:',
      url: 'https://promo.gopay.co.id.klaim-saldo.ga/ambil',
      answer: 'phishing',
      technique: 'Subdomain Spoofing & TLD .ga',
      highlightPart: 'klaim-saldo.ga',
      explanation: 'Meskipun ada tulisan "gopay.co.id" di tengah, bagian itu hanyalah subdomain. Domain utamanya adalah "klaim-saldo.ga" yang termasuk TLD berisiko tinggi.'
    },
    {
      id: 'q18',
      channel: 'Email',
      sender: 'cs@dana.id',
      subject: 'Tips Aman Menggunakan Dompet Digital',
      message: 'Ingat! Jangan pernah bagikan kode OTP dan PIN DANA kepada siapa pun. Baca panduan keamanan resmi DANA:',
      url: 'https://www.dana.id/help-center/keamanan',
      answer: 'safe',
      technique: 'Domain Resmi Dompet Digital',
      highlightPart: 'dana.id',
      explanation: 'Tautan menggunakan HTTPS dan mengarah langsung ke domain utama resmi DANA yaitu "dana.id".'
    }
  ];

  global.CekTautanQuizData = QUIZ_SCENARIOS;
})(window);
