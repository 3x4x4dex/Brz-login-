
import React, { useState, useMemo } from 'react';
import { 
  Wallet, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Activity,
  Coins,
  Trophy,
  Send,
  Loader2,
  ShieldCheck,
  Calendar,
  Database,
  ArrowUpRight,
  History as HistoryIcon,
  Crown,
  Medal,
  Award
} from 'lucide-react';
import { ClientData, WithdrawRequest, AuthUser, SiteUser } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { PieChart, Pie, Cell } from 'recharts';
import { supabase } from '../supabaseClient';

interface PlayerDashboardProps {
  user: AuthUser;
  stats: ClientData | null;
  history: WithdrawRequest[];
  siteUser: SiteUser | null;
  onRefresh: () => void;
}

export const PlayerDashboard: React.FC<PlayerDashboardProps> = ({ user, stats, history, siteUser, onRefresh }) => {
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const normalizeDate = (dateStr: string | undefined) => {
    if (!dateStr) return null;
    return dateStr.substring(0, 10);
  };

  const pendingWithdraws = history.filter(h => h.status === 'pending');
  const approvedHistory = useMemo(() => history.filter(h => h.status === 'approved'), [history]);
  const totalWithdrawn = useMemo(() => approvedHistory.reduce((acc, curr) => acc + Number(curr.amount), 0), [approvedHistory]);

  const statsData = [
    { name: 'Aprovados', value: approvedHistory.length },
    { name: 'Pendentes', value: pendingWithdraws.length },
    { name: 'Negados', value: history.filter(h => h.status === 'denied').length },
  ];

  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

  const performanceData = useMemo(() => {
    const datesWithData = approvedHistory
      .map(h => normalizeDate(h.created_at))
      .filter(Boolean) as string[];

    const sortedUniqueDates = Array.from(new Set(datesWithData)).sort();
    const lastDateWithData = sortedUniqueDates.length > 0 
      ? new Date(sortedUniqueDates[sortedUniqueDates.length - 1] + 'T12:00:00')
      : new Date();

    return Array.from({ length: 15 }, (_, i) => {
      const d = new Date(lastDateWithData);
      d.setDate(d.getDate() - (14 - i));
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      const dayTotal = approvedHistory
        .filter(h => normalizeDate(h.created_at) === dateString)
        .reduce((sum, h) => sum + Number(h.amount), 0);
      
      return {
        date: `${day}/${month}`,
        fullDate: dateString,
        amount: dayTotal
      };
    });
  }, [approvedHistory]);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!siteUser) return;
    
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) return setMsg({ type: 'error', text: 'Valor inválido.' });
    if (amount > (siteUser.coins || 0)) return setMsg({ type: 'error', text: 'Saldo de Coins insuficiente.' });
    if (!pixKey) return setMsg({ type: 'error', text: 'Informe a chave PIX.' });

    setLoading(true);
    try {
      const { error: reqError } = await supabase.from('withdraw_requests').insert([{
        mta_login: user.mta_login,
        user: user.mta_login,
        amount,
        pix_key: pixKey,
        currency_type: 'coin',
        status: 'pending'
      }]);

      if (reqError) throw reqError;

      const { error: updateError } = await supabase
        .from('site_users')
        .update({ coins: (siteUser.coins || 0) - amount })
        .eq('id', siteUser.id);

      if (updateError) throw updateError;

      setMsg({ type: 'success', text: 'Pedido de saque enviado! Aguarde aprovação.' });
      setWithdrawAmount('');
      setPixKey('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      
      {/* SECTION: PREMIAÇÕES DECORATIVAS (TOKENS) */}
      <div className="relative">
        <div className="flex items-center justify-between mb-8 px-4">
          <div>
            <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase">Podium de <span className="text-amber-500">Premiações</span></h2>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.4em] mt-1">Valores reais pagos via PIX aos Top Players</p>
          </div>
          <div className="h-px flex-1 mx-8 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* TOP 1 TOKEN */}
          <div className="group relative bg-gradient-to-b from-yellow-500/20 to-transparent border border-yellow-500/30 rounded-[3rem] p-8 flex flex-col items-center text-center overflow-hidden hover:scale-[1.02] transition-all duration-500">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform"><Crown size={120} className="text-yellow-500" /></div>
            <div className="h-20 w-20 rounded-full bg-yellow-500/20 border-2 border-yellow-500 flex items-center justify-center mb-6 shadow-xl shadow-yellow-500/10">
              <Crown className="text-yellow-500" size={40} />
            </div>
            <p className="text-[10px] font-black text-yellow-500 uppercase tracking-[0.3em] mb-2">Top 1 Magnata</p>
            <h4 className="text-5xl font-black text-white italic tracking-tighter flex items-baseline gap-1">
              <span className="text-xl not-italic">R$</span> 25,00
            </h4>
            <div className="mt-6 px-4 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-[9px] font-bold text-yellow-500 uppercase tracking-widest">Premiação Ouro</div>
          </div>

          {/* TOP 2 TOKEN */}
          <div className="group relative bg-gradient-to-b from-slate-300/10 to-transparent border border-white/10 rounded-[3rem] p-8 flex flex-col items-center text-center overflow-hidden hover:scale-[1.02] transition-all duration-500">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform"><Medal size={120} className="text-slate-300" /></div>
            <div className="h-20 w-20 rounded-full bg-slate-500/20 border-2 border-slate-400 flex items-center justify-center mb-6 shadow-xl shadow-slate-500/10">
              <Medal className="text-slate-300" size={40} />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">Top 2 Barão</p>
            <h4 className="text-5xl font-black text-white italic tracking-tighter flex items-baseline gap-1">
              <span className="text-xl not-italic">R$</span> 15,00
            </h4>
            <div className="mt-6 px-4 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Premiação Prata</div>
          </div>

          {/* TOP 3 TOKEN */}
          <div className="group relative bg-gradient-to-b from-orange-500/10 to-transparent border border-orange-500/20 rounded-[3rem] p-8 flex flex-col items-center text-center overflow-hidden hover:scale-[1.02] transition-all duration-500">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform"><Award size={120} className="text-orange-500" /></div>
            <div className="h-20 w-20 rounded-full bg-orange-500/20 border-2 border-orange-600 flex items-center justify-center mb-6 shadow-xl shadow-orange-500/10">
              <Award className="text-orange-500" size={40} />
            </div>
            <p className="text-[10px] font-black text-orange-500 uppercase tracking-[0.3em] mb-2">Top 3 Elite</p>
            <h4 className="text-5xl font-black text-white italic tracking-tighter flex items-baseline gap-1">
              <span className="text-xl not-italic">R$</span> 10,00
            </h4>
            <div className="mt-6 px-4 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-[9px] font-bold text-orange-500 uppercase tracking-widest">Premiação Bronze</div>
          </div>
        </div>
      </div>

      {/* DASHBOARD CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-emerald-500/10 to-slate-900/40 border border-white/10 rounded-[2.5rem] p-10 relative overflow-hidden group">
          <div className="absolute -right-20 -bottom-20 opacity-5 group-hover:scale-110 transition-transform duration-1000"><Wallet size={400} /></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                <Coins className="text-emerald-500" size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase italic tracking-tighter leading-none">Seu Saldo</h3>
                <p className="text-emerald-500 font-black uppercase text-[10px] tracking-[0.2em]">Disponível para Resgate</p>
              </div>
            </div>
            <h2 className="text-7xl font-black text-white italic tracking-tighter flex items-baseline gap-3 mb-12">
              <span className="text-3xl text-emerald-500 not-italic">R$</span> {siteUser?.coins?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h2>
            <div className="flex items-center gap-6">
               <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                 <ShieldCheck className="text-emerald-500" size={14} />
                 <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Saque PIX Auditado</span>
               </div>
               <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                 <Activity className="text-blue-500" size={14} />
                 <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status: Ativo</span>
               </div>
            </div>
          </div>
        </div>

        <div className="bg-[#111114] border border-white/10 rounded-[2.5rem] p-10 shadow-2xl">
           <div className="mb-8">
             <h3 className="text-xl font-black uppercase tracking-tighter text-white italic mb-1">Resgatar <span className="text-amber-500">Coins</span></h3>
             <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Pagamento instantâneo via PIX</p>
           </div>
           <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="relative group">
                <Coins className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-amber-500 transition-colors" size={18} />
                <input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full h-14 bg-white/[0.03] border border-white/10 rounded-2xl pl-12 pr-4 text-white font-black text-sm outline-none focus:border-amber-500/50 transition-all placeholder:text-slate-800" placeholder="Valor do Saque" />
              </div>
              <div className="relative group">
                <ArrowUpRight className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-amber-500 transition-colors" size={18} />
                <input type="text" value={pixKey} onChange={(e) => setPixKey(e.target.value)} className="w-full h-14 bg-white/[0.03] border border-white/10 rounded-2xl pl-12 pr-4 text-white font-black text-sm outline-none focus:border-amber-500/50 transition-all placeholder:text-slate-800" placeholder="Chave PIX para Receber" />
              </div>
              {msg && (
                <div className={`p-4 rounded-2xl text-[10px] font-black leading-relaxed border animate-in slide-in-from-top-2 ${
                  msg.type === 'success' ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' : 'text-red-400 bg-red-400/10 border-red-400/20'
                }`}>
                  {msg.text}
                </div>
              )}
              <button disabled={loading} className="w-full h-14 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-black uppercase text-[11px] tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-xl shadow-amber-900/20 active:scale-95 disabled:opacity-50">
                {loading ? <Loader2 className="animate-spin" size={20} /> : <><Send size={16} /> Solicitar Pagamento</>}
              </button>
           </form>
        </div>
      </div>

      {/* CHART & PERFORMANCE */}
      <div className="bg-[#0e0e11] border border-white/10 rounded-[3rem] p-10 shadow-2xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
          <div>
            <h3 className="text-2xl font-black uppercase tracking-tighter text-white italic mb-2">Fluxo de <span className="text-emerald-500">Recebíveis</span></h3>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.3em]">Histórico de depósitos realizados em sua conta</p>
          </div>
          <div className="text-right p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl">
            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Total Recebido (Acumulado)</p>
            <p className="text-4xl font-black text-emerald-500 italic tracking-tighter leading-none">{formatCurrency(totalWithdrawn)}</p>
          </div>
        </div>
        
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={performanceData}>
              <defs>
                <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff05" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 10, fontWeight: 800 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 10, fontWeight: 800 }} tickFormatter={(val) => `R$${val}`} dx={-10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#16161a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                itemStyle={{ color: '#10b981', fontWeight: 900 }}
                formatter={(v: any) => [formatCurrency(v), "Volume Aprovado"]}
              />
              <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorAmt)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 group hover:border-emerald-500/20 transition-all">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-4">Saldo em Rus</p>
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-white italic tracking-tighter">{formatCurrency(stats?.rus || 0)}</h3>
            <Database className="text-emerald-500/20 group-hover:text-emerald-500 transition-colors" size={20} />
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 group hover:border-amber-500/20 transition-all">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-4">Pedidos Pendentes</p>
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-amber-500 italic tracking-tighter">{pendingWithdraws.length}</h3>
            <Clock className="text-amber-500/20 group-hover:text-amber-500 transition-colors" size={20} />
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 group hover:border-emerald-500/20 transition-all">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-4">Saques Concluídos</p>
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-emerald-500 italic tracking-tighter">{approvedHistory.length}</h3>
            <CheckCircle2 className="text-emerald-500/20 group-hover:text-emerald-500 transition-colors" size={20} />
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-4 flex items-center justify-center">
             <ResponsiveContainer width="100%" height={80}>
               <PieChart>
                 <Pie data={statsData} innerRadius={25} outerRadius={35} paddingAngle={5} dataKey="value">
                   {statsData.map((e, i) => <Cell key={`c-${i}`} fill={COLORS[i % COLORS.length]} />)}
                 </Pie>
               </PieChart>
             </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
