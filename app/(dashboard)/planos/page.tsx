'use client';

import { useState } from 'react';
import { Edit2, Trash2, Plus, Users, X } from 'lucide-react';
import { Header } from '@/components/Header';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { supabase } from '@/lib/supabase';

function getDurationText(duration: string) {
  if (duration.includes('Mensal')) return '/mês';
  if (duration.includes('Bimestral')) return '/bimestre';
  if (duration.includes('Trimestral')) return '/trimestre';
  if (duration.includes('Semestral')) return '/semestre';
  if (duration.includes('Anual')) return '/ano';
  return '';
}

export default function PlanosPage() {
  const { plans, setPlans, clients, showToast, user } = useGlobalContext();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  
  const [customDays, setCustomDays] = useState(30);
  const [customCredits, setCustomCredits] = useState(1);

  const [newPlan, setNewPlan] = useState({
    name: '',
    status: 'Ativo',
    price: '',
    duration: 'Mensal (30 dias) - 1 crédito',
    isPopular: false,
  });

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalDuration = newPlan.duration === 'custom'
      ? `Personalizado (${customDays} dias) - ${customCredits} créditos`
      : newPlan.duration;

    const planToAdd = {
      id: crypto.randomUUID(),
      name: newPlan.name,
      status: newPlan.status,
      price: newPlan.price,
      duration: finalDuration,
      isPopular: newPlan.isPopular,
    };

    const { error } = await supabase.from('plans').insert({
      id: planToAdd.id,
      owner_username: user?.username,
      name: planToAdd.name,
      status: planToAdd.status,
      price: planToAdd.price,
      duration: planToAdd.duration,
      is_popular: planToAdd.isPopular,
    });

    if (error) {
      showToast('Erro ao adicionar plano', 'error');
      return;
    }

    setPlans([...plans, planToAdd]);
    setIsAddModalOpen(false);
    showToast('Plano adicionado com sucesso', 'success');
    setNewPlan({
      name: '',
      status: 'Ativo',
      price: '',
      duration: 'Mensal (30 dias) - 1 crédito',
      isPopular: false,
    });
    setCustomDays(30);
    setCustomCredits(1);
  };

  const handleEditPlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;

    const finalDuration = editingPlan.duration === 'custom'
      ? `Personalizado (${customDays} dias) - ${customCredits} créditos`
      : editingPlan.duration;

    const { error } = await supabase.from('plans').update({
      name: editingPlan.name,
      status: editingPlan.status,
      price: editingPlan.price,
      duration: finalDuration,
      is_popular: editingPlan.isPopular,
    }).eq('id', editingPlan.id).eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao atualizar plano', 'error');
      return;
    }

    const updatedPlans = plans.map(p => {
      if (p.id === editingPlan.id) {
        return {
          ...p,
          name: editingPlan.name,
          status: editingPlan.status,
          price: editingPlan.price,
          duration: finalDuration,
          isPopular: editingPlan.isPopular,
        };
      }
      return p;
    });

    setPlans(updatedPlans);
    setIsEditModalOpen(false);
    setEditingPlan(null);
    showToast('Plano atualizado com sucesso', 'success');
  };

  const handleDeletePlan = async (id: string) => {

    const { error } = await supabase.from('plans')
      .delete()
      .eq('id', id)
      .eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao excluir plano', 'error');
      return;
    }

    setPlans(plans.filter(p => p.id !== id));
    showToast('Plano excluído com sucesso', 'success');
  };

  const getClientsCount = (planName: string) => {
    return clients.filter(c => c.plan === planName).length;
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-950">
      <Header title="Planos" />
      
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-10">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Gestão de Planos</h1>
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-400">
              Gerencie os planos oferecidos aos seus clientes.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="bg-green-500 hover:bg-green-400 text-black px-4 py-2 rounded-md text-sm font-bold transition-colors shadow-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo Plano
            </button>
          </div>
        </div>

        {/* Minimalist Grid Layout for Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <article 
              key={plan.id} 
              className={`bg-white dark:bg-neutral-900 rounded-xl border ${plan.isPopular ? 'border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.1)]' : 'border-neutral-200 dark:border-white/10 hover:border-neutral-300 dark:hover:border-white/20'} relative flex flex-col h-full overflow-hidden transition-colors`}
            >
              {plan.isPopular && <div className="absolute top-0 inset-x-0 h-1 bg-green-500"></div>}
              <div className="p-6 border-b border-neutral-100 dark:border-white/5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-neutral-900 dark:text-white">{plan.name}</h3>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${plan.status === 'Ativo' ? 'bg-green-500/10 text-green-400' : 'bg-neutral-100 dark:bg-white/5 text-neutral-700 dark:text-neutral-400'}`}>
                    {plan.status}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-neutral-900 dark:text-white">R$ {plan.price}</span>
                  <span className="text-sm text-neutral-500 dark:text-neutral-400">{getDurationText(plan.duration)}</span>
                </div>
              </div>
              
              <div className="p-6 flex-grow flex items-center">
                <div className={`flex items-center gap-4 w-full p-4 rounded-lg ${plan.isPopular ? 'bg-green-500/10 border border-green-500/20' : 'bg-neutral-50 dark:bg-white/5'}`}>
                  <div className={`p-3 rounded-lg shrink-0 ${plan.isPopular ? 'bg-green-500/20' : 'bg-neutral-100 dark:bg-neutral-800'}`}>
                    <Users className={`w-5 h-5 ${plan.isPopular ? 'text-green-400' : 'text-green-500'}`} />
                  </div>
                  <div>
                    <span className="block text-xl font-bold text-neutral-900 dark:text-white">{getClientsCount(plan.name)}</span>
                    <span className={`text-xs uppercase tracking-wider font-medium ${plan.isPopular ? 'text-green-400/80' : 'text-neutral-700 dark:text-neutral-400'}`}>Clientes vinculados</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 border-t border-neutral-100 dark:border-white/5 flex gap-2 bg-neutral-50 dark:bg-black/20">
                <button 
                  onClick={() => {
                    const isStandard = [
                      'Mensal (30 dias) - 1 crédito',
                      'Bimestral (60 dias) - 2 créditos',
                      'Trimestral (90 dias) - 3 créditos',
                      'Trimestral Promocional (90 dias) - 2.5 créditos',
                      'Semestral (180 dias) - 6 créditos',
                      'Semestral Promocional (180 dias) - 5 créditos',
                      'Anual (365 dias) - 12 créditos',
                      'Anual Promocional (365 dias) - 10 créditos'
                    ].includes(plan.duration);
                    
                    if (!isStandard) {
                       const dMatch = plan.duration.match(/\((\d+)\s*dias?\)/i);
                       const cMatch = plan.duration.match(/-\s*([\d.]+)\s*créditos?/i);
                       setCustomDays(dMatch ? parseInt(dMatch[1]) : 30);
                       setCustomCredits(cMatch ? parseFloat(cMatch[1]) : 1);
                       setEditingPlan({...plan, duration: 'custom'});
                    } else {
                       setEditingPlan(plan);
                    }
                    setIsEditModalOpen(true);
                  }}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors flex justify-center items-center gap-2 ${plan.isPopular ? 'bg-green-500/10 hover:bg-green-500/20 text-green-400' : 'bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-900 dark:text-white'}`}
                >
                  <Edit2 className="w-4 h-4" />
                  Editar
                </button>
                <button 
                  onClick={() => handleDeletePlan(plan.id)}
                  className="p-2 text-neutral-700 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
        </div>
      </div>

      {/* Add Plan Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Novo Plano</h3>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddPlan} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Nome do Plano</label>
                <input 
                  type="text" 
                  required
                  value={newPlan.name}
                  onChange={(e) => setNewPlan({...newPlan, name: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  placeholder="Ex: Plano Premium"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Preço (R$)</label>
                  <input 
                    type="number" 
                    required
                    min="0"
                    step="0.01"
                    value={newPlan.price === '0' ? '' : newPlan.price}
                    onChange={(e) => setNewPlan({...newPlan, price: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    placeholder="29.90"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Status</label>
                  <select 
                    value={newPlan.status}
                    onChange={(e) => setNewPlan({...newPlan, status: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Rascunho">Rascunho</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Duração</label>
                <select 
                  value={newPlan.duration}
                  onChange={(e) => setNewPlan({...newPlan, duration: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="Mensal (30 dias)">Mensal (30 dias) - 1 crédito</option>
                  <option value="Bimestral (60 dias)">Bimestral (60 dias) - 2 créditos</option>
                  <option value="Trimestral (90 dias)">Trimestral (90 dias) - 3 créditos</option>
                  <option value="Trimestral Promo (90 dias)">Trimestral Promocional (90 dias) - 2.5 créditos</option>
                  <option value="Semestral (180 dias)">Semestral (180 dias) - 6 créditos</option>
                  <option value="Semestral Promo (180 dias)">Semestral Promocional (180 dias) - 5 créditos</option>
                  <option value="Anual (365 dias)">Anual (365 dias) - 12 créditos</option>
                  <option value="Anual Promo (365 dias)">Anual Promocional (365 dias) - 10 créditos</option>
                  <option value="custom">Personalizado...</option>
                </select>

              {newPlan.duration === 'custom' && (
                <div className="grid grid-cols-2 gap-4 mt-4 bg-neutral-100 dark:bg-neutral-800/50 p-4 rounded-lg border border-neutral-200 dark:border-white/10">
                  <div>
                    <label className="block text-xs font-medium text-neutral-800 dark:text-neutral-300 mb-1">Dias de Validade</label>
                    <input 
                      type="number" 
                      min="1"
                      value={customDays}
                      onChange={(e) => setCustomDays(parseInt(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-neutral-900 dark:text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-800 dark:text-neutral-300 mb-1">Custo (Créditos)</label>
                    <input 
                      type="number" 
                      min="0"
                      step="0.1"
                      value={customCredits}
                      onChange={(e) => setCustomCredits(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-neutral-900 dark:text-white text-sm"
                    />
                  </div>
                  <div className="col-span-2 mt-1">
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 text-center">
                      Visão final: <span className="font-semibold">Personalizado ({customDays} dias) - {customCredits} créditos</span>
                    </p>
                  </div>
                </div>
              )}
              </div>

              <div className="flex items-center mt-2">
                <input
                  id="isPopular"
                  type="checkbox"
                  checked={newPlan.isPopular}
                  onChange={(e) => setNewPlan({...newPlan, isPopular: e.target.checked})}
                  className="w-4 h-4 text-green-500 bg-white dark:bg-neutral-800 border-neutral-300 dark:border-white/10 rounded focus:ring-green-500 focus:ring-offset-white dark:focus:ring-offset-neutral-900"
                />
                <label htmlFor="isPopular" className="ml-2 text-sm font-medium text-neutral-800 dark:text-neutral-400">
                  Destacar como plano principal (Mais Popular)
                </label>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-black hover:bg-green-400 transition-colors"
                >
                  Criar Plano
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {isEditModalOpen && editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Editar Plano</h3>
              <button 
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingPlan(null);
                }}
                className="text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditPlanSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Nome do Plano</label>
                <input 
                  type="text" 
                  required
                  value={editingPlan.name}
                  onChange={(e) => setEditingPlan({...editingPlan, name: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Preço (R$)</label>
                  <input 
                    type="number" 
                    required
                    min="0"
                    step="0.01"
                    value={editingPlan.price === '0' ? '' : editingPlan.price}
                    onChange={(e) => setEditingPlan({...editingPlan, price: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Status</label>
                  <select 
                    value={editingPlan.status}
                    onChange={(e) => setEditingPlan({...editingPlan, status: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Rascunho">Rascunho</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Duração</label>
                <select 
                  value={editingPlan.duration}
                  onChange={(e) => setEditingPlan({...editingPlan, duration: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="Mensal (30 dias)">Mensal (30 dias) - 1 crédito</option>
                  <option value="Bimestral (60 dias)">Bimestral (60 dias) - 2 créditos</option>
                  <option value="Trimestral (90 dias)">Trimestral (90 dias) - 3 créditos</option>
                  <option value="Trimestral Promo (90 dias)">Trimestral Promocional (90 dias) - 2.5 créditos</option>
                  <option value="Semestral (180 dias)">Semestral (180 dias) - 6 créditos</option>
                  <option value="Semestral Promo (180 dias)">Semestral Promocional (180 dias) - 5 créditos</option>
                  <option value="Anual (365 dias)">Anual (365 dias) - 12 créditos</option>
                  <option value="Anual Promo (365 dias)">Anual Promocional (365 dias) - 10 créditos</option>
                  <option value="custom">Personalizado...</option>
                </select>

              {editingPlan.duration === 'custom' && (
                <div className="grid grid-cols-2 gap-4 mt-4 bg-neutral-100 dark:bg-neutral-800/50 p-4 rounded-lg border border-neutral-200 dark:border-white/10">
                  <div>
                    <label className="block text-xs font-medium text-neutral-800 dark:text-neutral-300 mb-1">Dias de Validade</label>
                    <input 
                      type="number" 
                      min="1"
                      value={customDays}
                      onChange={(e) => setCustomDays(parseInt(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-neutral-900 dark:text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-800 dark:text-neutral-300 mb-1">Custo (Créditos)</label>
                    <input 
                      type="number" 
                      min="0"
                      step="0.1"
                      value={customCredits}
                      onChange={(e) => setCustomCredits(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-neutral-900 dark:text-white text-sm"
                    />
                  </div>
                  <div className="col-span-2 mt-1">
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 text-center">
                      Visão final: <span className="font-semibold">Personalizado ({customDays} dias) - {customCredits} créditos</span>
                    </p>
                  </div>
                </div>
              )}
              </div>

              <div className="flex items-center mt-2">
                <input
                  id="editIsPopular"
                  type="checkbox"
                  checked={editingPlan.isPopular}
                  onChange={(e) => setEditingPlan({...editingPlan, isPopular: e.target.checked})}
                  className="w-4 h-4 text-green-500 bg-white dark:bg-neutral-800 border-neutral-300 dark:border-white/10 rounded focus:ring-green-500 focus:ring-offset-white dark:focus:ring-offset-neutral-900"
                />
                <label htmlFor="editIsPopular" className="ml-2 text-sm font-medium text-neutral-800 dark:text-neutral-400">
                  Destacar como plano principal (Mais Popular)
                </label>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingPlan(null);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-black hover:bg-green-400 transition-colors"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
