import QRCode from 'qrcode';
import jsQR from 'jsqr';

// Hitung ulang CRC16-CCITT standar EMVCo QRIS
function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Sisipkan nominal transaksi (Tag 54) ke payload string QRIS statis
export function convertStaticToDynamicQris(staticPayload, amount) {
  if (!staticPayload || typeof staticPayload !== 'string') return null;

  const crcIndex = staticPayload.lastIndexOf('6304');
  if (crcIndex === -1) return null;

  let raw = staticPayload.substring(0, crcIndex);

  // Ubah Point of Initiation Method dari 010211 (Statis) ke 010212 (Dinamis)
  raw = raw.replace('010211', '010212');

  // Hapus Tag 54 lama jika sudah ada
  raw = raw.replace(/54\d{2}\d+/, '');

  const cleanAmount = String(Math.round(Number(amount) || 0));
  if (Number(cleanAmount) > 0) {
    const amountTag = `54${String(cleanAmount.length).padStart(2, '0')}${cleanAmount}`;

    // Sisipkan Tag 54 tepat sebelum Tag 58 (Country Code "5802ID")
    const countryIdx = raw.indexOf('5802ID');
    if (countryIdx !== -1) {
      raw = raw.slice(0, countryIdx) + amountTag + raw.slice(countryIdx);
    } else {
      raw += amountTag;
    }
  }

  const payloadWithCrcTag = `${raw}6304`;
  return `${payloadWithCrcTag}${crc16(payloadWithCrcTag)}`;
}

// Baca gambar QRIS BUMDes -> sisipkan nominal -> kembalikan gambar QR hitam standar (Data URL)
export async function generateDynamicQrisImage(baseQrisImageUrl, amount) {
  if (!baseQrisImageUrl) return null;

  return new Promise((resolve) => {
    const img = new Image();
    if (!baseQrisImageUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);

        if (!decoded?.data) {
          resolve(baseQrisImageUrl);
          return;
        }

        const dynamicPayload = convertStaticToDynamicQris(decoded.data, amount);
        if (!dynamicPayload) {
          resolve(baseQrisImageUrl);
          return;
        }

        const qrDataUrl = await QRCode.toDataURL(dynamicPayload, {
          width: 340,
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#000000', light: '#FFFFFF' },
        });
        resolve(qrDataUrl);
      } catch {
        resolve(baseQrisImageUrl);
      }
    };

    img.onerror = () => resolve(baseQrisImageUrl);
    img.src = baseQrisImageUrl;
  });
}