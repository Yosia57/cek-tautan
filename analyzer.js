/* CekTautan — Mesin Pembedah URL & Skor Heuristik (100% Client-Side String Parsing) */
(function (global) {
  'use strict';

  const PRESET_EXAMPLES = [
    {
      id: 'safe',
      label: 'Contoh Aman',
      badge: 'Aman',
      text: 'https://www.bca.co.id/id/individu/produk/e-banking/myBCA'
    },
    {
      id: 'warning',
      label: 'Contoh Mencurigakan',
      badge: 'Waspada',
      text: 'https://bit.ly/klaim-hadiah-pelanggan'
    },
    {
      id: 'danger',
      label: 'Contoh Berbahaya (Pesan WA)',
      badge: 'Bahaya',
      text: 'Halo Kak, maaf mengganggu. Ini rincian tarif baru & undangan resmi kami, silakan unduh dan cek di sini ya: http://bca.co.id.verifikasi-tarif.xyz/undangan-nikah.apk'
    }
  ];

  const PROTECTED_BRANDS = [
    { name: 'BCA', domain: 'bca.co.id', sld: 'bca' },
    { name: 'BRI', domain: 'bri.co.id', sld: 'bri' },
    { name: 'Bank Mandiri', domain: 'bankmandiri.co.id', sld: 'bankmandiri' },
    { name: 'BNI', domain: 'bni.co.id', sld: 'bni' },
    { name: 'DANA', domain: 'dana.id', sld: 'dana' },
    { name: 'GoPay', domain: 'gopay.co.id', sld: 'gopay' },
    { name: 'OVO', domain: 'ovo.id', sld: 'ovo' },
    { name: 'Shopee', domain: 'shopee.co.id', sld: 'shopee' },
    { name: 'Tokopedia', domain: 'tokopedia.com', sld: 'tokopedia' },
    { name: 'DJP Pajak', domain: 'pajak.go.id', sld: 'pajak' },
    { name: 'JNE', domain: 'jne.co.id', sld: 'jne' },
    { name: 'J&T Express', domain: 'jnt.co.id', sld: 'jnt' },
    { name: 'Google', domain: 'google.com', sld: 'google' },
    { name: 'WhatsApp', domain: 'whatsapp.com', sld: 'whatsapp' },
    { name: 'Instagram', domain: 'instagram.com', sld: 'instagram' },
    { name: 'Facebook', domain: 'facebook.com', sld: 'facebook' },
    { name: 'PayPal', domain: 'paypal.com', sld: 'paypal' }
  ];

  const MULTI_PART_TLDS = new Set([
    'co.id', 'go.id', 'or.id', 'ac.id', 'sch.id', 'web.id', 'my.id', 'biz.id',
    'net.id', 'mil.id', 'desa.id', 'ponpes.id',
    'co.uk', 'org.uk', 'gov.uk', 'ac.uk',
    'com.au', 'net.au', 'org.au',
    'co.jp', 'ne.jp', 'or.jp',
    'com.sg', 'com.my', 'com.br', 'com.hk', 'co.kr', 'co.in'
  ]);

  const SHORTENERS = new Set([
    'bit.ly', 'tinyurl.com', 's.id', 't.co', 'cutt.ly', 'rb.gy',
    'goo.gl', 'ow.ly', 'is.gd', 'shorturl.at', 'rebrand.ly', 'tiny.cc', 'lnkd.in'
  ]);

  const HIGH_RISK_TLDS = new Set([
    '.xyz', '.top', '.click', '.tk', '.ml', '.ga', '.gq', '.buzz', '.cfd'
  ]);

  const DANGEROUS_EXTENSIONS = [
    { ext: '.apk', weight: 45, desc: 'file installer aplikasi Android (.apk)' },
    { ext: '.exe', weight: 45, desc: 'file program eksekusi Windows (.exe)' },
    { ext: '.scr', weight: 45, desc: 'file screensaver eksekusi berbahaya (.scr)' },
    { ext: '.msi', weight: 45, desc: 'file installer paket Windows (.msi)' },
    { ext: '.zip', weight: 30, desc: 'file arsip terkompresi (.zip) yang sering menyembunyikan malware' }
  ];

  const URGENCY_KEYWORDS = [
    { label: 'verifikasi', patterns: ['verifikasi', 'verif'] },
    { label: 'blokir', patterns: ['blokir', 'terblokir', 'pembekuan'] },
    { label: 'hadiah', patterns: ['hadiah', 'pemenang', 'reward'] },
    { label: 'undangan', patterns: ['undangan', 'nikah'] },
    { label: 'resi', patterns: ['resi', 'cek-resi', 'cek_resi'] },
    { label: 'paket', patterns: ['paket', 'kurir'] },
    { label: 'tarif', patterns: ['tarif', 'biaya-admin'] },
    { label: 'update-rekening', patterns: ['update-rekening', 'update_rekening', 'updaterekening', 'perbarui-rekening'] },
    { label: 'login-ulang', patterns: ['login-ulang', 'login_ulang', 'loginulang', 'masuk-ulang'] },
    { label: 'klaim', patterns: ['klaim', 'claim'] },
    { label: 'dana-kaget', patterns: ['dana-kaget', 'dana_kaget', 'danakaget'] }
  ];

  function levenshteinDistance(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const rows = a.length + 1;
    const cols = b.length + 1;
    const dp = new Array(rows);

    for (let i = 0; i < rows; i += 1) {
      dp[i] = new Array(cols);
      dp[i][0] = i;
    }
    for (let j = 0; j < cols; j += 1) {
      dp[0][j] = j;
    }

    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }

    return dp[a.length][b.length];
  }

  function normalizeLookalikes(str) {
    return str
      .toLowerCase()
      .replace(/0/g, 'o')
      .replace(/1/g, 'l')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/7/g, 't')
      .replace(/rn/g, 'm')
      .replace(/vv/g, 'w');
  }

  function hasDigitLookalike(str) {
    return /[013457]/.test(str);
  }

  function cleanExtractedToken(token) {
    return token.replace(/[.,;:!?)\]}'"»”’>]+$/g, '').replace(/^[<('"«“‘]+/g, '');
  }

  function refangText(text) {
    return text
      .replace(/hxxps?:\/\//gi, (m) => (m.toLowerCase().startsWith('hxxps') ? 'https://' : 'http://'))
      .replace(/\[\.\]/g, '.')
      .replace(/\(dot\)/gi, '.');
  }

  function extractUrlsFromText(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) {
      return { urls: [], extractedFromMessage: false };
    }

    const working = refangText(trimmed);

    // Cek skema berbahaya eksplisit (javascript:, data:) terlebih dahulu
    const dangerousSchemeRegex = /(?:javascript|data):[^\s<>"']+/gi;
    const schemeRegex = /(?:https?|ftp):\/\/[^\s<>"'()]+/gi;

    const explicitMatches = [];
    let match;

    while ((match = dangerousSchemeRegex.exec(working)) !== null) {
      explicitMatches.push(cleanExtractedToken(match[0]));
    }
    while ((match = schemeRegex.exec(working)) !== null) {
      const cleaned = cleanExtractedToken(match[0]);
      if (cleaned) explicitMatches.push(cleaned);
    }

    if (explicitMatches.length > 0) {
      const unique = Array.from(new Set(explicitMatches));
      const isMessage = working.length > unique[0].length + 6 || /\s/.test(working);
      return { urls: unique, extractedFromMessage: isMessage };
    }

    // Jika tanpa skema (mis. user hanya menempelkan domain/pesan berisi domain.com/path)
    const bareRegex = /\b(?:(?:\d{1,3}\.){3}\d{1,3}|(?:[\w-]+\.)+[a-z\u00a1-\uffff]{2,})(?::\d{1,5})?(?:\/[^\s<>"'()]*)?/gi;
    const bareMatches = [];
    while ((match = bareRegex.exec(working)) !== null) {
      const cleaned = cleanExtractedToken(match[0]);
      // Hindari mendeteksi email murni (user@domain) jika bagian sebelumnya adalah kata + @ tanpa path/skema kecuali ada indikasi URL
      const beforeIdx = match.index - 1;
      if (beforeIdx >= 0 && working[beforeIdx] === '@') {
        // Ambil full token termasuk user@host bila berbentuk URL obfuscation
        const tokenStart = working.lastIndexOf(' ', beforeIdx) + 1;
        const tokenEnd = working.indexOf(' ', match.index);
        const fullToken = cleanExtractedToken(
          tokenEnd === -1 ? working.slice(tokenStart) : working.slice(tokenStart, tokenEnd)
        );
        if (fullToken) bareMatches.push(fullToken);
      } else if (cleaned) {
        bareMatches.push(cleaned);
      }
    }

    if (bareMatches.length > 0) {
      const uniqueBare = Array.from(new Set(bareMatches));
      const isMessage = working.length > uniqueBare[0].length + 6 || /\s/.test(working);
      return { urls: uniqueBare, extractedFromMessage: isMessage };
    }

    // Fallback jika user hanya mengetik string tunggal
    return {
      urls: [working],
      extractedFromMessage: false
    };
  }

  function defangUrl(rawUrl) {
    if (!rawUrl) return '';
    let result = String(rawUrl).trim();
    result = result.replace(/^https:\/\//i, 'hxxps://').replace(/^http:\/\//i, 'hxxp://');
    const schemeIdx = result.indexOf('://');
    if (schemeIdx !== -1) {
      const prefix = result.slice(0, schemeIdx + 3);
      const rest = result.slice(schemeIdx + 3);
      const slashIdx = rest.indexOf('/');
      const queryIdx = rest.indexOf('?');
      const hashIdx = rest.indexOf('#');
      const cutIndices = [slashIdx, queryIdx, hashIdx].filter((i) => i !== -1);
      const splitAt = cutIndices.length ? Math.min(...cutIndices) : rest.length;
      const authority = rest.slice(0, splitAt).replace(/\./g, '[.]');
      const tail = rest.slice(splitAt);
      return prefix + authority + tail;
    }
    const slashIdx = result.indexOf('/');
    if (slashIdx === -1) {
      return result.replace(/\./g, '[.]');
    }
    return result.slice(0, slashIdx).replace(/\./g, '[.]') + result.slice(slashIdx);
  }

  function isIpAddress(host) {
    if (!host) return false;
    const clean = host.replace(/^\[|\]$/g, '');
    // IPv4
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(clean)) {
      const parts = clean.split('.');
      return parts.every((p) => Number(p) >= 0 && Number(p) <= 255);
    }
    // IPv6
    if (clean.includes(':') && /^[0-9a-f:]+$/i.test(clean)) {
      return true;
    }
    // Integer/hex IP notation (e.g., 3232235777 or 0x7f000001)
    if (/^(?:0x[0-9a-f]+|\d{7,10})$/i.test(clean)) {
      return true;
    }
    return false;
  }

  function splitDomainParts(hostname) {
    const labels = hostname.toLowerCase().split('.').filter(Boolean);
    if (labels.length === 0) {
      return { subdomain: '', mainDomain: hostname, sld: '', tld: '', subdomainLevels: 0 };
    }
    if (labels.length === 1) {
      return { subdomain: '', mainDomain: labels[0], sld: labels[0], tld: '', subdomainLevels: 0 };
    }

    let tldLength = 1;
    if (labels.length >= 3) {
      const lastTwo = labels.slice(-2).join('.');
      if (MULTI_PART_TLDS.has(lastTwo)) {
        tldLength = 2;
      }
    }

    const tldParts = labels.slice(-tldLength);
    const tld = '.' + tldParts.join('.');
    const sldIdx = labels.length - tldLength - 1;
    const sld = sldIdx >= 0 ? labels[sldIdx] : '';
    const mainDomain = sld ? `${sld}.${tldParts.join('.')}` : tldParts.join('.');
    const subParts = sldIdx > 0 ? labels.slice(0, sldIdx) : [];

    return {
      subdomain: subParts.join('.'),
      mainDomain,
      sld,
      tld,
      subdomainLevels: subParts.length
    };
  }

  function parseUrlAnatomy(rawInput) {
    const trimmed = refangText((rawInput || '').trim());
    if (!trimmed) {
      return { valid: false, error: 'Masukkan tautan terlebih dahulu.' };
    }

    // Deteksi skema khusus javascript: / data:
    if (/^(?:javascript|data):/i.test(trimmed)) {
      const colonIdx = trimmed.indexOf(':');
      return {
        valid: true,
        rawInput: trimmed,
        normalizedUrl: trimmed,
        protocol: trimmed.slice(0, colonIdx).toLowerCase(),
        protocolOmitted: false,
        userInfo: '',
        hasAtSymbol: false,
        rawAuthority: '',
        rawHostname: '',
        hostname: '(Skrip / Data Inline)',
        port: '',
        subdomain: '',
        subdomainLevels: 0,
        mainDomain: '(Tidak ada domain)',
        sld: '',
        tld: '',
        path: trimmed.slice(colonIdx + 1),
        query: '',
        queryParams: [],
        hash: '',
        isIp: false,
        isDangerousScheme: true
      };
    }

    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
    const protocolOmitted = !hasScheme;
    const candidate = hasScheme ? trimmed : `https://${trimmed}`;

    // Ambil rawAuthority sebelum new URL() mengonversi punycode otomatis
    const schemeEnd = candidate.indexOf('://');
    const afterScheme = candidate.slice(schemeEnd + 3);
    const authEndMatch = afterScheme.search(/[/?#]/);
    const rawAuthority = authEndMatch === -1 ? afterScheme : afterScheme.slice(0, authEndMatch);
    const atIndex = rawAuthority.lastIndexOf('@');
    const hasAtSymbol = atIndex !== -1;
    const userInfoRaw = hasAtSymbol ? rawAuthority.slice(0, atIndex) : '';
    const rawHostPort = hasAtSymbol ? rawAuthority.slice(atIndex + 1) : rawAuthority;
    // Pisahkan port secara aman (perhatikan IPv6 [::1]:8080)
    let rawHostname = rawHostPort;
    if (rawHostPort.startsWith('[')) {
      const closeBracket = rawHostPort.indexOf(']');
      rawHostname = closeBracket !== -1 ? rawHostPort.slice(0, closeBracket + 1) : rawHostPort;
    } else {
      const colonIdx = rawHostPort.indexOf(':');
      if (colonIdx !== -1) rawHostname = rawHostPort.slice(0, colonIdx);
    }

    let parsed;
    try {
      parsed = new URL(candidate);
    } catch (e) {
      return {
        valid: false,
        error: 'Format tautan tidak valid dan tidak dapat diurai sebagai URL.'
      };
    }

    if (!parsed.hostname || (!parsed.hostname.includes('.') && !isIpAddress(parsed.hostname) && parsed.hostname !== 'localhost')) {
      return {
        valid: false,
        error: 'Tautan tidak memiliki nama domain atau alamat IP yang valid.'
      };
    }

    const protocol = protocolOmitted
      ? 'tidak tertulis'
      : parsed.protocol.replace(/:$/, '').toLowerCase();

    const hostname = parsed.hostname.toLowerCase();
    const ipFlag = isIpAddress(hostname);
    const domainParts = ipFlag
      ? { subdomain: '', mainDomain: hostname, sld: '', tld: '(Alamat IP)', subdomainLevels: 0 }
      : splitDomainParts(hostname);

    const queryParams = [];
    parsed.searchParams.forEach((value, key) => {
      queryParams.push({ key, value });
    });

    const userInfo = userInfoRaw || (parsed.username ? (parsed.password ? `${parsed.username}:${parsed.password}` : parsed.username) : '');

    return {
      valid: true,
      rawInput: trimmed,
      normalizedUrl: parsed.href,
      protocol,
      protocolOmitted,
      userInfo,
      hasAtSymbol: hasAtSymbol || Boolean(parsed.username),
      rawAuthority,
      rawHostname,
      hostname,
      port: parsed.port || '',
      subdomain: domainParts.subdomain,
      subdomainLevels: domainParts.subdomainLevels,
      mainDomain: domainParts.mainDomain,
      sld: domainParts.sld,
      tld: domainParts.tld,
      path: parsed.pathname || '/',
      query: parsed.search || '',
      queryParams,
      hash: parsed.hash || '',
      isIp: ipFlag,
      isDangerousScheme: false
    };
  }

  function tokenMatchesBrand(text, brandSld) {
    if (!text || !brandSld) return false;
    const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    if (tokens.includes(brandSld)) return true;
    if (brandSld.length >= 4 && text.toLowerCase().includes(brandSld)) return true;
    return false;
  }

  function analyzeUrl(rawInput) {
    const anatomy = parseUrlAnatomy(rawInput);
    if (!anatomy.valid) {
      return {
        valid: false,
        error: anatomy.error,
        rawInput: (rawInput || '').trim()
      };
    }

    let score = 0;
    const redFlags = [];
    const greenFlags = [];

    function addRed(title, detail, weight) {
      score += weight;
      redFlags.push({ title, detail, weight });
    }

    function addGreen(title, detail) {
      greenFlags.push({ title, detail });
    }

    // 1. Pemeriksaan Protokol
    if (anatomy.isDangerousScheme) {
      addRed(
        `Skema Berbahaya (${anatomy.protocol}:)`,
        'Tautan menggunakan skema eksekusi skrip atau data inline yang sering dipakai untuk mencuri sesi atau menyisipkan kode berbahaya.',
        55
      );
    } else if (anatomy.protocolOmitted) {
      addGreen(
        'Protokol Tidak Ditulis Eksplisit',
        'Teks tidak menyertakan http:// atau https://, sehingga dianalisis sebagai domain standar. Pastikan situs asli mendukung HTTPS.'
      );
    } else if (anatomy.protocol === 'http') {
      addRed(
        'Tidak Menggunakan HTTPS (http://)',
        'Koneksi HTTP tidak terenkripsi sehingga data login atau formulir yang Anda kirim rentan disadap pihak ketiga.',
        20
      );
    } else if (anatomy.protocol === 'https') {
      addGreen(
        'Menggunakan Enkripsi HTTPS',
        'Lalu lintas data antara browser dan server terenkripsi (catatan: situs phishing juga bisa memakai HTTPS gratis).'
      );
    } else {
      addRed(
        `Protokol Tidak Umum (${anatomy.protocol}://)`,
        'Tautan tidak memakai protokol web standar HTTPS.',
        25
      );
    }

    // 2. Alamat IP Langsung
    if (anatomy.isIp) {
      addRed(
        'Menggunakan Alamat IP Langsung',
        `Tautan mengarah ke IP (${anatomy.hostname}) alih-alih nama domain resmi. Bank, instansi pemerintah, dan layanan terpercaya tidak menggunakan IP mentah untuk halaman publik.`,
        40
      );
    }

    // 3. Simbol '@' (URL Obfuscation)
    if (anatomy.hasAtSymbol) {
      addRed(
        'Terdapat Simbol "@" (URL Obfuscation)',
        `Teks sebelum "@" ("${anatomy.userInfo}") diabaikan browser sebagai kredensial, sedangkan tujuan sebenarnya adalah "${anatomy.hostname}". Trik ini menipu pengguna agar mengira mengunjungi situs resmi.`,
        45
      );
    } else if (!anatomy.isDangerousScheme) {
      addGreen(
        'Bebas Teknik Pengaburan "@"',
        'Tidak ditemukan simbol "@" yang membelokkan tujuan domain sebenarnya.'
      );
    }

    // 4. Punycode (xn--) atau Karakter Homograph Non-ASCII
    const hasPunycode = anatomy.hostname.split('.').some((label) => label.startsWith('xn--'));
    const hasNonAsciiHost = /[^\x00-\x7f]/.test(anatomy.rawHostname || '');
    if (hasPunycode || hasNonAsciiHost) {
      addRed(
        'Indikasi Serangan Homograph / Punycode',
        `Hostname mengandung karakter non-ASCII atau kode Punycode (${anatomy.hostname}). Penyerang memakai huruf asing yang mirip alfabet Latin (mis. aksara Sirilik) untuk meniru merek asli.`,
        65
      );
    } else if (!anatomy.isDangerousScheme) {
      addGreen(
        'Bebas Punycode / Homograph',
        'Nama domain hanya memakai karakter ASCII standar tanpa penyamaran karakter asing.'
      );
    }

    // 5. Subdomain Berlebihan & Panjang URL Ekstrem
    if (anatomy.subdomainLevels > 2) {
      addRed(
        `Subdomain Terlalu Banyak (${anatomy.subdomainLevels} level)`,
        `Subdomain "${anatomy.subdomain}" bertingkat lebih dari 2 level. Pola ini sering digunakan untuk menyembunyikan domain utama asli di bagian paling kanan.`,
        20
      );
    } else if (!anatomy.isIp && !anatomy.isDangerousScheme) {
      addGreen(
        'Struktur Subdomain Wajar',
        anatomy.subdomain
          ? `Hanya memiliki ${anatomy.subdomainLevels} level subdomain (${anatomy.subdomain}).`
          : 'Tidak memiliki subdomain berlapis.'
      );
    }

    const urlLen = anatomy.rawInput.length;
    if (urlLen > 160) {
      addRed(
        `Panjang URL Ekstrem (${urlLen} karakter)`,
        'URL sangat panjang (> 160 karakter), sering digunakan untuk mengaburkan domain asli di layar HP yang sempit.',
        18
      );
    } else if (urlLen > 100) {
      addRed(
        `URL Cukup Panjang (${urlLen} karakter)`,
        'URL melebihi 100 karakter; periksa dengan teliti bagian domain utama sebelum percaya.',
        10
      );
    }

    // Port non-standar
    if (anatomy.port && !['80', '443'].includes(anatomy.port)) {
      addRed(
        `Menggunakan Port Non-Standar (:${anatomy.port})`,
        'Layanan web resmi hampir selalu berjalan di port standar tanpa menuliskan nomor port.',
        15
      );
    }

    // 6. Ekstensi File Berbahaya (.apk, .exe, .scr, .zip, .msi)
    const lowerPath = anatomy.path.toLowerCase();
    const lowerQuery = anatomy.query.toLowerCase();
    let foundDangerousExt = null;
    for (const item of DANGEROUS_EXTENSIONS) {
      const regex = new RegExp(`\\${item.ext}(?:$|[?&#/\\s])`, 'i');
      if (regex.test(lowerPath) || regex.test(lowerQuery)) {
        foundDangerousExt = item;
        break;
      }
    }

    if (foundDangerousExt) {
      addRed(
        `Mengarah ke File Berbahaya (${foundDangerousExt.ext})`,
        `Tautan berpotensi mengunduh ${foundDangerousExt.desc}. Modus penipuan di Indonesia sering menyamarkan file .apk sebagai undangan nikah, resi paket, atau tagihan.`,
        foundDangerousExt.weight
      );
    } else if (!anatomy.isDangerousScheme) {
      addGreen(
        'Tidak Mengarah ke File Installer Berbahaya',
        'Tidak terdeteksi ekstensi berbahaya (.apk, .exe, .scr, .zip, .msi) pada path atau parameter.'
      );
    }

    // 7. Pemendek Tautan (URL Shortener)
    const isShortener = SHORTENERS.has(anatomy.mainDomain) || SHORTENERS.has(anatomy.hostname);
    if (isShortener) {
      addRed(
        `Menggunakan Pemendek Tautan (${anatomy.mainDomain})`,
        'Tujuan akhir tautan tersembunyi di balik layanan shortlink. Anda tidak bisa memastikan halaman aslinya sebelum dibuka — jangan langsung memasukkan data sensitif setelah diarahkan.',
        30
      );
    }

    // 8. TLD Berisiko Tinggi
    const lastTldSegment = '.' + (anatomy.hostname.split('.').pop() || '');
    if (!anatomy.isIp && (HIGH_RISK_TLDS.has(anatomy.tld) || HIGH_RISK_TLDS.has(lastTldSegment))) {
      const flaggedTld = HIGH_RISK_TLDS.has(anatomy.tld) ? anatomy.tld : lastTldSegment;
      addRed(
        `Ekstensi Domain (TLD) Berisiko Tinggi (${flaggedTld})`,
        `Domain berakhiran ${flaggedTld} berbiaya sangat murah atau gratis sehingga sering disalahgunakan untuk kampanye phishing massal.`,
        25
      );
    }

    // 9. Deteksi Merek Resmi, Typosquatting (Levenshtein), Subdomain Spoofing & Combosquatting
    let isOfficialBrand = false;
    let matchedOfficialBrand = null;

    if (!anatomy.isIp && !anatomy.isDangerousScheme && !isShortener) {
      for (const brand of PROTECTED_BRANDS) {
        if (anatomy.mainDomain === brand.domain) {
          isOfficialBrand = true;
          matchedOfficialBrand = brand;
          break;
        }
      }

      if (isOfficialBrand && !anatomy.hasAtSymbol && !hasPunycode && !hasNonAsciiHost) {
        addGreen(
          `Cocok dengan Domain Resmi ${matchedOfficialBrand.name}`,
          `Domain utama "${anatomy.mainDomain}" adalah domain resmi milik ${matchedOfficialBrand.name}.`
        );
      } else {
        const flaggedBrands = new Set();
        const sldLower = anatomy.sld.toLowerCase();
        const sldNorm = normalizeLookalikes(sldLower);

        for (const brand of PROTECTED_BRANDS) {
          if (flaggedBrands.has(brand.domain)) continue;

          // a. Subdomain Spoofing (contoh: bca.co.id.verifikasi.xyz atau bri.login-aman.top)
          const subLower = anatomy.subdomain.toLowerCase();
          if (
            subLower &&
            (subLower.includes(brand.domain) || tokenMatchesBrand(subLower, brand.sld))
          ) {
            flaggedBrands.add(brand.domain);
            addRed(
              `Penyamaran Subdomain Merek ${brand.name}`,
              `Nama "${brand.name}" ditaruh di bagian subdomain ("${anatomy.subdomain}"), sedangkan pemilik asli situs ini adalah "${anatomy.mainDomain}".`,
              40
            );
            continue;
          }

          // b. SLD sama persis tapi TLD berbeda (misal: bca.xyz, dana.com)
          if (sldLower === brand.sld && anatomy.mainDomain !== brand.domain) {
            flaggedBrands.add(brand.domain);
            addRed(
              `Ekstensi Domain Tidak Sesuai Merek ${brand.name}`,
              `Menggunakan nama "${sldLower}" dengan ekstensi "${anatomy.tld}", padahal domain resmi ${brand.name} adalah "${brand.domain}".`,
              35
            );
            continue;
          }

          // c. Typosquatting via Levenshtein Distance (raw & lookalike normalized)
          const brandSld = brand.sld;
          const distRaw = levenshteinDistance(sldLower, brandSld);
          const distNorm = levenshteinDistance(sldNorm, brandSld);
          const minDist = Math.min(distRaw, distNorm);

          let isTypo = false;
          if (brandSld.length <= 3) {
            // Guard ketat untuk merek 3 huruf (bca, bri, bni, ovo, jne, jnt) agar tidak salah deteksi domain umum seperti bbc.com
            const brandTld = '.' + brand.domain.split('.').slice(1).join('.');
            if (
              sldLower.length === 3 &&
              sldLower !== brandSld &&
              (minDist === 0 || (minDist === 1 && (anatomy.tld === brandTld || hasDigitLookalike(sldLower))))
            ) {
              isTypo = true;
            }
          } else if (brandSld.length <= 5) {
            if (sldLower !== brandSld && (minDist === 0 || minDist === 1)) {
              isTypo = true;
            }
          } else {
            if (
              sldLower !== brandSld &&
              Math.abs(sldLower.length - brandSld.length) <= 2 &&
              minDist <= 2
            ) {
              isTypo = true;
            }
          }

          if (isTypo) {
            flaggedBrands.add(brand.domain);
            addRed(
              `Indikasi Typosquatting Meniru ${brand.name}`,
              `Nama domain "${anatomy.mainDomain}" sangat mirip secara ejaan/tampilan dengan domain resmi "${brand.domain}" (jarak kemiripan Levenshtein: ${minDist}).`,
              65
            );
            continue;
          }

          // d. Combosquatting (menggabungkan merek + kata pancingan dalam SLD, misal: dana-kaget.xyz, verifikasi-bca.com)
          const hasBrandInCombo =
            brandSld.length >= 4
              ? sldLower.includes(brandSld) || sldNorm.includes(brandSld)
              : tokenMatchesBrand(sldLower, brandSld) || tokenMatchesBrand(sldNorm, brandSld);

          if (hasBrandInCombo && sldLower !== brandSld) {
            flaggedBrands.add(brand.domain);
            addRed(
              `Domain Tiruan Mengandung Nama ${brand.name}`,
              `Domain "${anatomy.mainDomain}" menyelipkan nama "${brand.name}" yang dikombinasikan dengan kata lain untuk mengecoh korban.`,
              35
            );
          }
        }
      }
    }

    // Banyak tanda hubung di nama domain utama
    const hyphenCount = (anatomy.sld.match(/-/g) || []).length;
    if (hyphenCount >= 3) {
      addRed(
        `Terlalu Banyak Tanda Hubung (${hyphenCount} tanda "-")`,
        `Domain "${anatomy.mainDomain}" memakai banyak tanda hubung, ciri umum domain phishing sekali pakai.`,
        12
      );
    }

    // 10. Kata Kunci Pancingan / Urgensi
    const searchableText = [
      anatomy.subdomain,
      anatomy.sld,
      anatomy.path,
      anatomy.query
    ]
      .join(' ')
      .toLowerCase();

    const matchedKeywords = [];
    for (const kw of URGENCY_KEYWORDS) {
      if (kw.patterns.some((pat) => searchableText.includes(pat))) {
        matchedKeywords.push(kw.label);
      }
    }

    if (matchedKeywords.length > 0) {
      if (isOfficialBrand && !anatomy.hasAtSymbol) {
        addGreen(
          'Kata Kunci Kontekstual pada Domain Resmi',
          `Ditemukan kata (${matchedKeywords.join(', ')}), namun berada di domain resmi ${matchedOfficialBrand.domain}. Tetap periksa apakah Anda memang mengakses fitur tersebut.`
        );
      } else {
        const kwWeight = matchedKeywords.length >= 2 ? 25 : 15;
        addRed(
          `Kata Kunci Pancingan / Urgensi (${matchedKeywords.join(', ')})`,
          'URL mengandung kata pemicu panik atau iming-iming yang sering dipakai penipu untuk mendorong korban bertindak tergesa-gesa.',
          kwWeight
        );
      }
    } else if (!anatomy.isDangerousScheme) {
      addGreen(
        'Bebas Kata Kunci Pancingan',
        'Tidak ditemukan kata-kata pemicu urgensi atau iming-iming hadiah yang mencurigakan pada struktur URL.'
      );
    }

    // Hitung skor akhir 0–100
    const finalScore = Math.max(0, Math.min(100, score));

    let level = 'safe';
    let label = 'Risiko Rendah';
    let summary = 'Tidak ditemukan indikator phishing yang mencolok pada struktur teks tautan ini.';

    if (finalScore >= 60) {
      level = 'danger';
      label = 'Indikasi Phishing / Berbahaya';
      summary = 'Tautan ini memiliki banyak ciri khas penipuan atau distribusi malware. Sangat disarankan untuk TIDAK membukanya.';
    } else if (finalScore >= 25) {
      level = 'warning';
      label = 'Perlu Waspada';
      summary = 'Terdapat pola mencurigakan atau tujuan akhir yang tersembunyi. Verifikasi keaslian pengirim sebelum melanjutkan.';
    }

    // Susun Saran Tindakan konkret
    let adviceTitle = '';
    let adviceSteps = [];

    if (level === 'danger') {
      adviceTitle = 'Jangan Klik & Jangan Berikan Data Apa Pun!';
      adviceSteps = [
        'Tutup pesan ini dan JANGAN membuka tautan maupun mengunduh file yang ditawarkan.',
        'Jangan pernah memasukkan PIN, password, kode OTP, atau nomor kartu ATM pada halaman dari tautan tak dikenal.',
        'Jika pengirim mengaku dari bank, kurir, atau kenalan, konfirmasi langsung melalui nomor call center resmi atau aplikasi resmi — bukan lewat link di chat.',
        'Blokir dan laporkan nomor/akun pengirim agar tidak menipu orang lain.'
      ];
      if (foundDangerousExt && foundDangerousExt.ext === '.apk') {
        adviceSteps.unshift(
          'PERINGATAN APK: Jangan menginstal file .apk dari WhatsApp/SMS karena dapat mencuri isi SMS (termasuk OTP perbankan) secara diam-diam.'
        );
      }
    } else if (level === 'warning') {
      adviceTitle = 'Tahan Diri & Verifikasi Sumbernya Terlebih Dahulu';
      adviceSteps = [
        'Periksa kembali siapa yang mengirim tautan ini dan apakah konteks pesannya masuk akal.',
        'Jika berupa pemendek tautan (shortlink), pastikan tujuan akhirnya melalui pemeriksa keamanan (seperti tombol VirusTotal di bawah) sebelum mengunjungi.',
        'Lebih aman membuka situs atau aplikasi resmi secara manual melalui browser/Play Store/App Store daripada menekan tautan dari pesan.'
      ];
    } else {
      adviceTitle = 'Struktur URL Terlihat Wajar, Tetap Terapkan Kebiasaan Aman';
      adviceSteps = [
        'Pastikan ejaan domain utama yang disorot di atas benar-benar sesuai dengan layanan yang ingin Anda tuju.',
        'Periksa ikon gembok HTTPS di browser saat halaman terbuka dan pastikan tidak ada permintaan data sensitif yang tidak wajar.',
        'Jika Anda merasa tidak pernah meminta layanan atau transaksi terkait pesan tersebut, abaikan pesan.'
      ];
    }

    const vtTarget = isShortener ? anatomy.normalizedUrl : anatomy.hostname;
    const virusTotalUrl = `https://www.virustotal.com/gui/search/${encodeURIComponent(vtTarget)}`;

    return {
      valid: true,
      rawInput: anatomy.rawInput,
      defangedUrl: defangUrl(anatomy.rawInput),
      score: finalScore,
      level,
      label,
      summary,
      anatomy,
      redFlags,
      greenFlags,
      advice: {
        title: adviceTitle,
        steps: adviceSteps
      },
      virusTotalUrl,
      disclaimer:
        'Catatan: Analisis statis berbasis pola membantu deteksi awal tanpa menyentuh situs target, namun kewaspadaan pengguna tetap menjadi pertahanan utama.'
    };
  }

  global.CekTautanAnalyzer = {
    PRESET_EXAMPLES,
    PROTECTED_BRANDS,
    extractUrlsFromText,
    defangUrl,
    levenshteinDistance,
    parseUrlAnatomy,
    analyzeUrl
  };
})(window);
