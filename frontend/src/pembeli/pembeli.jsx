import { useState, useEffect } from 'react';
import api from '../utils/api';
import { CheckCircle2, Building2, MapPin, Phone, X } from 'lucide-react';
import StorefrontLayout from '../components/StorefrontLayout';
import BerandaView from './BerandaView';
import KatalogView from './KatalogView';
import PesananSayaView from './PesananSayaView';
import ProductOverview from './ProductOverview';
import UserProfile from './UserProfile';
import CartDrawer from './CartDrawer';
import PaymentModal from './PaymentModal';
import { calculateShipping, formatProfileAddress } from '../utils/shippingUtils';

export default function Pembeli({
  user,
  products,
  categories,
  bumdesProfile,
  loading,
  onFetchProducts,
  onSearchProducts,
  onRefreshData,
  onUserUpdated,
  onOpenAuth,
  onSwitchToAdmin,
  onLogout,
}) {
  // Halaman aktif: 'beranda' | 'katalog' | 'product' | 'orders' | 'profile'
  const [activePage, setActivePage] = useState('beranda');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [infoModal, setInfoModal] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Keranjang & Pengiriman
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [customProvince, setCustomProvince] = useState(null);
  const [customCity, setCustomCity] = useState(null);
  const [customAddress, setCustomAddress] = useState(null);
  const [customPhone, setCustomPhone] = useState(null);
  const [customIsEditing, setCustomIsEditing] = useState(null);
  const [shippingCourier, setShippingCourier] = useState('reguler');
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [checkoutError, setCheckoutError] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [myOrders, setMyOrders] = useState([]);

  // Modal Pembayaran
  const [paymentModalOrder, setPaymentModalOrder] = useState(null);
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  const shippingProvince = customProvince ?? (user?.province || '');
  const shippingCity = customCity ?? (user?.city || '');
  const shippingAddress = customAddress ?? formatProfileAddress(user);
  const recipientPhone = customPhone ?? (user?.phone || '');
  const isEditingAddress = customIsEditing ?? (!user?.province || !user?.address);

  const resetShippingOverrides = () => {
    setCustomProvince(null);
    setCustomCity(null);
    setCustomAddress(null);
    setCustomPhone(null);
    setCustomIsEditing(null);
  };

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;
    if (activePage === 'orders' && user) {
      api.get('/orders/my-orders')
        .then((res) => {
          if (active) setMyOrders(res.data);
        })
        .catch(console.error);
    }
    return () => {
      active = false;
    };
  }, [activePage, user]);

  const handleNavigatePage = (targetPage) => {
    if ((targetPage === 'orders' || targetPage === 'profile') && !user) {
      onOpenAuth();
      return;
    }
    if (targetPage === 'beranda') {
      setSelectedCategory('');
      setSearchQuery('');
      setSortBy('default');
      onFetchProducts('');
    }
    setActivePage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    setSelectedCategory('');
    setActivePage('katalog');
    await onSearchProducts(searchQuery);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearSearch = async () => {
    setSearchQuery('');
    setSelectedCategory('');
    await onFetchProducts('');
  };

  const handleSelectCategory = async (catId) => {
    setSelectedCategory(catId);
    setSearchQuery('');
    setActivePage('katalog');
    await onFetchProducts(catId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetCatalogFilters = async () => {
    setSelectedCategory('');
    setSearchQuery('');
    setSortBy('default');
    await onFetchProducts('');
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setActivePage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (product, qty = 1) => {
    if (Number(product.stock) <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + qty, product.stock);
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { ...product, quantity: Math.min(qty, product.stock) }];
    });
    setToastMessage(`"${product.name}" ditambahkan ke keranjang`);
  };

  const updateCartQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = Math.min(item.quantity + delta, item.stock);
          return nextQty > 0 ? { ...item, quantity: nextQty } : null;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCartAmount = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const shippingCalc = calculateShipping({
    province: shippingProvince,
    city: shippingCity,
    subtotal: subtotalCartAmount,
    courier: shippingCourier,
  });

  const grandTotalAmount = subtotalCartAmount + shippingCalc.finalCost;

  const handleCheckout = async (e) => {
    e.preventDefault();
    setCheckoutError('');
    if (!user) {
      setShowCart(false);
      onOpenAuth();
      return;
    }
    if (!shippingProvince.trim() || !shippingAddress.trim()) {
      setCheckoutError('Provinsi dan alamat lengkap pengiriman wajib diisi.');
      setCustomIsEditing(true);
      return;
    }

    const courierLabel =
      shippingCourier === 'hemat'
        ? 'Kargo Hemat'
        : shippingCourier === 'instan'
        ? 'Instan Lokal'
        : 'Reguler';

    const formattedDestination = shippingAddress
      .toLowerCase()
      .includes(shippingProvince.toLowerCase())
      ? shippingAddress.trim()
      : `${shippingAddress.trim()}, ${shippingCity ? `${shippingCity}, ` : ''}${shippingProvince}`;

    const fullShippingSummary = `${formattedDestination}${
      recipientPhone ? ` • Telp: ${recipientPhone}` : ''
    } • Kurir: ${courierLabel} (${
      shippingCalc.finalCost === 0
        ? 'Gratis Ongkir'
        : `Ongkir Rp ${shippingCalc.finalCost.toLocaleString('id-ID')}`
    })`;

    setCreatingOrder(true);
    try {
      const res = await api.post('/orders', {
        payment_method: paymentMethod,
        shipping_address: fullShippingSummary,
        shipping_cost: shippingCalc.finalCost,
        shipping_courier: courierLabel,
        recipient_phone: recipientPhone,
        items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })),
      });

      setCart([]);
      setShowCart(false);
      setPaymentModalOrder(res.data);
      await onRefreshData();
    } catch (err) {
      setCheckoutError(err.response?.data?.error || 'Gagal memproses pesanan');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!paymentModalOrder) return;
    setConfirmingPayment(true);
    try {
      await api.post(`/orders/${paymentModalOrder.id}/pay`);
      setPaymentModalOrder(null);
      setToastMessage('Konfirmasi pembayaran terkirim! Menunggu verifikasi Admin BUMDes.');
      const ordersRes = await api.get('/orders/my-orders');
      setMyOrders(ordersRes.data);
      setActivePage('orders');
      await onRefreshData();
    } catch (err) {
      setToastMessage(err.response?.data?.error || 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setConfirmingPayment(false);
    }
  };

  return (
    <StorefrontLayout
      bumdesProfile={bumdesProfile}
      onNavigatePage={handleNavigatePage}
      onOpenModal={(modalType) => setInfoModal(modalType)}
      navbarProps={{
        user,
        activePage,
        searchQuery,
        onSearchQueryChange: setSearchQuery,
        onSearchSubmit: handleSearchSubmit,
        onClearSearch: handleClearSearch,
        totalCartItems,
        onOpenCart: () => setShowCart(true),
        onOpenAuth,
        onSwitchToAdmin,
        onLogout: () => {
          resetShippingOverrides();
          onLogout();
        },
      }}
    >
      {/* TOAST NOTIFIKASI */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#12213E] text-white px-4 py-3 rounded-xl shadow-lg border border-white/15 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#FAB800] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. HALAMAN BERANDA */}
      {activePage === 'beranda' && (
        <BerandaView
          products={products}
          categories={categories}
          bumdesProfile={bumdesProfile}
          loading={loading}
          onGoToKatalog={() => handleNavigatePage('katalog')}
          onSelectCategoryToKatalog={handleSelectCategory}
          onOpenProduct={openProductDetail}
          onAddToCart={addToCart}
          onBuyPromoNow={(promoProduct) => {
            if (promoProduct && typeof promoProduct.id === 'number') {
              addToCart(promoProduct);
              setShowCart(true);
            } else {
              handleNavigatePage('katalog');
            }
          }}
        />
      )}

      {/* 2. HALAMAN KATALOG */}
      {activePage === 'katalog' && (
        <KatalogView
          products={products}
          categories={categories}
          bumdesProfile={bumdesProfile}
          loading={loading}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onSelectCategory={handleSelectCategory}
          onSortChange={setSortBy}
          onResetFilters={handleResetCatalogFilters}
          onOpenProduct={openProductDetail}
          onAddToCart={addToCart}
        />
      )}

      {/* 3. HALAMAN DETAIL PRODUK */}
      {activePage === 'product' && selectedProduct && (
        <ProductOverview
          key={selectedProduct.id}
          product={selectedProduct}
          products={products}
          bumdesProfile={bumdesProfile}
          onAddToCart={(prod, qty) => addToCart(prod, qty)}
          onBuyNow={(prod, qty) => {
            addToCart(prod, qty);
            setShowCart(true);
          }}
          onSelectProduct={(prod) => openProductDetail(prod)}
          onGoToKatalog={() => handleNavigatePage('katalog')}
          onBack={() => {
            setSelectedProduct(null);
            setActivePage('katalog');
          }}
        />
      )}

      {/* 4. HALAMAN PESANAN SAYA */}
      {activePage === 'orders' && (
        <PesananSayaView
          orders={myOrders}
          onBackToKatalog={() => handleNavigatePage('katalog')}
          onPayNow={(order) => setPaymentModalOrder(order)}
        />
      )}

      {/* 5. HALAMAN PROFIL PENGGUNA */}
      {activePage === 'profile' && user && (
        <UserProfile
          user={user}
          onProfileSaved={(updatedUser) => {
            resetShippingOverrides();
            if (onUserUpdated) onUserUpdated(updatedUser);
            setToastMessage('Profil dan alamat pengiriman berhasil diperbarui');
          }}
          onBack={() => handleNavigatePage('beranda')}
        />
      )}

      {/* DRAWER KERANJANG */}
      <CartDrawer
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        user={user}
        cart={cart}
        totalCartItems={totalCartItems}
        subtotalCartAmount={subtotalCartAmount}
        shippingCalc={shippingCalc}
        grandTotalAmount={grandTotalAmount}
        shippingProvince={shippingProvince}
        shippingCity={shippingCity}
        shippingAddress={shippingAddress}
        recipientPhone={recipientPhone}
        isEditingAddress={isEditingAddress}
        shippingCourier={shippingCourier}
        paymentMethod={paymentMethod}
        checkoutError={checkoutError}
        creatingOrder={creatingOrder}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onChangeProvince={setCustomProvince}
        onChangeCity={setCustomCity}
        onChangeAddress={(val) => {
          setCustomAddress(val);
          if (checkoutError) setCheckoutError('');
        }}
        onChangePhone={setCustomPhone}
        onToggleEditAddress={() => setCustomIsEditing(!isEditingAddress)}
        onChangeCourier={setShippingCourier}
        onChangePaymentMethod={setPaymentMethod}
        onGoToProfile={() => {
          setShowCart(false);
          handleNavigatePage('profile');
        }}
        onSubmitCheckout={handleCheckout}
      />

      {/* MODAL PEMBAYARAN QRIS & TRANSFER BANK */}
      <PaymentModal
        order={paymentModalOrder}
        bumdesProfile={bumdesProfile}
        confirming={confirmingPayment}
        onConfirmPaid={handleConfirmPayment}
        onPayLater={() => {
          setPaymentModalOrder(null);
          setActivePage('orders');
        }}
        onClose={() => setPaymentModalOrder(null)}
      />

      {/* MODAL INFORMASI */}
      {infoModal && (
        <div
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 z-50 bg-[#12213E]/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF8] w-full max-w-md rounded-2xl border border-[#E8E1D3] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E8E1D3] pb-3">
              <h3 className="font-bold text-base text-[#12213E] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#FAB800]" />
                {infoModal === 'about'
                  ? bumdesProfile?.shop_name || 'Tentang GeraiLokal BUMDes'
                  : 'Cara Belanja di GeraiLokal'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="p-1 rounded-lg hover:bg-[#F5F1E8] text-[#12213E] cursor-pointer bg-transparent border-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'about' ? (
              <div className="space-y-3 text-xs text-[#2D3D59] leading-relaxed">
                <p>
                  {bumdesProfile?.description ||
                    'GeraiLokal adalah etalase digital resmi Badan Usaha Milik Desa (BUMDes) untuk memasarkan karya pengrajin, kuliner tradisional, dan hasil bumi warga desa secara langsung.'}
                </p>
                <div className="p-3.5 rounded-xl bg-white border border-[#E8E1D3] space-y-2">
                  <p className="flex items-center gap-2 font-medium text-[#12213E]">
                    <MapPin className="w-3.5 h-3.5 text-[#FAB800] shrink-0" />
                    <span>
                      {bumdesProfile?.address || bumdesProfile?.village_name || 'Desa Keret, Nusantara'}
                    </span>
                  </p>
                  {bumdesProfile?.phone && (
                    <p className="flex items-center gap-2 font-medium text-[#12213E]">
                      <Phone className="w-3.5 h-3.5 text-[#FAB800] shrink-0" />
                      <span>{bumdesProfile.phone}</span>
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <ol className="space-y-2.5 text-xs text-[#2D3D59] list-decimal list-inside leading-relaxed">
                <li>Lengkapi alamat utama di menu <strong>Profil & Alamat Saya</strong> agar ongkir terhitung otomatis.</li>
                <li>Pilih produk unggulan desa pada halaman <strong>Katalog</strong> dan masukkan ke keranjang.</li>
                <li>Pilih metode pembayaran <strong>QRIS</strong> atau <strong>Transfer Bank</strong>, konfirmasi pembayaran, dan pesanan akan diverifikasi oleh Admin BUMDes.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-semibold transition cursor-pointer border-0"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </StorefrontLayout>
  );
}