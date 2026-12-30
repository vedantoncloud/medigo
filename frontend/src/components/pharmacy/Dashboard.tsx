import { LayoutDashboard, ShoppingBag, Pill, Building2, ShieldCheck } from 'lucide-react';

const navItems = [
  { icon: LayoutDashboard, label: 'Overview' },
  { icon: ShoppingBag, label: 'Orders' },
  { icon: Pill, label: 'Inventory' },
  { icon: Building2, label: 'Pharmacy profile' },
];

export const PharmacyDashboard = () => (
  <div className="flex min-h-screen bg-gray-50">
    <aside className="hidden min-h-screen w-64 bg-slate-900 p-6 text-white md:block">
      <div className="mb-10 text-2xl font-bold">MediGo</div>
      <nav className="space-y-2">
        {navItems.map(item => <div key={item.label} className="flex items-center gap-3 rounded-lg p-3 text-slate-300"><item.icon size={20}/>{item.label}</div>)}
      </nav>
    </aside>
    <main className="flex-1 p-8">
      <h1 className="mb-3 text-3xl font-bold text-slate-900">Pharmacy workspace</h1>
      <p className="mb-8 text-sm text-slate-500">Orders and inventory are shown only after pharmacy verification.</p>
      <section className="rounded-2xl border border-slate-200 bg-white p-8">
        <ShieldCheck className="mb-4 text-slate-500" size={28}/>
        <h2 className="text-lg font-semibold text-slate-900">Awaiting verified pharmacy setup</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">No sample orders, customer names or sales figures are shown. Once a licensed pharmacy account is verified and inventory is connected, real orders will appear here.</p>
      </section>
    </main>
  </div>
);
