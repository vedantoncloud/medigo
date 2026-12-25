import React, { useState } from 'react';
import { LayoutDashboard, ShoppingBag, Pill, Building2, ChevronRight, CheckCircle, XCircle } from 'lucide-react';

// Mock data for demonstration
const MOCK_ORDERS = [
  { id: 'ORD-9921', customer: 'John Doe', status: 'Pending', items: 3, prescription: true },
  { id: 'ORD-9922', customer: 'Jane Smith', status: 'Preparing', items: 1, prescription: false },
];

const PharmacySidebar = () => (
  <aside className="w-64 bg-slate-900 text-white min-h-screen p-6 hidden md:block">
    <div className="text-2xl font-bold mb-10 flex items-center gap-2">
      <div className="w-8 h-8 bg-primary rounded-lg"></div> MediGo
    </div>
    <nav className="space-y-2">
      {[{icon: LayoutDashboard, label: 'Dashboard'}, {icon: ShoppingBag, label: 'Orders'}, {icon: Pill, label: 'Inventory'}, {icon: Building2, label: 'Profile'}].map((item) => (
        <a key={item.label} href="#" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
          <item.icon size={20} /> {item.label}
        </a>
      ))}
    </nav>
  </aside>
);

export const PharmacyDashboard = () => {
  const [orders, setOrders] = useState(MOCK_ORDERS);

  const acceptOrder = (id: string) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: 'Preparing' } : o));
  };

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <PharmacySidebar />
      <main className="flex-1 p-8">
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">City Pharmacy</span>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">CP</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { label: 'Incoming', val: orders.length.toString() },
            { label: 'Preparing', val: '3' },
            { label: 'Ready', val: '2' },
            { label: 'Revenue', val: '₹12,450' },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <p className="text-xs text-slate-500 uppercase tracking-wider">{stat.label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stat.val}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-bold text-slate-900">Incoming Orders</h3>
          </div>
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-4">Order ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Items</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b last:border-b-0 hover:bg-gray-50">
                  <td className="p-4 font-mono font-medium text-slate-700">{order.id}</td>
                  <td className="p-4 text-slate-700">{order.customer}</td>
                  <td className="p-4 text-slate-700">{order.items} items</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${order.status === 'Pending' ? 'bg-yellow-50 text-yellow-700' : 'bg-blue-50 text-blue-700'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button onClick={() => acceptOrder(order.id)} className="text-green-600 hover:text-green-800 p-2"><CheckCircle size={20}/></button>
                    <button className="text-red-600 hover:text-red-800 p-2"><XCircle size={20}/></button>
                    <button className="text-slate-400 hover:text-slate-600 p-2"><ChevronRight size={20}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};
