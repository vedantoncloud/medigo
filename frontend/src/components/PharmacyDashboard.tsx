import React, { useState } from 'react';
import { LayoutDashboard, ShoppingBag, Pill, Building2, User } from 'lucide-react';

const PharmacySidebar = () => (
  <aside className="w-64 bg-primary text-white min-h-screen p-6">
    <h2 className="text-2xl font-bold mb-10">MediGo Pharmacy</h2>
    <nav className="space-y-4">
      <a href="#" className="flex items-center gap-3 p-3 rounded-lg bg-primary-dark">
        <LayoutDashboard size={20} /> Dashboard
      </a>
      <a href="#" className="flex items-center gap-3 p-3 rounded-lg hover:bg-primary-dark transition">
        <ShoppingBag size={20} /> Orders
      </a>
      <a href="#" className="flex items-center gap-3 p-3 rounded-lg hover:bg-primary-dark transition">
        <Pill size={20} /> Inventory
      </a>
      <a href="#" className="flex items-center gap-3 p-3 rounded-lg hover:bg-primary-dark transition">
        <Building2 size={20} /> Profile
      </a>
    </nav>
  </aside>
);

export const PharmacyDashboard = () => {
  return (
    <div className="flex bg-background min-h-screen">
      <PharmacySidebar />
      <main className="flex-1 p-8">
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-text">Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">Pharmacy: City Pharmacy</span>
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-primary">CP</div>
          </div>
        </header>

        <div className="grid grid-cols-4 gap-6 mb-8">
          {[
            { label: 'Total Orders', val: '124' },
            { label: 'Pending', val: '5' },
            { label: 'Preparing', val: '3' },
            { label: 'Completed', val: '116' },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className="text-3xl font-bold text-text mt-1">{stat.val}</p>
            </div>
          ))}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold mb-4">Recent Orders</h3>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                <th className="pb-3">Order ID</th>
                <th className="pb-3">Customer</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="py-4 font-mono">ORD-9921</td>
                <td className="py-4">John Doe</td>
                <td className="py-4"><span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-semibold">Pending</span></td>
                <td className="py-4 text-primary font-semibold cursor-pointer hover:underline">Manage</td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};
