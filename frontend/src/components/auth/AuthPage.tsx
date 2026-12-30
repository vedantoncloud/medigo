import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

export const AuthPage = ({ type }: { type: 'login' | 'register' }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const result = type === 'register'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) window.alert(result.error.message);
    else if (type === 'register') window.alert('Check your email for verification.');
    else window.location.href = '/';
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <h2 className="mb-6 text-2xl font-bold capitalize text-text">{type}</h2>
        <label className="mb-2 block text-sm font-medium" htmlFor="auth-email">Email</label>
        <input id="auth-email" className="mb-4 w-full rounded-lg border p-3" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)}/>
        <label className="mb-2 block text-sm font-medium" htmlFor="auth-password">Password</label>
        <input id="auth-password" className="mb-6 w-full rounded-lg border p-3" type="password" autoComplete={type === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={event => setPassword(event.target.value)}/>
        <button className="w-full rounded-lg bg-primary py-3 font-bold text-white">Continue</button>
      </form>
    </div>
  );
};
