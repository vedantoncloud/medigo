import { PharmacyDashboard } from './components/PharmacyDashboard';

function App() {
  // Simple route simulation
  const path = window.location.pathname;

  if (path === '/pharmacy') {
    return <PharmacyDashboard />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ... existing customer app ... */}
      <h1 className="text-3xl font-bold p-8">Customer App (Redesigned)</h1>
      <a href="/pharmacy" className="text-primary hover:underline p-8">View Pharmacy Dashboard (Demo)</a>
    </div>
  );
}

export default App;
