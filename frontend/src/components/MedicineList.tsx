import { MOCK_MEDICINES } from '../lib/mockData';

export const MedicineList = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      {MOCK_MEDICINES.map((med) => (
        <div key={med.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-text">{med.name}</h3>
          <p className="text-sm text-gray-500 mb-2">{med.brand} • {med.strength}</p>
          <p className="text-sm text-gray-600 mb-4">{med.description}</p>
          <div className="flex justify-between items-center">
            <span className="font-bold text-primary">₹{med.price.toFixed(2)}</span>
            <button className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition">
              Add to Cart
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
