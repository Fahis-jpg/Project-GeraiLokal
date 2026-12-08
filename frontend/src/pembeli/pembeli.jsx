import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { CheckCircle2, Building2, MapPin, Phone, X } from 'lucide-react';
import StorefrontLayout from '../components/StorefrontLayout';
import BerandaView from './BerandaView';
import KatalogView from './KatalogView';
import ProductOverview from './ProductOverview';
import UserProfile from './userProfile';
import KeranjangView from './KeranjangView';
import CheckoutFlowView from './CheckoutFlowView';
import PaymentModal from './PaymentModal';
import { calculateShipping, formatProfileAddress } from '../utils/shippingUtils';

function readStoredCart(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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
  // Halaman aktif: 'beranda' | 'katalog' | 'product' | 'cart' | 'checkout' | 'orders' | 'profile'
  const [activePage, setActivePage] = useState('beranda');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [infoModal, setInfoModal] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Keranjang persisten di localStorage agar tidak hilang saat refresh
  const cartStorageKey = user?.id ? `gl_cart_user_${user.id}` : 'gl_cart_guest';
  const [prevUserId, setPrevUserId] = useState(user?.id ?? null);
  const [cart, setCart] = useState(() => readStoredCart(cartStorageKey));
  const [selectedCartIds, setSelectedCartIds] = useState(() =>
    readStoredCart(cartStorageKey).map((item) => item.id)
  );

  const [customProvince, setCustomProvince] = useState(null);
  const [customCity, setCustomCity] = useState(null);
  const [customAddress, setCustomAddress] = useState(null);
  const [customPhone, setCustomPhone] = useState(null);
  const [customIsEditing, setCustomIsEditing] = useState(null);
  const [shippingCourier, setShippingCourier] = useState('reguler');
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [checkoutError, setCheckoutError] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [activeCheckoutOrder, setActiveCheckoutOrder] = useState(null);
  const [myOrders, setMyOrders] = useState([]);
  const [unpaidOrdersCount, setUnpaidOrdersCount] = useState(0);

  // Modal Pembayaran Ulang dari Tab Pesanan Saya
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

  // Sinkronkan keranjang saat akun login/logout berubah (gabungkan keranjang guest ke akun jika ada)
  const currentUserId = user?.id ?? null;
  if (currentUserId !== prevUserId) {
    setPrevUserId(currentUserId);
    if (currentUserId) {
      const userCart = readStoredCart(`gl_cart_user_${currentUserId}`);
      const guestCart = readStoredCart('gl_cart_guest');

      if (guestCart.length > 0) {
        const merged = [...userCart];
        for (const gItem of guestCart) {
          const idx = merged.findIndex((x) => x.id === gItem.id);
          if (idx >= 0) {
            merged[idx] = {
              ...merged[idx],
              quantity: Math.min(
                merged[idx].quantity + gItem.quantity,
                Number(gItem.stock || merged[idx].stock || 99)
              ),
            };
          } else {
            merged.push(gItem);
          }
        }
        localStorage.removeItem('gl_cart_guest');
        setCart(merged);
        setSelectedCartIds(merged.map((x) => x.id));
      } else {
        setCart(userCart);
        setSelectedCartIds(userCart.map((x) => x.id));
      }
    } else {
      const guestCart = readStoredCart('gl_cart_guest');
      setCart(guestCart);
      setSelectedCartIds(guestCart.map((x) => x.id));
    }
  }

  // Simpan setiap perubahan keranjang ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch (err) {
      console.error('Gagal menyimpan keranjang:', err);
    }
  }, [cart, cartStorageKey]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const refreshUserOrders = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/orders/my-orders');
      const list = Array.isArray(res.data) ? res.data : [];
      setMyOrders(list);
      const unpaid = list.filter(
        (o) => String(o.status || '').toLowerCase() === 'unpaid'
      ).length;
      setUnpaidOrdersCount(unpaid);
    } catch (err) {
      console.error(err);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    api.get('/orders/my-orders')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setMyOrders(list);
        const unpaid = list.filter(
          (o) => String(o.status || '').toLowerCase() === 'unpaid'
        ).length;
        setUnpaidOrdersCount(unpaid);
      })
      .catch(console.error);

    return () => {
      active = false;
    };
  }, [activePage, user]);

  const displayedOrders = user ? myOrders : [];
  const displayedUnpaidCount = user ? unpaidOrdersCount : 0;

  const handleNavigatePage = (targetPage) => {
    if ((targetPage === 'orders' || targetPage === 'profile') && !user) {
      onOpenAuth();
      return;
    }
    if (targetPage === 'beranda') {
      setSelectedCategory(null);
      setSearchQuery('');
      setSortBy('default');
      onFetchProducts('');
    }
    setActivePage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    setSelectedCategory(null);
    setActivePage('katalog');
    await onSearchProducts(searchQuery);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearSearch = async () => {
    setSearchQuery('');
    setSelectedCategory(null);
    await onFetchProducts('');
  };

  const handleSelectCategory = async (catId) => {
    setSelectedCategory(catId);
    setSearchQuery('');
    setActivePage('katalog');
    await onFetchProducts(catId || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetCatalogFilters = async () => {
    setSelectedCategory(null);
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
    setSelectedCartIds((prev) =>
      prev.includes(product.id) ? prev : [...prev, product.id]
    );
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
    setSelectedCartIds((prev) => prev.filter((itemId) => itemId !== id));
  };

  const toggleSelectAllCart = () => {
    if (cart.every((item) => selectedCartIds.includes(item.id))) {
      setSelectedCartIds([]);
    } else {
      setSelectedCartIds(cart.map((item) => item.id));
    }
  };

  const toggleSelectCartItem = (id) => {
    setSelectedCartIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const checkoutItems = cart.filter((item) => selectedCartIds.includes(item.id));
  const subtotalCheckoutAmount = checkoutItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const shippingCalc = calculateShipping({
    province: shippingProvince,
    city: shippingCity,
    subtotal: subtotalCheckoutAmount,
    courier: shippingCourier,
  });

  const handleProceedToCheckout = () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setCheckoutError('');
    setActiveCheckoutOrder(null);
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateCheckoutOrder = async (note = '') => {
    setCheckoutError('');
    if (!user) {
      onOpenAuth();
      return null;
    }
    if (!shippingProvince.trim() || !shippingAddress.trim()) {
      setCheckoutError('Provinsi dan alamat lengkap pengiriman wajib diisi.');
      setCustomIsEditing(true);
      return null;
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
    } • Kurir: ${courierLabel}${note ? ` • Catatan: ${note.trim()}` : ''}`;

    setCreatingOrder(true);
    try {
      const res = await api.post('/orders', {
        payment_method: String(paymentMethod || 'QRIS').trim(),
        shipping_address: fullShippingSummary,
        shipping_cost: shippingCalc.finalCost,
        shipping_courier: courierLabel,
        recipient_phone: recipientPhone,
        items: checkoutItems.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      });

      const orderPayload = {
        ...res.data,
        items: checkoutItems,
        shipping_cost: shippingCalc.finalCost,
        total_amount: subtotalCheckoutAmount + shippingCalc.finalCost,
      };
      setActiveCheckoutOrder(orderPayload);

      setCart((prev) => prev.filter((item) => !selectedCartIds.includes(item.id)));
      setSelectedCartIds([]);
      await refreshUserOrders();
      await onRefreshData();
      return orderPayload;
    } catch (err) {
      setCheckoutError(err.response?.data?.error || 'Gagal membuat pesanan.');
      return null;
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleConfirmCheckoutPayment = async () => {
    if (!activeCheckoutOrder) return false;
    setConfirmingPayment(true);
    try {
      await api.post(`/orders/${activeCheckoutOrder.id}/pay`);
      await refreshUserOrders();
      await onRefreshData();
      return true;
    } catch (err) {
      setToastMessage(err.response?.data?.error || 'Gagal mengonfirmasi pembayaran.');
      return false;
    } finally {
      setConfirmingPayment(false);
    }
  };

  const handleConfirmModalPayment = async () => {
    if (!paymentModalOrder) return;
    setConfirmingPayment(true);
    try {
      await api.post(`/orders/${paymentModalOrder.id}/pay`);
      setPaymentModalOrder(null);
      setToastMessage('Konfirmasi pembayaran terkirim! Menunggu verifikasi Admin BUMDes.');
      await refreshUserOrders();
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
        unpaidOrdersCount: displayedUnpaidCount,
        searchQuery,
        onSearchQueryChange: setSearchQuery,
        onSearchSubmit: handleSearchSubmit,
        onClearSearch: handleClearSearch,
        totalCartItems,
        onOpenCart: () => handleNavigatePage('cart'),
        onOpenAuth,
        onSwitchToAdmin,
        onLogout: () => {
          resetShippingOverrides();
          onLogout();
        },
      }}
    >
      {/* TOAST NOTIFIKASI DI TENGAH BAWAH */}
      {toastMessage && (
        <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-[#12213E] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-[#FAB800]/50 text-xs sm:text-sm font-semibold max-w-[92vw]">
          <CheckCircle2 className="w-5 h-5 text-[#FAB800] shrink-0" />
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
              handleNavigatePage('cart');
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
            handleNavigatePage('cart');
          }}
          onSelectProduct={(prod) => openProductDetail(prod)}
          onGoToKatalog={() => handleNavigatePage('katalog')}
          onBack={() => {
            setSelectedProduct(null);
            setActivePage('katalog');
          }}
        />
      )}

      {/* 4. HALAMAN KERANJANG SAYA */}
      {activePage === 'cart' && (
        <KeranjangView
          cart={cart}
          selectedIds={selectedCartIds}
          onToggleSelectAll={toggleSelectAllCart}
          onToggleSelectItem={toggleSelectCartItem}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={removeFromCart}
          onProceedToCheckout={handleProceedToCheckout}
          onBackToKatalog={() => handleNavigatePage('katalog')}
        />
      )}

      {/* 5. HALAMAN CHECKOUT -> PEMBAYARAN (QRIS / TF) -> KONFIRMASI */}
      {activePage === 'checkout' && (
        <CheckoutFlowView
          user={user}
          items={checkoutItems}
          bumdesProfile={bumdesProfile}
          shippingProvince={shippingProvince}
          shippingCity={shippingCity}
          shippingAddress={shippingAddress}
          recipientPhone={recipientPhone}
          isEditingAddress={isEditingAddress}
          shippingCourier={shippingCourier}
          shippingCalc={shippingCalc}
          paymentMethod={paymentMethod}
          checkoutError={checkoutError}
          creatingOrder={creatingOrder}
          activeOrder={activeCheckoutOrder}
          confirmingPayment={confirmingPayment}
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
          onUpdateQuantity={updateCartQuantity}
          onSubmitOrder={handleCreateCheckoutOrder}
          onConfirmPayment={handleConfirmCheckoutPayment}
          onGoToOrders={() => handleNavigatePage('orders')}
          onBackToCart={() => handleNavigatePage('cart')}
        />
      )}

      {/* 6. HALAMAN AKUN PENGGUNA (PROFIL SAYA, PESANAN SAYA & ALAMAT SAYA) */}
      {(activePage === 'profile' || activePage === 'orders') && user && (
        <UserProfile
          key={activePage}
          user={user}
          initialTab={activePage === 'orders' ? 'orders' : 'profile'}
          orders={displayedOrders}
          onPayNow={(order) => setPaymentModalOrder(order)}
          onProfileSaved={(updatedUser) => {
            resetShippingOverrides();
            if (onUserUpdated) onUserUpdated(updatedUser);
            setToastMessage('Data profil dan alamat berhasil diperbarui');
          }}
          onLogout={() => {
            resetShippingOverrides();
            onLogout();
          }}
        />
      )}

      {/* MODAL PEMBAYARAN ULANG DARI TAB PESANAN SAYA */}
      <PaymentModal
        order={paymentModalOrder}
        bumdesProfile={bumdesProfile}
        confirming={confirmingPayment}
        onConfirmPaid={handleConfirmModalPayment}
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
                <li>Lengkapi alamat utama di menu <strong>Alamat Saya</strong> agar ongkir terhitung otomatis.</li>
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