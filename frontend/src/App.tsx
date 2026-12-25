import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { PharmacyDashboard } from './components/PharmacyDashboard';
import { MedicineList } from './components/MedicineList';
import { Search, ShoppingCart, User, MapPin, ChevronDown } from 'lucide-react';

const CustomerHome = () => (
  <div className="min-h-screen bg-background">
    <nav className="sticky top-0 bg-white border-b border-gray-100 z-50">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <span className="text-2xl font-bold text-primary">MediGo</span>
        <div className="flex-1 max-w-xl mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search for medicines..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1 text-sm font-medium text-text cursor-pointer">
            <MapPin size={18} className="text-primary" />
            <span>Pune, Maharashtra</span>
          </div>
          <button className="flex items-center gap-2 font-semibold text-text">
            <User size={20} /> Login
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
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CustomerHome />} />
        <Route path="/pharmacy" element={<PharmacyDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
