import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PharmacyDashboard } from './components/pharmacy/Dashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { MedicineList } from './components/common/MedicineList';
import { AuthPage } from './components/auth/AuthPage';
import { CartPage } from './components/cart/Cart';
import { Checkout } from './components/checkout/Checkout';
import { CartProvider } from './context/CartContext';
import { Search, ShoppingCart, User, MapPin, Package, ShieldCheck, Clock, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

// Redesigned Customer Homepage Component
const CustomerHome = () => (
  <div className="min-h-screen bg-gray-50">
    <nav className="sticky top-0 bg-white shadow-sm z-50">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <span className="text-2xl font-bold text-primary tracking-tight">MediGo</span>
        <div className="hidden md:flex flex-1 max-w-lg mx-8">
            <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input type="text" placeholder="Search medicines..." className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-gray-50" />
            </div>
        </div>
        <div className="flex items-center gap-6">
          <button className="relative" onClick={() => window.location.href='/cart'}><ShoppingCart size={22} /></button>
          <button className="flex items-center gap-2 text-sm font-semibold text-text" onClick={() => window.location.href='/login'}><User size={18} /> Login</button>
        </div>
      </div>
    </nav>
    <section className="bg-primary/5 py-16 px-6 text-center">
      <h1 className="text-5xl font-extrabold text-slate-900 mb-6">Medicines, Delivered Fast.</h1>
      <button className="bg-primary text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-primary/20">Order Medicines</button>
    </section>
    <main className="container mx-auto py-12 px-6">
      <MedicineList />
    </main>
  </div>
);

function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => setSession(session));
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
          <Route path="/pharmacy" element={<PharmacyDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
