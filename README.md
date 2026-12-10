# cek-tautan
CekTautan — Client-side Phishing &amp; URL Analyzer PWA for static link inspection, Indonesian/global brand typosquatting detection, and interactive cybersecurity awareness training.

# CekTautan — Phishing & URL Analyzer

Aplikasi web statis (*client-side*) dan *Progressive Web App* (PWA) untuk membedah struktur URL, mendeteksi pola tautan *phishing*, serta melatih kepekaan keamanan siber sehari-hari tanpa pernah mengakses tautan target.

🔗 **Live Demo:** https://yosia57.github.io/cek-tautan/

## Fitur Utama

1. **Analisis URL & Skor Risiko (0–100)**
   - Ekstraksi tautan otomatis dari teks pesan panjang (WhatsApp, SMS, Email).
   - Pembedahan anatomi URL (Protokol, Subdomain, Domain Utama, TLD termasuk multi-part TLD Indonesia seperti `.co.id` & `.go.id`, Path, dan Query).
   - Deteksi heuristik: non-HTTPS, alamat IP langsung, teknik `@` *obfuscation*, *Punycode* (`xn--`) / *homograph*, *typosquatting* merek populer Indonesia & global (Levenshtein Distance), pemendek tautan, TLD berisiko tinggi, ekstensi berbahaya (`.apk`, `.exe`, `.zip`), dan kata kunci pancingan.
   - Integrasi tautan pencarian aman ke VirusTotal untuk pengecekan reputasi lanjutan.
2. **Latihan Otak (Phishing Spotter Quiz)**
   - 18 skenario studi kasus bergaya pesan nyata lengkap dengan penjelasan forensik singkat, skor, akurasi, dan *streak*.
3. **Panduan Darurat & Kamus Mini**
   - *Checklist* langkah cepat jika terlanjur mengklik tautan atau memasang file `.apk` berbahaya, disertai kamus visual teknik *phishing*.
4. **Riwayat Tersamar (*Defanged History*)**
   - Menyimpan hingga 30 hasil pemindaian terakhir di `localStorage` dalam format aman (`hxxp` / `[.]`) agar tidak dapat terklik secara tidak sengaja.

## Prinsip Keamanan & Privasi

- **Murni *Client-Side*:** Tidak ada backend atau pengiriman tautan ke server pihak ketiga.
- **Tanpa Akses Tautan Target:** Aplikasi tidak melakukan `fetch()` maupun memuat `<iframe>` ke URL input pengguna.
- **Catatan Batasan:** Skor berbasis analisis statis membantu deteksi awal pola berbahaya, namun kewaspadaan pengguna dan kebiasaan membuka aplikasi/situs resmi secara langsung tetap menjadi pertahanan utama.

## Teknologi

- HTML5, CSS3 (Mobile-first Dark Cyber Security UI), Vanilla JavaScript
- Progressive Web App (`manifest.json` & Service Worker offline)
- Hosting: GitHub Pages
