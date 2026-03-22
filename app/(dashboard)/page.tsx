'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Users, CheckCircle2, DollarSign, ArrowUp, UserMinus, ArrowDown } from 'lucide-react';
import { Header } from '@/components/Header';
import { ReminderModal } from '@/components/ReminderModal';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useGlobalContext } from '@/contexts/GlobalContext';

const COLORS = ['#e50914', '#113ccf', '#00a8e1', '#22c55e', '#f59e0b', '#8b5cf6'];

export default function DashboardPage() {
  const { clients, products, transactions, user, theme } = useGlobalContext();
  const [selectedProduct, setSelectedProduct] = useState('Todos os produtos');
  const [mounted, setMounted] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);

    if (user && user.expiresAt) {
      const now = Date.now();
      const diff = user.expiresAt - now;
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      
      if (days >= 1 && days <= 3) {
        const today = new Date().toDateString();
        const dismissed = localStorage.getItem(`reminder_dismissed_${user.username}_${user.expiresAt}`);
        const lastShown = localStorage.getItem(`reminder_last_shown_${user.username}_${today}`);
        
        if (!dismissed && !lastShown) {
          setDaysRemaining(days);
          setShowReminder(true);
        }
      }
    }
  }, [user]);

  const handleDismiss = () => {
    if (user) localStorage.setItem(`reminder_dismissed_${user.username}_${user.expiresAt}`, 'true');
    setShowReminder(false);
  };

  const handleClose = () => {
    if (user) localStorage.setItem(`reminder_last_shown_${user.username}_${new Date().toDateString()}`, 'true');
    setShowReminder(false);
  };

  const data = useMemo(() => {
    return products.map(product => {
      const count = clients.filter(c => c.productId === product.id && !c.isArchived).length;
      return { name: product.name, value: count };
    }).filter(item => item.value > 0);
  }, [clients, products]);

  const filteredData = selectedProduct === 'Todos os produtos' 
    ? data 
    : data.filter(item => item.name === selectedProduct);

  const totalClients = clients.length;
  
  const activeClients = clients.filter(c => {
    if (c.isArchived || !c.expiresAt) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(c.expiresAt);
    expDate.setHours(0, 0, 0, 0);
    return expDate >= today;
  }).length;
  
  const expiredClients = clients.filter(c => {
    if (c.isArchived || !c.expiresAt) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(c.expiresAt);
    expDate.setHours(0, 0, 0, 0);
    return expDate < today;
  }).length;
  
  const archivedClients = clients.filter(c => c.isArchived).length;
  
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const currentMonthTransactions = transactions.filter(t => {
    const tDate = new Date(t.date);
    return tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
  });

  const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;

  const lastMonthTransactions = transactions.filter(t => {
    const tDate = new Date(t.date);
    return tDate.getMonth() === lastMonth && tDate.getFullYear() === lastMonthYear;
  });

  const totalReceitasMensal = currentMonthTransactions
    .filter(t => t.type === 'entrada')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalDespesasMensal = currentMonthTransactions
    .filter(t => t.type === 'saida')
    .reduce((acc, t) => acc + t.amount, 0);

  const lucroLiquidoMensal = totalReceitasMensal - totalDespesasMensal;

  const lastMonthReceitas = lastMonthTransactions
    .filter(t => t.type === 'entrada')
    .reduce((acc, t) => acc + t.amount, 0);

  const lastMonthDespesas = lastMonthTransactions
    .filter(t => t.type === 'saida')
    .reduce((acc, t) => acc + t.amount, 0);

  const lastMonthLucro = lastMonthReceitas - lastMonthDespesas;

  const monthlyGrowth = lastMonthLucro !== 0 
    ? ((lucroLiquidoMensal - lastMonthLucro) / Math.abs(lastMonthLucro)) * 100 
    : lucroLiquidoMensal > 0 ? 100 : 0;

  return (
    <>
      <Header title="Dashboard Geral" />

      {/* Content Area (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        {/* Stats Summary Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link href="/clientes" className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm flex items-start justify-between hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors cursor-pointer group">
            <div>
              <p className="text-sm font-bold text-neutral-700 dark:text-slate-500 mb-1 group-hover:text-neutral-900 dark:group-hover:text-slate-400 transition-colors">
                Total de Clientes
              </p>
              <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">{totalClients}</h3>
              <span className="text-xs font-medium text-green-600 dark:text-green-400 mt-2 inline-flex items-center gap-1">
                <ArrowUp className="w-3 h-3" /> 12% este mês
              </span>
            </div>
            <div className="p-3 bg-green-500/10 text-green-600 dark:text-green-500 rounded-lg group-hover:bg-green-500/20 transition-colors">
              <Users className="w-6 h-6" />
            </div>
          </Link>

          <Link href="/clientes?status=vencido" className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm flex items-start justify-between hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors cursor-pointer group">
            <div>
              <p className="text-sm font-bold text-neutral-700 dark:text-slate-500 mb-1 group-hover:text-neutral-900 dark:group-hover:text-slate-400 transition-colors">
                Clientes Vencidos
              </p>
              <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">{expiredClients}</h3>
              <span className="text-xs font-medium text-red-600 dark:text-red-400 mt-2 inline-flex items-center gap-1">
                <ArrowDown className="w-3 h-3" /> 2.1% este mês
              </span>
            </div>
            <div className="p-3 bg-red-500/10 text-red-600 dark:text-red-500 rounded-lg group-hover:bg-red-500/20 transition-colors">
              <UserMinus className="w-6 h-6" />
            </div>
          </Link>

          <Link href="/clientes?status=ativo" className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm flex items-start justify-between hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors cursor-pointer group">
            <div>
              <p className="text-sm font-bold text-neutral-700 dark:text-slate-500 mb-1 group-hover:text-neutral-900 dark:group-hover:text-slate-400 transition-colors">
                Assinaturas Ativas
              </p>
              <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">{activeClients}</h3>
              <span className="text-xs font-medium text-green-600 dark:text-green-400 mt-2 inline-flex items-center gap-1">
                <ArrowUp className="w-3 h-3" /> 5.4% este mês
              </span>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 rounded-lg group-hover:bg-emerald-500/20 transition-colors">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </Link>

          <Link href="/financeiro" className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm flex items-start justify-between hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors cursor-pointer group">
            <div>
              <p className="text-sm font-bold text-neutral-700 dark:text-slate-500 mb-1 group-hover:text-neutral-900 dark:group-hover:text-slate-400 transition-colors">
                Lucro Líquido Mensal
              </p>
              <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lucroLiquidoMensal)}
              </h3>
              <span className={`text-xs font-medium mt-2 inline-flex items-center gap-1 ${monthlyGrowth >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {monthlyGrowth >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />} {Math.abs(monthlyGrowth).toFixed(1)}% este mês
              </span>
            </div>
            <div className="p-3 bg-green-600/10 text-green-600 rounded-lg group-hover:bg-green-600/20 transition-colors">
              <DollarSign className="w-6 h-6" />
            </div>
          </Link>
        </section>

        {/* Analytics Section */}
        <section className="grid grid-cols-1 gap-6">
          {/* Main Growth Chart */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h4 className="font-bold text-neutral-900 dark:text-white">Clientes por Produto</h4>
              <select 
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="text-xs bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-slate-300 rounded-lg focus:ring-green-500 focus:border-green-500 p-2"
              >
                <option value="Todos os produtos">Todos os produtos</option>
                {data.map(item => (
                  <option key={item.name} value={item.name}>{item.name}</option>
                ))}
              </select>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={filteredData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {filteredData.map((entry, index) => {
                      // Find original index to keep consistent colors
                      const originalIndex = data.findIndex(d => d.name === entry.name);
                      return <Cell key={`cell-${index}`} fill={COLORS[originalIndex % COLORS.length]} />;
                    })}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#171717' : '#fff',
                      border: theme === 'dark' ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
                      borderRadius: '8px',
                      color: theme === 'dark' ? '#fff' : '#000',
                    }}
                    itemStyle={{ color: theme === 'dark' ? '#fff' : '#000' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Recent Activity Table */}
        <section>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-white/5 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-neutral-200 dark:border-white/5 flex items-center justify-between">
              <h4 className="font-bold text-neutral-900 dark:text-white">Atividades Recentes</h4>
              <Link href="/financeiro" className="text-sm font-medium text-neutral-600 dark:text-slate-500 hover:text-neutral-900 dark:hover:text-white transition-colors">
                Ver tudo
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-neutral-50 dark:bg-white/[0.02] text-neutral-600 dark:text-slate-500 text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-4">Descrição</th>
                    <th className="px-6 py-4">Categoria</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Data/Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-white/5 text-sm text-neutral-700 dark:text-slate-400">
                  {transactions.slice(0, 5).map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4 font-medium text-neutral-900 dark:text-white">
                        <Link href={`/financeiro?id=${transaction.id}`} className="hover:underline">
                          {transaction.description}
                        </Link>
                      </td>
                      <td className="px-6 py-4">{transaction.category}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          transaction.status === 'Concluído' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-500' :
                          transaction.status === 'Pendente' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-500' :
                          'bg-red-500/10 text-red-600 dark:text-red-500'
                        }`}>
                          {transaction.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {mounted ? new Date(transaction.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-neutral-600 dark:text-slate-500">
                        Nenhuma atividade recente.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <ReminderModal
          isOpen={showReminder}
          daysRemaining={daysRemaining}
          onClose={handleClose}
          onDismiss={handleDismiss}
        />
      </div>
    </>
  );
}
