import { LayoutDashboard, Users, Store, Pill, ShoppingBag, ShieldAlert } from 'lucide-react';

const navItems = [
  { icon: LayoutDashboard, label: 'Overview' },
  { icon: Users, label: 'Customers' },
  { icon: Store, label: 'Pharmacies' },
  { icon: Pill, label: 'Catalogue' },
  { icon: ShoppingBag, label: 'Orders' },
  { icon: ShieldAlert, label: 'Audit logs' },
];

export const AdminDashboard = () => (
  <div className="flex min-h-screen bg-gray-50">
    <aside className="hidden min-h-screen w-64 bg-slate-950 p-6 text-white md:block">
      <div className="mb-10 text-xl font-bold">MediGo Admin</div>
      <nav className="space-y-2">
        {navItems.map(item => <div key={item.label} className="flex items-center gap-3 rounded-lg p-3 text-slate-300"><item.icon size={20}/>{item.label}</div>)}
      </nav>
    </aside>
    <main className="flex-1 p-8">
      <h1 className="mb-3 text-3xl font-bold text-slate-900">Platform overview</h1>
      <p className="mb-8 text-sm text-slate-500">Live platform data will appear after verified pharmacy onboarding and production operations are enabled.</p>
      <section className="rounded-2xl border border-slate-200 bg-white p-8">
        <ShieldAlert className="mb-4 text-slate-500" size={28}/>
        <h2 className="text-lg font-semibold text-slate-900">No verified activity to report yet</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">MediGo does not display sample revenue, pharmacy counts or approval metrics as real business data. Connect the approved admin data source to activate this dashboard.</p>
      </section>
    </main>
  </div>
);
