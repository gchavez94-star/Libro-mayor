'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient';

function fmt(n){ return (Math.round((n||0)*100)/100).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2}); }

export default function Admin() {
  const router = useRouter();
  const supabase = createClient();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/login'); return; }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (prof?.role !== 'admin') { setError('No tenés permisos de administrador.'); setLoading(false); return; }

      const { data: profiles } = await supabase.from('profiles').select('*');
      const { data: incomes } = await supabase.from('incomes').select('*');
      const { data: expenses } = await supabase.from('expenses').select('*');

      const summary = (profiles || []).map(p => {
        const inc = (incomes || []).filter(i => i.user_id === p.id).reduce((s, i) => s + Number(i.amount) * (i.currency === 'USD' ? 6.96 : 1), 0);
        const exp = (expenses || []).filter(e => e.user_id === p.id).reduce((s, e) => s + Number(e.amount) * (e.currency === 'USD' ? 6.96 : 1), 0);
        return { ...p, totalIncome: inc, totalExpense: exp, balance: inc - exp };
      });
      setRows(summary);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div style={{ padding: 40, color: '#9BAAA3' }}>Cargando...</div>;
  if (error) return <div style={{ padding: 40, color: '#B85C4A' }}>{error} <a href="/dashboard" style={{ color: '#C9A24B' }}>Volver</a></div>;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '28px 20px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #C9A24B', paddingBottom: 14, marginBottom: 22 }}>
        <h1 style={{ fontFamily: 'Georgia, serif', margin: 0, fontSize: 24 }}>Panel de administrador</h1>
        <a href="/dashboard" className="btn ghost" style={{ textDecoration: 'none' }}>Volver a mi cuenta</a>
      </div>

      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 8, padding: '8px 0', borderBottom: '1px solid #2A3B33', fontSize: 11, color: '#9BAAA3', textTransform: 'uppercase' }}>
          <div>Usuario</div><div>Rol</div><div>Ingresos (Bs)</div><div>Gastos (Bs)</div><div>Balance (Bs)</div>
        </div>
        {rows.map(r => (
          <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 8, padding: '10px 0', borderBottom: '1px solid #2A3B33', fontSize: 13, alignItems: 'center' }}>
            <div>{r.email}</div>
            <div style={{ color: '#9BAAA3' }}>{r.role}</div>
            <div className="amt" style={{ color: '#7FA66B' }}>{fmt(r.totalIncome)}</div>
            <div className="amt" style={{ color: '#B85C4A' }}>{fmt(r.totalExpense)}</div>
            <div className="amt" style={{ color: r.balance < 0 ? '#B85C4A' : '#C9A24B' }}>{fmt(r.balance)}</div>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: '#9BAAA3', marginTop: 14 }}>
        Nota: la conversión USD→BOB en esta vista usa una tasa de referencia fija; cada usuario controla la suya en su propio panel.
      </p>
    </div>
  );
}
