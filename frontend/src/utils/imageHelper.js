export function processImageFile(file, maxDimension = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Gagal memuat file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export function normalizeProductImages(product) {
  if (!product) return [];
  let parsed = [];
  if (Array.isArray(product.images)) {
    parsed = product.images.filter(Boolean);
  } else if (typeof product.images === 'string' && product.images.trim()) {
    try {
      const json = JSON.parse(product.images);
      if (Array.isArray(json)) parsed = json.filter(Boolean);
    } catch {
      parsed = [];
    }
  }
  if (parsed.length === 0 && product.image_url) {
    parsed = [product.image_url];
  }
  return parsed.slice(0, 4);
}