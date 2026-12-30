import { useCart } from '../../context/CartContext';
import { Trash2 } from 'lucide-react';

export const CartPage = () => {
  const { items, removeFromCart, subtotal } = useCart();

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Shopping Cart</h2>
      {items.length === 0 ? (
        <div className="text-center py-12">
            <p className="text-gray-500">Your cart is empty.</p>
            <a href="/" className="text-primary hover:underline">Continue shopping</a>
        </div>
      ) : (
        <div className="space-y-6">
          {items.map((item: any) => (
            <div key={item.id} className="flex justify-between items-center p-4 bg-white border border-gray-100 rounded-xl">
              <div>
                <h4 className="font-bold">{item.name}</h4>
                <p className="text-sm text-gray-500">{item.brand} x {item.quantity}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold">₹{(item.price * item.quantity).toFixed(2)}</span>
                <button onClick={() => removeFromCart(item.id)} className="text-red-500"><Trash2 size={20}/></button>
              </div>
            </div>
          ))}
          <div className="border-t pt-4">
            <div className="flex justify-between text-lg font-bold">
              <span>Subtotal</span>
              <span>{subtotal === null ? 'Price on request' : `₹${subtotal.toFixed(2)}`}</span>
            </div>
            <button className="bg-primary text-white px-6 py-3 rounded-xl w-full mt-4 font-bold">Proceed to Checkout</button>
          </div>
        </div>
      )}
    </div>
  );
};
