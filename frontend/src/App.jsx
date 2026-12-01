import { useState, useEffect } from 'react';
import api from './utils/api';
import AdminWorkspace from './admin/AdminWorkspace';
import Pembeli from './pembeli/pembeli';
import Login from './auth/Login';
import Register from './auth/Register';

function extractArray(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (key && Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function App() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bumdesProfile, setBumdesProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('storefront');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [loginNotice, setLoginNotice] = useState('');

  const loadFullUserProfile = async (fallbackUser) => {
    try {
      const profRes = await api.get('/profile');
      if (profRes.data?.success && profRes.data?.data) {
        setUser(profRes.data.data);
        return profRes.data.data;
      }
    } catch {
      // Gunakan data dari /auth/me jika /profile belum tersedia
    }
    setUser(fallbackUser);
    return fallbackUser;
  };

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const authRes = await api.get('/auth/me');
        if (active && authRes.data?.success) {
          const fullUser = await loadFullUserProfile(authRes.data.data);
          if (active && (fullUser.role === 'admin' || fullUser.role === 'admin_master')) {
            setViewMode('admin');
          }
        }
      } catch {
        if (active) setUser(null);
      }

      const [catRes, prodRes, profileRes] = await Promise.allSettled([
        api.get('/categories'),
        api.get('/products'),
        api.get('/bumdes/profile').catch(() => api.get('/bumdes')),
      ]);

      if (!active) return;

      if (catRes.status === 'fulfilled') {
        setCategories(extractArray(catRes.value.data, 'categories'));
      }
      if (prodRes.status === 'fulfilled') {
        setProducts(extractArray(prodRes.value.data, 'products'));
      }
      if (profileRes.status === 'fulfilled') {
        const prof = profileRes.value.data?.data || profileRes.value.data;
        if (prof && typeof prof === 'object' && !Array.isArray(prof)) {
          setBumdesProfile(prof);
        }
      }

      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, []);

  const refreshAllData = async () => {
    const [catRes, prodRes, profileRes] = await Promise.allSettled([
      api.get('/categories'),
      api.get('/products'),
      api.get('/bumdes/profile').catch(() => api.get('/bumdes')),
    ]);

    if (catRes.status === 'fulfilled') {
      setCategories(extractArray(catRes.value.data, 'categories'));
    }
    if (prodRes.status === 'fulfilled') {
      setProducts(extractArray(prodRes.value.data, 'products'));
    }
    if (profileRes.status === 'fulfilled') {
      const prof = profileRes.value.data?.data || profileRes.value.data;
      if (prof && typeof prof === 'object' && !Array.isArray(prof)) {
        setBumdesProfile(prof);
      }
    }
  };

  const fetchProductsByCategory = async (catId = '') => {
    setLoading(true);
    try {
      const cleanCat =
        catId !== null &&
        catId !== undefined &&
        String(catId).trim() !== '' &&
        String(catId).toLowerCase() !== 'all' &&
        !String(catId).startsWith('cat-')
          ? String(catId)
          : '';

      const url = cleanCat
        ? `/products?category_id=${encodeURIComponent(cleanCat)}`
        : '/products';
      const res = await api.get(url);
      setProducts(extractArray(res.data, 'products'));
    } catch (err) {
      console.error('Gagal memuat produk:', err);
    } finally {
      setLoading(false);
    }
  };

  const searchProductsByName = async (query = '') => {
    if (!query.trim()) {
      await fetchProductsByCategory('');
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/products/search?name=${encodeURIComponent(query)}`);
      setProducts(extractArray(res.data, 'products'));
    } catch (err) {
      console.error('Gagal mencari produk:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Gagal logout:', err);
    } finally {
      localStorage.removeItem('gl_access_token');
      setUser(null);
      setViewMode('storefront');
    }
  };

  const isAdminRole = user?.role === 'admin' || user?.role === 'admin_master';

  return (
    <>
      {isAdminRole && viewMode === 'admin' ? (
        <AdminWorkspace
          key={user?.id || user?.role}
          user={user}
          products={products}
          categories={categories}
          bumdesProfile={bumdesProfile}
          onRefreshData={refreshAllData}
          onSwitchToStorefront={() => setViewMode('storefront')}
          onLogout={handleLogout}
        />
      ) : (
        <Pembeli
          user={user}
          products={products}
          categories={categories}
          bumdesProfile={bumdesProfile}
          loading={loading}
          onFetchProducts={fetchProductsByCategory}
          onSearchProducts={searchProductsByName}
          onRefreshData={refreshAllData}
          onUserUpdated={(updatedUser) => setUser(updatedUser)}
          onOpenAuth={() => {
            setLoginNotice('');
            setAuthMode('login');
            setShowAuthModal(true);
          }}
          onSwitchToAdmin={() => setViewMode('admin')}
          onLogout={handleLogout}
        />
      )}

      {showAuthModal && authMode === 'login' && (
        <Login
          initialNotice={loginNotice}
          onLoginSuccess={async (userData) => {
            const fullUser = await loadFullUserProfile(userData);
            setLoginNotice('');
            setShowAuthModal(false);
            if (fullUser.role === 'admin' || fullUser.role === 'admin_master') {
              setViewMode('admin');
            } else {
              setViewMode('storefront');
            }
          }}
          onSwitchToRegister={() => {
            setLoginNotice('');
            setAuthMode('register');
          }}
          onClose={() => {
            setLoginNotice('');
            setShowAuthModal(false);
          }}
        />
      )}

      {showAuthModal && authMode === 'register' && (
        <Register
          onRegisterSuccess={(noticeMsg) => {
            setLoginNotice(noticeMsg);
            setAuthMode('login');
          }}
          onSwitchToLogin={() => setAuthMode('login')}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </>
  );
}