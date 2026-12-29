import React from 'react';
import { LayoutDashboard, Users, Store, Pill, ShoppingBag, ShieldAlert } from 'lucide-react';

const AdminSidebar = () => (
  <aside className="w-64 bg-slate-950 text-white min-h-screen p-6">
    <div className="text-xl font-bold mb-10 text-accent">MediGo Admin</div>
    <nav className="space-y-2">
      {[
        { icon: LayoutDashboard, label: 'Overview' },
        { icon: Users, label: 'Customers' },
        { icon: Store, label: 'Pharmacies' },
        { icon: Pill, label: 'Catalogue' },
        { icon: ShoppingBag, label: 'Orders' },
        { icon: ShieldAlert, label: 'Audit Logs' }
      ].map(item => (
        <a key={item.label} href="#" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
          <item.icon size={20} /> {item.label}
        </a>
      ))}
    </nav>
  </aside>
);

export const AdminDashboard = () => (
  <div className="flex bg-gray-50 min-h-screen">
    <AdminSidebar />
    <main className="flex-1 p-8">
      <h1 className="text-3xl font-bold mb-8">Admin Overview</h1>
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <p className="text-gray-500">Total Revenue</p>
            <p className="text-2xl font-bold">₹12,45,000</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <p className="text-gray-500">Active Pharmacies</p>
            <p className="text-2xl font-bold">42</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <p className="text-gray-500">Pending Approvals</p>
            <p className="text-2xl font-bold text-accent">8</p>
        </div>
      </div>
    </main>
  </div>
);
