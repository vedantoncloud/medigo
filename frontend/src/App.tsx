import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PharmacyDashboard } from './components/pharmacy/Dashboard';
import { MedicineList } from './components/MedicineList';
import { AuthPage } from './components/auth/AuthPage';
import { CartPage } from './components/cart/Cart';
import { Checkout } from './components/checkout/Checkout';
import { CartProvider } from './context/CartContext';
import { Search, ShoppingCart, User, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

const CustomerHome = () => (
  <div className="min-h-screen bg-background">
    <nav className="sticky top-0 bg-white border-b border-gray-100 z-50">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <span className="text-2xl font-bold text-primary tracking-tight">MediGo</span>
        <div className="flex-1 max-w-lg mx-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search medicines..." className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary/50 bg-gray-50" />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button className="relative" onClick={() => window.location.href='/cart'}>
            <ShoppingCart size={22} className="text-text" />
          </button>
          <button className="flex items-center gap-2 text-sm font-semibold text-text hover:text-primary" onClick={() => window.location.href='/login'}>
            <User size={18} /> Login
          </button>
        </div>
      </div>
    </nav>
    <main className="container mx-auto py-12 px-6">
      <h2 className="text-3xl font-bold text-text mb-8">Popular Medicines</h2>
      <MedicineList />
    </main>
  </div>
);

function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<CustomerHome />} />
          <Route path="/login" element={<AuthPage type="login" />} />
          <Route path="/register" element={<AuthPage type="register" />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pharmacy" element={session ? <PharmacyDashboard /> : <Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
