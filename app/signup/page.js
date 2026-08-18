'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '../../lib/supabaseClient';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function handleSignup(e) {
    e.preventDefault();
    setError(''); setMsg('');
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) { setError(error.message); return; }
    setMsg('Cuenta creada. Revisá tu correo para confirmar (o iniciá sesión si la confirmación está desactivada).');
  }

  return (
    <div style={{ maxWidth: 360, margin: '80px auto', padding: '0 20px' }}>
      <h1 style={{ fontFamily: 'Georgia, serif', borderBottom: '2px solid #C9A24B', paddingBottom: 12 }}>
        Crear cuenta
      </h1>
      <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        <input type="email" placeholder="Correo" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Contraseña (mín. 6 caracteres)" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
        {error && <div style={{ color: '#B85C4A', fontSize: 13 }}>{error}</div>}
        {msg && <div style={{ color: '#7FA66B', fontSize: 13 }}>{msg}</div>}
        <button className="btn" type="submit">Registrarme</button>
      </form>
      <p style={{ marginTop: 16, fontSize: 13, color: '#9BAAA3' }}>
        ¿Ya tenés cuenta? <Link href="/login" style={{ color: '#C9A24B' }}>Iniciá sesión</Link>
      </p>
    </div>
  );
}
