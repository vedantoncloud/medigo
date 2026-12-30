import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext<any>(null);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [items, setItems] = useState<any[]>([]);

  const addToCart = (medicine: any) => {
    setItems(prev => {
      const existing = prev.find(i => i.id === medicine.id);
      if (existing) return prev.map(i => i.id === medicine.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { ...medicine, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const subtotal = items.every(item => typeof item.price === 'number') ? items.reduce((sum, item) => sum + item.price * item.quantity, 0) : null;

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
