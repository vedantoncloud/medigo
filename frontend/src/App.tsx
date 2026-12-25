import React from 'react';
import { Search, ShoppingCart, User, MapPin, ChevronDown } from 'lucide-react';
import { MedicineList } from './components/MedicineList';

const Navbar = () => (
  <nav className="sticky top-0 bg-white border-b border-gray-100 z-50">
    <div className="container mx-auto px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold text-primary">MediGo</span>
      </div>
      <div className="flex-1 max-w-xl mx-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search for medicines, health products..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </div>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1 text-sm font-medium text-text cursor-pointer">
          <MapPin size={18} className="text-primary" />
          <span>Pune, Maharashtra</span>
          <ChevronDown size={16} />
        </div>
        <button className="relative">
          <ShoppingCart size={24} className="text-text" />
          <span className="absolute -top-1 -right-1 bg-accent text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">0</span>
        </button>
        <button className="flex items-center gap-2 font-semibold text-text">
          <User size={20} />
          Login
        </button>
      </div>
    </div>
  </nav>
);

const Hero = () => (
  <section className="bg-white py-16 px-6">
    <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center">
      <div>
        <h1 className="text-5xl font-bold text-text leading-tight mb-6">
          Medicines when you need them. <span className="text-primary">Convenience when you need it most.</span>
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          Connect with nearby pharmacies and access convenient, reliable medicine delivery through MediGo.
        </p>
        <div className="flex gap-4">
          <button className="bg-primary text-white px-8 py-3 rounded-xl font-semibold text-lg hover:bg-primary-dark transition">
            Start Ordering
          </button>
          <button className="bg-secondary text-text px-8 py-3 rounded-xl font-semibold text-lg hover:bg-secondary-light transition">
            Become a Partner
          </button>
        </div>
      </div>
      <div className="h-80 bg-gray-100 rounded-2xl flex items-center justify-center">
        <span className="text-gray-400">Hero Image Placeholder</span>
      </div>
    </div>
  </section>
);

function App() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <main className="container mx-auto py-12">
        <section className="px-6">
          <h2 className="text-3xl font-bold text-text mb-8">Popular Medicines</h2>
          <MedicineList />
        </section>
      </main>
      <footer className="bg-white border-t border-gray-100 py-12 text-center text-gray-500">
        <p>© 2026 MediGo. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
