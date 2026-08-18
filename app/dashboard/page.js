'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient';

const CATEGORIES = ["Vivienda","Alimentación","Transporte","Servicios","Salud","Entretenimiento","Educación","Otros"];

function fmt(n){ return (Math.round((n||0)*100)/100).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2}); }

export default function Dashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('ingresos');
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [goals, setGoals] = useState([]);
  const [rate, setRate] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (userId) => {
    const [{ data: inc }, { data: exp }, { data: gl }, { data: set }] = await Promise.all([
      supabase.from('incomes').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('goals').select('*').eq('user_id', userId),
      supabase.from('settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    setIncomes(inc || []);
    setExpenses(exp || []);
    let goalRows = gl || [];
    if (goalRows.length === 0) {
      const defaults = ['Vacaciones', 'Fondo de emergencia', 'Ahorro'].map(name => ({ user_id: userId, name, target: 0, current: 0 }));
      const { data: created } = await supabase.from('goals').insert(defaults).select();
      goalRows = created || [];
    }
    setGoals(goalRows);
    setRate(set?.exchange_rate || 6.96);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.replace('/login'); return; }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setProfile({ ...user, role: prof?.role || 'user' });
      await loadAll(user.id);
      setLoading(false);
    });
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  function toBOB(amount, currency) { return currency === 'BOB' ? amount : amount * (rate || 0); }

  async function editRate() {
    const v = prompt('1 USD = ? BOB', rate || 6.96);
    const n = parseFloat(v);
    if (!n) return;
    setRate(n);
    await supabase.from('settings').upsert({ user_id: profile.id, exchange_rate: n });
  }

  async function addIncome(e) {
    e.preventDefault();
    const f = e.target;
    const amount = parseFloat(f.amount.value);
    if (!f.desc.value || !amount) return;
    const row = { user_id: profile.id, description: f.desc.value, amount, currency: f.currency.value, type: f.type.value };
    const { data } = await supabase.from('incomes').insert(row).select();
    setIncomes([...(data||[]), ...incomes]);
    f.reset();
  }

  async function addExpense(e) {
    e.preventDefault();
    const f = e.target;
    const amount = parseFloat(f.amount.value);
    if (!f.desc.value || !amount) return;
    const row = { user_id: profile.id, description: f.desc.value, amount, currency: f.currency.value, category: f.category.value, type: f.type.value };
    const { data } = await supabase.from('expenses').insert(row).select();
    setExpenses([...(data||[]), ...expenses]);
    f.reset();
  }

  async function removeRow(table, id, setter, list) {
    await supabase.from(table).delete().eq('id', id);
    setter(list.filter(x => x.id !== id));
  }

  async function contributeGoal(g) {
    const v = parseFloat(prompt(`Aportar a "${g.name}" (BOB):`));
    if (!v) return;
    const newCurrent = (g.current || 0) + v;
    await supabase.from('goals').update({ current: newCurrent }).eq('id', g.id);
    setGoals(goals.map(x => x.id === g.id ? { ...x, current: newCurrent } : x));
  }

  async function setTarget(g) {
    const v = parseFloat(prompt(`Meta objetivo para "${g.name}" (BOB):`, g.target || ''));
    if (!v) return;
    await supabase.from('goals').update({ target: v }).eq('id', g.id);
    setGoals(goals.map(x => x.id === g.id ? { ...x, target: v } : x));
  }

  if (loading) return <div style={{ padding: 40, color: '#9BAAA3' }}>Cargando...</div>;

  const totalIncomeBOB = incomes.reduce((s, i) => s + toBOB(i.amount, i.currency), 0);
  const totalExpenseBOB = expenses.reduce((s, e) => s + toBOB(e.amount, e.currency), 0);
  const balance = totalIncomeBOB - totalExpenseBOB;

  const totals = {};
  CATEGORIES.forEach(c => totals[c] = 0);
  expenses.forEach(e => totals[e.category] = (totals[e.category] || 0) + toBOB(e.amount, e.currency));
  const maxCat = Math.max(1, ...Object.values(totals));

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '28px 20px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '2px solid #C9A24B', paddingBottom: 14, marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontFamily: 'Georgia, serif', margin: 0, fontSize: 28 }}>Libro Mayor</h1>
          <div style={{ fontSize: 12, color: '#9BAAA3' }}>{profile.email} {profile.role === 'admin' && '· admin'}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {profile.role === 'admin' && <a href="/admin" className="btn ghost" style={{ textDecoration: 'none', display: 'inline-block' }}>Panel admin</a>}
          <div onClick={editRate} style={{ cursor: 'pointer', fontSize: 12, background: '#1C2B25', border: '1px solid #2A3B33', borderRadius: 20, padding: '6px 14px' }}>
            1 USD = <b style={{ color: '#C9A24B' }}>{fmt(rate)}</b> BOB
          </div>
          <button className="btn ghost" onClick={logout}>Salir</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 24 }}>
        <div className="card"><div style={{ fontSize: 11, color: '#9BAAA3', textTransform: 'uppercase' }}>Ingresos</div><div className="amt" style={{ fontSize: 22 }}>Bs {fmt(totalIncomeBOB)}</div></div>
        <div className="card"><div style={{ fontSize: 11, color: '#9BAAA3', textTransform: 'uppercase' }}>Gastos</div><div className="amt" style={{ fontSize: 22 }}>Bs {fmt(totalExpenseBOB)}</div></div>
        <div className="card"><div style={{ fontSize: 11, color: '#9BAAA3', textTransform: 'uppercase' }}>Balance</div><div className="amt" style={{ fontSize: 22, color: balance < 0 ? '#B85C4A' : '#C9A24B' }}>Bs {fmt(balance)}</div></div>
      </div>

      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '1px solid #2A3B33' }}>
        {['ingresos', 'gastos', 'metas', 'resumen'].map(t => (
          <div key={t} onClick={() => setTab(t)} style={{ padding: '10px 16px', cursor: 'pointer', textTransform: 'capitalize', color: tab === t ? '#C9A24B' : '#9BAAA3', borderBottom: tab === t ? '2px solid #C9A24B' : '2px solid transparent' }}>{t}</div>
        ))}
      </div>

      {tab === 'ingresos' && (
        <div>
          <form onSubmit={addIncome} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <input name="desc" placeholder="Descripción" style={{ flex: 1, minWidth: 110 }} />
            <input name="amount" type="number" step="0.01" placeholder="Monto" style={{ width: 110 }} />
            <select name="currency"><option value="BOB">BOB</option><option value="USD">USD</option></select>
            <select name="type"><option value="fijo">Fijo</option><option value="variable">Variable</option></select>
            <button className="btn" type="submit">Agregar</button>
          </form>
          {incomes.length === 0 ? <div style={{ color: '#9BAAA3', textAlign: 'center', padding: 30 }}>Sin ingresos registrados.</div> :
            incomes.map(i => (
              <div key={i.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                <div>{i.description} <span style={{ fontSize: 11, color: '#9BAAA3' }}>({i.type})</span></div>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <span className="amt" style={{ color: '#7FA66B' }}>+{i.currency === 'USD' ? '$' : 'Bs'} {fmt(i.amount)}</span>
                  <span onClick={() => removeRow('incomes', i.id, setIncomes, incomes)} style={{ cursor: 'pointer', color: '#9BAAA3' }}>✕</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {tab === 'gastos' && (
        <div>
          <form onSubmit={addExpense} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <input name="desc" placeholder="Descripción" style={{ flex: 1, minWidth: 110 }} />
            <input name="amount" type="number" step="0.01" placeholder="Monto" style={{ width: 110 }} />
            <select name="currency"><option value="BOB">BOB</option><option value="USD">USD</option></select>
            <select name="category">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
            <select name="type"><option value="fijo">Fijo</option><option value="variable">Variable</option></select>
            <button className="btn" type="submit">Agregar</button>
          </form>
          {expenses.length === 0 ? <div style={{ color: '#9BAAA3', textAlign: 'center', padding: 30 }}>Sin gastos registrados.</div> :
            expenses.map(e => (
              <div key={e.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                <div>{e.description} <span style={{ fontSize: 11, color: '#9BAAA3' }}>({e.category})</span></div>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <span className="amt" style={{ color: '#B85C4A' }}>-{e.currency === 'USD' ? '$' : 'Bs'} {fmt(e.amount)}</span>
                  <span onClick={() => removeRow('expenses', e.id, setExpenses, expenses)} style={{ cursor: 'pointer', color: '#9BAAA3' }}>✕</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {tab === 'metas' && (
        <div>
          {goals.map(g => {
            const pct = g.target ? Math.min(100, (g.current / g.target) * 100) : 0;
            return (
              <div key={g.id} className="card" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h3 style={{ margin: 0, fontFamily: 'Georgia, serif' }}>{g.name}</h3>
                  <div className="amt" style={{ fontSize: 13, color: '#9BAAA3' }}>Bs {fmt(g.current)} {g.target ? `/ Bs ${fmt(g.target)}` : ''}</div>
                </div>
                <div style={{ background: '#1C2B25', borderRadius: 6, height: 14, overflow: 'hidden', marginBottom: 10 }}>
                  <div style={{ width: pct + '%', background: 'linear-gradient(90deg,#8a7038,#C9A24B)', height: '100%' }} />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn" onClick={() => contributeGoal(g)}>+ Aportar</button>
                  <button className="btn ghost" onClick={() => setTarget(g)}>{g.target ? 'Editar meta' : 'Fijar meta'}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'resumen' && (
        <div className="card">
          <div style={{ fontFamily: 'Georgia, serif', marginBottom: 12 }}>Gastos por categoría</div>
          {Object.entries(totals).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([c, v]) => (
            <div key={c} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#9BAAA3', marginBottom: 4 }}><b style={{ color: '#EDEAE0' }}>{c}</b><span>Bs {fmt(v)}</span></div>
              <div style={{ background: '#1C2B25', borderRadius: 4, height: 8 }}><div style={{ width: (v / maxCat) * 100 + '%', background: '#5B8A87', height: '100%', borderRadius: 4 }} /></div>
            </div>
          ))}
          {Object.values(totals).every(v => v === 0) && <div style={{ color: '#9BAAA3', textAlign: 'center', padding: 20 }}>Todavía no hay gastos.</div>}
        </div>
      )}
    </div>
  );
}
