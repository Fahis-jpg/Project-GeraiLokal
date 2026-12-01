import { useState } from 'react';

export default function Footer({
  bumdesProfile,
  onNavigatePage,
  onOpenModal,
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus('Terima kasih telah berlangganan Kabar Desa GeraiLokal!');
    setNewsletterEmail('');
  };

  return (
    <footer className="bg-[#12213E] text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          <div className="md:col-span-4 space-y-4">
            <div className="inline-flex items-center gap-2 bg-white px-3.5 py-2 rounded-lg">
              <img
                src="/Images/Logo.png"
                alt="GeraiLokal"
                className="w-6 h-6 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="font-bold text-base text-[#12213E]">
                Gerai<span className="text-[#FAB800]">Lokal</span>
              </span>
            </div>
            <p className="text-xs text-[#D0D5DD] leading-relaxed max-w-xs">
              {bumdesProfile?.description ||
                'Platform e-commerce resmi pemberdayaan hasil tani dan UMKM desa secara digital, aman, dan terpercaya.'}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-white">Navigasi</h3>
            <ul className="space-y-2 text-xs text-[#D0D5DD]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigatePage('beranda')}
                  className="hover:text-[#FAB800] transition cursor-pointer bg-transparent border-0 p-0"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigatePage('katalog')}
                  className="hover:text-[#FAB800] transition cursor-pointer bg-transparent border-0 p-0"
                >
                  Katalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigatePage('orders')}
                  className="hover:text-[#FAB800] transition cursor-pointer bg-transparent border-0 p-0"
                >
                  Pesanan Saya
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-white">Informasi</h3>
            <ul className="space-y-2 text-xs text-[#D0D5DD]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('about')}
                  className="hover:text-[#FAB800] transition cursor-pointer bg-transparent border-0 p-0"
                >
                  Tentang BUMDes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('guide')}
                  className="hover:text-[#FAB800] transition cursor-pointer bg-transparent border-0 p-0"
                >
                  Cara Belanja
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold tracking-wider uppercase text-white">
              Langganan Kabar Desa
            </h3>
            <form onSubmit={handleNewsletterSubmit} className="flex items-stretch">
              <input
                type="email"
                required
                placeholder="Masukkan email Anda"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="flex-1 h-10 px-3.5 rounded-l-lg bg-white text-[#12213E] text-xs placeholder:text-[#8F9AAA] focus:outline-none border-0"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-r-lg bg-[#FAB800] hover:bg-[#FFC833] text-[#12213E] text-xs font-semibold transition cursor-pointer border-0"
              >
                Kirim
              </button>
            </form>
            {newsletterStatus && (
              <p className="text-[11px] text-[#FFE499]">{newsletterStatus}</p>
            )}
          </div>
        </div>

        <p className="pt-6 text-center text-[11px] text-[#8F9AAA]">
          © 2026 {bumdesProfile?.shop_name || 'GeraiLokal'} - Platform E-Commerce UMKM Desa. All rights reserved.
        </p>
      </div>
    </footer>
  );
}