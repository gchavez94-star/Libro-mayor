'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '../../lib/supabaseClient';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError('Usuario o contraseña incorrectos.'); return; }
    router.push('/dashboard');
  }

  return (
    <div style={{ maxWidth: 360, margin: '80px auto', padding: '0 20px' }}>
      <h1 style={{ fontFamily: 'Georgia, serif', borderBottom: '2px solid #C9A24B', paddingBottom: 12 }}>
        Libro Mayor
      </h1>
      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        <input type="email" placeholder="Correo" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <div style={{ color: '#B85C4A', fontSize: 13 }}>{error}</div>}
        <button className="btn" type="submit">Entrar</button>
      </form>
      <p style={{ marginTop: 16, fontSize: 13, color: '#9BAAA3' }}>
        ¿No tenés cuenta? <Link href="/signup" style={{ color: '#C9A24B' }}>Registrate</Link>
      </p>
    </div>
  );
}
