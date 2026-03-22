'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  CreditCard,
  Wallet,
  TrendingUp,
  Download,
  Filter,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { Header } from '@/components/Header';
import { NotificationBell } from '@/components/NotificationBell';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function FinanceiroContent() {
  const { transactions, clients, theme } = useGlobalContext();
  const searchParams = useSearchParams();
  const highlightedId = searchParams.get('id');
  
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [viewMode, setViewMode] = useState<'monthly' | 'annual'>('annual');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const tDate = new Date(t.date);
      if (viewMode === 'annual') {
        return tDate.getFullYear() === selectedYear;
      }
      return tDate.getFullYear() === selectedYear && tDate.getMonth() === selectedMonth;
    });
  }, [transactions, selectedYear, selectedMonth, viewMode]);

  const totalReceitas = filteredTransactions
    .filter(t => t.type === 'entrada')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalDespesas = filteredTransactions
    .filter(t => t.type === 'saida')
    .reduce((acc, t) => acc + t.amount, 0);

  const lucroLiquido = totalReceitas - totalDespesas;

  const arpu = clients.length > 0 ? totalReceitas / clients.length : 0;

  const sortedTransactions = [...filteredTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Calculate dynamic chart data
  const chartData = useMemo(() => {
    if (viewMode === 'annual') {
      return months.map((monthName, index) => {
        const monthTransactions = transactions.filter(t => {
          const tDate = new Date(t.date);
          return tDate.getMonth() === index && tDate.getFullYear() === selectedYear;
        });
        const receitas = monthTransactions.filter(t => t.type === 'entrada').reduce((acc, t) => acc + t.amount, 0);
        const despesas = monthTransactions.filter(t => t.type === 'saida').reduce((acc, t) => acc + t.amount, 0);
        return { name: monthName, receitas, despesas };
      });
    } else {
      // For monthly view, show daily breakdown or just one bar
      return [{ name: months[selectedMonth], receitas: totalReceitas, despesas: totalDespesas }];
    }
  }, [transactions, selectedYear, selectedMonth, viewMode, totalReceitas, totalDespesas]);

  return (
    <>
      <Header title="Visão Financeira">
        <select
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value as 'monthly' | 'annual')}
          className="bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white rounded-lg text-sm px-3 py-2 border border-neutral-200 dark:border-white/10 outline-none"
        >
          <option value="monthly">Mensal</option>
          <option value="annual">Anual</option>
        </select>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          className="bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white rounded-lg text-sm px-3 py-2 border border-neutral-200 dark:border-white/10 outline-none"
          disabled={viewMode === 'annual'}
        >
          {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white rounded-lg text-sm px-3 py-2 border border-neutral-200 dark:border-white/10 outline-none"
        >
          {[2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white rounded-lg text-sm font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors border border-neutral-200 dark:border-white/10">
          <Download className="w-4 h-4" />
          Exportar Relatório
        </button>
      </Header>

      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                <DollarSign className="w-6 h-6" />
              </div>
              <span className="flex items-center text-sm font-medium text-green-500 bg-green-500/10 px-2 py-1 rounded-full">
                <ArrowUpRight className="w-4 h-4 mr-1" />
                +12.5%
              </span>
            </div>
            <h3 className="text-neutral-700 dark:text-slate-400 text-sm font-medium mb-1">
              Receita Total
            </h3>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalReceitas)}
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                <CreditCard className="w-6 h-6" />
              </div>
              <span className="flex items-center text-sm font-medium text-red-500 bg-red-500/10 px-2 py-1 rounded-full">
                <ArrowDownRight className="w-4 h-4 mr-1" />
                -2.4%
              </span>
            </div>
            <h3 className="text-neutral-700 dark:text-slate-400 text-sm font-medium mb-1">
              Despesas (Custos)
            </h3>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalDespesas)}
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                <Wallet className="w-6 h-6" />
              </div>
              <span className="flex items-center text-sm font-medium text-green-500 bg-green-500/10 px-2 py-1 rounded-full">
                <ArrowUpRight className="w-4 h-4 mr-1" />
                +8.1%
              </span>
            </div>
            <h3 className="text-neutral-700 dark:text-slate-400 text-sm font-medium mb-1">
              Lucro Líquido
            </h3>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lucroLiquido)}
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-500">
                <TrendingUp className="w-6 h-6" />
              </div>
              <span className="text-sm font-medium text-neutral-700 dark:text-slate-400">
                {viewMode === 'annual' ? 'Este ano' : 'Este mês'}
              </span>
            </div>
            <h3 className="text-neutral-700 dark:text-slate-400 text-sm font-medium mb-1">
              Ticket Médio (ARPU)
            </h3>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(arpu)}
            </p>
          </div>
        </div>

        {/* Charts and Tables Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                Fluxo de Caixa {viewMode === 'annual' ? `Anual (${selectedYear})` : `Mensal (${months[selectedMonth]} ${selectedYear})`}
              </h3>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#333' : '#e5e5e5'} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: theme === 'dark' ? '#9ca3af' : '#666' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: theme === 'dark' ? '#9ca3af' : '#666' }} />
                  <Tooltip
                    cursor={{ fill: theme === 'dark' ? '#262626' : '#f5f5f5' }}
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#171717' : '#fff', 
                      borderColor: theme === 'dark' ? '#333' : '#e5e5e5', 
                      color: theme === 'dark' ? '#fff' : '#000',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="receitas" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="despesas" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-neutral-200 dark:border-white/5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                Últimas Transações
              </h3>
              <a
                href="#"
                className="text-sm text-green-500 hover:text-green-400 font-medium"
              >
                Ver todas
              </a>
            </div>
            <div className="space-y-4 flex-1 overflow-y-auto pr-2">
              {sortedTransactions.map((transaction) => (
                <div 
                  key={transaction.id} 
                  className={`flex items-center justify-between p-3 hover:bg-neutral-50 dark:hover:bg-white/5 rounded-xl transition-colors ${
                    highlightedId === transaction.id ? 'bg-neutral-100 dark:bg-white/10 ring-1 ring-green-500/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      transaction.type === 'entrada' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                    }`}>
                      {transaction.type === 'entrada' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {transaction.description}
                      </p>
                      <p className="text-xs text-neutral-800 dark:text-slate-400">
                        {mounted ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(transaction.date)) : ''}
                      </p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${transaction.type === 'entrada' ? 'text-green-500' : 'text-red-500'}`}>
                    {transaction.type === 'entrada' ? '+' : '-'} {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(transaction.amount)}
                  </span>
                </div>
              ))}
              {sortedTransactions.length === 0 && (
                <div className="text-center text-neutral-800 dark:text-slate-500 py-8">
                  Nenhuma transação encontrada.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function FinanceiroPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white">Carregando financeiro...</div>}>
      <FinanceiroContent />
    </Suspense>
  );
}
