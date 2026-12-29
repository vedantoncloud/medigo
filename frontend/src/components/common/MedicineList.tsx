import { MOCK_MEDICINES } from '../../lib/mockData';
import { useCart } from '../../context/CartContext';

export const MedicineList = () => {
  const { addToCart } = useCart();

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
      {MOCK_MEDICINES.map((med) => (
        <div key={med.id} className="group bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
          <div className="aspect-square bg-gray-50 rounded-xl mb-4 flex items-center justify-center">
            <span className="text-gray-300 text-xs">Image</span>
          </div>
          <h3 className="text-sm font-semibold text-text mb-1 group-hover:text-primary transition">{med.name}</h3>
          <p className="text-[11px] text-gray-500 mb-2 uppercase">{med.brand} • {med.strength}</p>
          <div className="flex justify-between items-center mt-4">
            <span className="font-bold text-text">₹{med.price.toFixed(2)}</span>
            <button
              onClick={() => addToCart(med)}
              className="bg-primary/10 text-primary px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-primary hover:text-white transition">
              ADD
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
