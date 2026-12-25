import React from 'react';
import { supabase } from '../../lib/supabase';

export const CartPage = () => {
  const [cartItems, setCartItems] = React.useState<any[]>([]);

  React.useEffect(() => {
    // Logic to fetch cart from DB will go here
  }, []);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Your Cart</h2>
      {cartItems.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <div className="space-y-4">
          {/* Cart items list will go here */}
          <button className="bg-primary text-white px-6 py-3 rounded-xl w-full">Proceed to Checkout</button>
        </div>
      )}
    </div>
  );
};
