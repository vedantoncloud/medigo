import React from 'react';
import { Search, ShoppingCart, User, MapPin, ChevronDown, Package, ShieldCheck, Clock, Truck } from 'lucide-react';
import { MedicineList } from './components/MedicineList';

const Navbar = () => (
  <nav className="sticky top-0 bg-white shadow-sm z-50">
    <div className="container mx-auto px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-8">
        <span className="text-2xl font-bold text-primary tracking-tight">MediGo</span>
        <div className="hidden md:flex items-center gap-1 text-sm text-gray-600 cursor-pointer hover:text-primary">
          <MapPin size={16} /> <span>Pune, MH</span> <ChevronDown size={14} />
        </div>
      </div>
      <div className="flex-1 max-w-lg mx-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search medicines, health products..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary/50 bg-gray-50"
          />
        </div>
      </div>
      <div className="flex items-center gap-5">
        <button className="text-sm font-medium text-text hover:text-primary">Orders</button>
        <button className="relative">
          <ShoppingCart size={22} className="text-text" />
          <span className="absolute -top-2 -right-2 bg-accent text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full text-white">0</span>
        </button>
        <button className="flex items-center gap-2 text-sm font-semibold text-text hover:text-primary">
          <User size={18} /> Login
        </button>
      </div>
    </div>
  </nav>
);

const Hero = () => (
  <section className="bg-gradient-to-b from-primary/5 to-white py-16 px-6">
    <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center">
      <div>
        <div className="inline-flex items-center gap-2 bg-white px-3 py-1 rounded-full text-xs font-semibold text-primary border border-primary/10 mb-4">
          <ShieldCheck size={14} /> Certified Pharmacy Partners
        </div>
        <h1 className="text-5xl font-extrabold text-text leading-tight mb-6">
          Reliable Medicine Delivery, <span className="text-primary">Whenever You Need It.</span>
        </h1>
        <p className="text-lg text-gray-600 mb-8 max-w-lg">
          Connecting you with trusted local pharmacies for fast, safe, and convenient medicine delivery.
        </p>
        <div className="flex gap-4">
          <button className="bg-primary text-white px-8 py-3 rounded-lg font-semibold shadow-lg shadow-primary/20 hover:bg-primary-dark transition">
            Order Medicines
          </button>
          <button className="bg-white text-text px-8 py-3 rounded-lg font-semibold border border-gray-200 hover:border-primary transition">
            Upload Prescription
          </button>
        </div>
      </div>
      <div className="bg-white p-4 rounded-3xl shadow-xl border border-gray-100 rotate-2">
        <div className="h-64 bg-gray-50 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-200 text-gray-400 font-medium">
          Hero Imagery Placeholder
        </div>
      </div>
    </div>
  </section>
);

const FeatureCard = ({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) => (
  <div className="flex items-start gap-4 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
    <div className="p-3 bg-secondary/20 text-primary rounded-lg">
      <Icon size={24} />
    </div>
    <div>
      <h3 className="font-bold text-text mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{desc}</p>
    </div>
  </div>
);

const App = () => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <Hero />
    <main className="container mx-auto py-12 px-6">
      <section className="grid md:grid-cols-3 gap-6 mb-16">
        <FeatureCard icon={Package} title="Wide Selection" desc="Access thousands of medicines and health products." />
        <FeatureCard icon={Clock} title="24/7 Support" desc="Verified pharmacies available around the clock." />
        <FeatureCard icon={Truck} title="Fast Delivery" desc="Coordinated with local logistics for speed." />
      </section>

      <section className="mb-16">
        <h2 className="text-3xl font-bold text-text mb-8 text-center">Popular Medicines</h2>
        <MedicineList />
      </section>
    </main>
    <footer className="bg-white py-12 border-t border-gray-100">
      <div className="container mx-auto px-6 text-center text-sm text-gray-500">
        © 2026 MediGo. Trusted Healthcare Partner.
      </div>
    </footer>
  </div>
);

export default App;
