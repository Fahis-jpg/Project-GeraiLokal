export const INDONESIAN_PROVINCES = [
  'Jawa Timur',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Barat',
  'DKI Jakarta',
  'Banten',
  'Bali',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Lampung',
  'Sumatera Selatan',
  'Sumatera Barat',
  'Sumatera Utara',
  'Riau',
  'Kepulauan Riau',
  'Jambi',
  'Bengkulu',
  'Aceh',
  'Bangka Belitung',
  'Kalimantan Barat',
  'Kalimantan Tengah',
  'Kalimantan Selatan',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Sulawesi Selatan',
  'Sulawesi Tenggara',
  'Sulawesi Tengah',
  'Sulawesi Utara',
  'Sulawesi Barat',
  'Gorontalo',
  'Maluku',
  'Maluku Utara',
  'Papua',
  'Papua Barat',
  'Papua Tengah',
  'Papua Pegunungan',
  'Papua Selatan',
  'Papua Barat Daya',
];

const JAVA_PROVINCES = [
  'Jawa Timur',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Barat',
  'DKI Jakarta',
  'Banten',
];

const NEARBY_JATIM_CITIES = [
  'sidoarjo',
  'surabaya',
  'mojokerto',
  'pasuruan',
  'gresik',
  'malang',
  'jombang',
];

export const FREE_SHIPPING_MIN = 150000;

export function toTitleCaseRegion(str = '') {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => {
      if (word === 'dki' || word === 'di') return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function isJavaProvince(province = '') {
  return JAVA_PROVINCES.some((p) => p.toLowerCase() === province.trim().toLowerCase());
}

/**
 * Menghitung ongkos kirim otomatis berdasarkan Provinsi, Kota, Subtotal, dan Layanan Kurir.
 */
export function calculateShipping({
  province = '',
  city = '',
  subtotal = 0,
  courier = 'reguler',
}) {
  const cleanProv = province.trim().toLowerCase();
  const cleanCity = city.trim().toLowerCase();

  if (!cleanProv) {
    return {
      baseCost: 0,
      finalCost: 0,
      isFreeShipping: false,
      zoneLabel: 'Pilih provinsi untuk menghitung ongkir',
      estimatedDays: '-',
      hasDestination: false,
    };
  }

  let baseCost;
  let zoneLabel;
  let estimatedDays;

  if (cleanProv === 'jawa timur') {
    const isNearby = NEARBY_JATIM_CITIES.some((c) => cleanCity.includes(c));
    baseCost = isNearby ? 10000 : 14000;
    zoneLabel = isNearby ? 'Zona Lokal (Jawa Timur Sekitar)' : 'Zona Dalam Provinsi (Jawa Timur)';
    estimatedDays = isNearby ? '1–2 hari' : '2–3 hari';
  } else if (isJavaProvince(province)) {
    baseCost = 18000;
    zoneLabel = 'Zona Pulau Jawa';
    estimatedDays = '2–4 hari';
  } else if (cleanProv.includes('bali') || cleanProv.includes('nusa tenggara')) {
    baseCost = 24000;
    zoneLabel = 'Zona Bali & Nusa Tenggara';
    estimatedDays = '3–5 hari';
  } else if (
    cleanProv.includes('sumatera') ||
    cleanProv.includes('lampung') ||
    cleanProv.includes('riau') ||
    cleanProv.includes('jambi') ||
    cleanProv.includes('bengkulu') ||
    cleanProv.includes('aceh') ||
    cleanProv.includes('bangka')
  ) {
    baseCost = 30000;
    zoneLabel = 'Zona Sumatera';
    estimatedDays = '4–6 hari';
  } else if (cleanProv.includes('kalimantan')) {
    baseCost = 34000;
    zoneLabel = 'Zona Kalimantan';
    estimatedDays = '4–7 hari';
  } else if (cleanProv.includes('sulawesi') || cleanProv.includes('gorontalo')) {
    baseCost = 38000;
    zoneLabel = 'Zona Sulawesi';
    estimatedDays = '5–7 hari';
  } else {
    baseCost = 50000;
    zoneLabel = 'Zona Maluku & Papua';
    estimatedDays = '6–10 hari';
  }

  if (courier === 'hemat') {
    baseCost = Math.round((baseCost * 0.8) / 1000) * 1000;
    estimatedDays = '4–7 hari';
  } else if (courier === 'instan') {
    baseCost += 6000;
    estimatedDays = '1 hari sampai';
  }

  const eligibleFreeShipping =
    isJavaProvince(province) && Number(subtotal) >= FREE_SHIPPING_MIN && courier !== 'instan';

  return {
    baseCost,
    finalCost: eligibleFreeShipping ? 0 : baseCost,
    isFreeShipping: eligibleFreeShipping,
    zoneLabel,
    estimatedDays,
    hasDestination: true,
  };
}

/**
 * Menggabungkan komponen alamat profil menjadi string alamat pengiriman rapi.
 */
export function formatProfileAddress(profile) {
  if (!profile) return '';
  const parts = [
    profile.address,
    profile.village ? `Desa/Kel. ${profile.village}` : '',
    profile.district ? `Kec. ${profile.district}` : '',
    profile.city,
    profile.province,
    profile.postal_code,
  ]
    .map((item) => (item || '').trim())
    .filter(Boolean);

  return parts.join(', ');
}