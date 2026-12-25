import { MedicineList } from './components/MedicineList';

function App() {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-bold text-primary">MediGo</h1>
      </header>
      <main className="container mx-auto py-8">
        <h2 className="text-3xl font-bold text-text mb-8">Available Medicines</h2>
        <MedicineList />
      </main>
    </div>
  );
}

export default App;
