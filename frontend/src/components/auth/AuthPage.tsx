import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

export const AuthPage = ({ type }: { type: 'login' | 'register' }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { role } }
      });
      if (error) alert(error.message);
      else alert('Check your email for verification!');
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert(error.message);
      else window.location.href = '/';
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-sm border w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-text capitalize">{type}</h2>
        {type === 'register' && (
          <select className="w-full mb-4 p-2 border rounded-lg" onChange={(e) => setRole(e.target.value)}>
            <option value="customer">Customer</option>
            <option value="pharmacy">Pharmacy</option>
          </select>
        )}
        <input className="w-full mb-4 p-2 border rounded-lg" type="email" placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full mb-6 p-2 border rounded-lg" type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
        <button className="w-full bg-primary text-white py-2 rounded-lg font-bold">Submit</button>
      </form>
    </div>
  );
};
