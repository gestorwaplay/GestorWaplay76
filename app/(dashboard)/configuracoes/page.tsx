'use client';

import {
  Save,
  User,
  Bell,
  Shield,
  Trash2,
  Clock,
  ShieldCheck,
  MessageCircle,
  UserCheck,
  AlertTriangle,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { Header } from '@/components/Header';
import Image from 'next/image';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Notification {
  id: string;
  type: 'expiry' | 'admin' | 'master' | 'message';
  title: string;
  description: string;
  date: Date;
  whatsapp?: string;
  clientId?: number;
  diffDays?: number;
  app?: string;
  plan?: string;
}

export default function ConfiguracoesPage() {
  const { 
    clients, setClients, 
    plans, setPlans, 
    products, setProducts, 
    transactions, setTransactions,
    apps, setApps,
    notifications, deleteNotification, 
    user, deletedNotificationIds, setDeletedNotificationIds,
    showToast,
    theme, setTheme
  } = useGlobalContext();
  
  const [activeTab, setActiveTab] = useState<'perfil' | 'notificacoes' | 'seguranca'>('perfil');
  const [cleanupModal, setCleanupModal] = useState<{ isOpen: boolean; type: 'clientes' | 'planos' | 'produtos' | 'financeiro' | 'aplicativos' | 'conta' | null }>({
    isOpen: false,
    type: null
  });
  const [confirmUsername, setConfirmUsername] = useState('');
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const { logout, deleteUser, clearUserNotifications, updateUserCredentials } = useGlobalContext();
  const router = useRouter();

  const handleCleanup = async () => {
    if (!cleanupModal.type) return;

    if (cleanupModal.type === 'conta') {
      if (confirmUsername !== user?.username || !confirmCheckbox) {
        showToast('Confirmação inválida.', 'error');
        return;
      }

      const username = user.username;
      
      // Limpar notificações
      clearUserNotifications(username);
      
      // Deletar o usuário
      const deleted = await deleteUser(username);
      
      if (deleted) {
        logout();
        router.push('/login');
        showToast('Sua conta e todos os dados foram excluídos permanentemente.', 'success');
      }
      return;
    }

    switch (cleanupModal.type) {
      case 'clientes':
        setClients([]);
        showToast('Todos os clientes foram removidos.', 'success');
        break;
      case 'planos':
        setPlans([]);
        showToast('Todos os planos foram removidos.', 'success');
        break;
      case 'produtos':
        setProducts([]);
        showToast('Todos os produtos foram removidos.', 'success');
        break;
      case 'financeiro':
        setTransactions([]);
        showToast('Todo o histórico financeiro foi removido.', 'success');
        break;
      case 'aplicativos':
        setApps([]);
        showToast('Todos os aplicativos foram removidos.', 'success');
        break;
    }

    setCleanupModal({ isOpen: false, type: null });
  };

  const handleUpdatePassword = async () => {
    if (!newPassword || !confirmNewPassword) {
      showToast('Preencha todos os campos de senha.', 'error');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      showToast('As senhas não coincidem.', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showToast('A senha deve ter pelo menos 6 caracteres.', 'error');
      return;
    }

    const success = await updateUserCredentials(user!.username, user!.username, newPassword);
    
    if (success) {
      showToast('Senha alterada com sucesso! Faça login novamente.', 'success');
      setTimeout(() => {
        logout();
        router.push('/login');
      }, 1500);
    }
  };

  const cleanupOptions = [
    { id: 'clientes', label: 'Limpeza de Clientes', description: 'Remove todos os clientes cadastrados no sistema.' },
    { id: 'planos', label: 'Limpeza dos Planos', description: 'Remove todos os planos de assinatura configurados.' },
    { id: 'produtos', label: 'Limpeza dos Produtos', description: 'Remove todos os produtos e estoques de créditos.' },
    { id: 'financeiro', label: 'Limpeza do Financeiro', description: 'Remove todo o histórico de transações e fluxo de caixa.' },
    { id: 'aplicativos', label: 'Limpeza de Aplicativos', description: 'Remove todos os aplicativos cadastrados no sistema.' },
  ];

  const allNotifications = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const clientNotifications: Notification[] = clients.filter(c => {
      if (c.isArchived || !c.expiresAt) return false;
      const expDate = new Date(c.expiresAt);
      expDate.setHours(0, 0, 0, 0);
      
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays >= 1 && diffDays <= 3;
    }).map(c => {
      const expDate = new Date(c.expiresAt);
      const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return {
        id: `expiry-${c.id}`,
        type: 'expiry',
        title: c.name,
        description: `Vence em ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`,
        date: expDate,
        whatsapp: c.whatsapp,
        clientId: c.id,
        diffDays: diffDays,
        app: c.app,
        plan: c.plan
      };
    });


    const userMessages: Notification[] = notifications
      .filter(n => n.toUserId === user?.username)
      .map(n => ({
        id: n.id,
        type: 'message',
        title: n.title,
        description: `De: ${n.fromUserId} — ${n.description}`,
        date: new Date(n.date)
      }));

    return [...clientNotifications, ...userMessages]
      .filter(n => !deletedNotificationIds.includes(n.id))
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [clients, deletedNotificationIds, notifications, user]);

  const handleDelete = (id: string) => {
    setDeletedNotificationIds(prev => [...prev, id]);
    if (notifications.some(n => n.id === id)) {
      deleteNotification(id);
    }
  };

  const handleClearAll = () => {
    setDeletedNotificationIds(prev => [...prev, ...allNotifications.map(n => n.id)]);
  };

  return (
    <>
      <Header title="Configurações" />

      <div className="flex-1 overflow-y-auto p-8 bg-neutral-50 dark:bg-neutral-950">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Configurações do Sistema
            </h1>
            <p className="text-neutral-700 dark:text-slate-400 mt-2">
              Gerencie suas preferências, integrações e dados da conta.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Settings Sidebar */}
            <aside className="w-full lg:w-64 shrink-0">
              <nav className="space-y-1">
                <button
                  onClick={() => setActiveTab('perfil')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    activeTab === 'perfil'
                      ? 'bg-green-500/10 text-green-600 dark:text-green-500 border-l-4 border-green-500'
                      : 'text-neutral-700 dark:text-slate-400 hover:bg-neutral-200 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <User className="w-5 h-5" />
                  Perfil da Conta
                </button>
                <button
                  onClick={() => setActiveTab('notificacoes')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    activeTab === 'notificacoes'
                      ? 'bg-green-500/10 text-green-600 dark:text-green-500 border-l-4 border-green-500'
                      : 'text-neutral-700 dark:text-slate-400 hover:bg-neutral-200 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Bell className="w-5 h-5" />
                  Notificações
                </button>
                <button
                  onClick={() => setActiveTab('seguranca')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    activeTab === 'seguranca'
                      ? 'bg-green-500/10 text-green-600 dark:text-green-500 border-l-4 border-green-500'
                      : 'text-neutral-700 dark:text-slate-400 hover:bg-neutral-200 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Shield className="w-5 h-5" />
                  Segurança
                </button>
              </nav>
            </aside>

            {/* Settings Content */}
            <main className="flex-1 space-y-8">
              {activeTab === 'perfil' && (
                <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 overflow-hidden shadow-sm">
                  <div className="p-6 border-b border-neutral-200 dark:border-white/5">
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Perfil da Conta</h3>
                    <p className="text-neutral-700 dark:text-slate-400 text-sm mt-1">
                      Gerencie suas informações de perfil.
                    </p>
                  </div>
                  <div className="p-6 space-y-6">
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center text-neutral-700 dark:text-slate-500">
                        <User className="w-10 h-10" />
                      </div>
                      <button className="px-4 py-2 bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-white rounded-lg hover:bg-neutral-200 dark:hover:bg-white/10 transition-colors">
                        Alterar Foto
                      </button>
                    </div>

                    <div className="space-y-4">
                      <label className="block text-sm font-medium text-neutral-900 dark:text-slate-300">Tema do Sistema</label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={() => setTheme('light')}
                          className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${
                            theme === 'light'
                              ? 'border-green-500 bg-green-500/5 text-green-600 dark:text-green-500'
                              : 'border-neutral-200 dark:border-white/5 bg-neutral-50 dark:bg-white/5 text-neutral-700 dark:text-slate-400 hover:border-neutral-300 dark:hover:border-white/10'
                          }`}
                        >
                          <Sun className="w-5 h-5" />
                          <span className="font-bold">Claro</span>
                        </button>
                        <button
                          onClick={() => setTheme('dark')}
                          className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${
                            theme === 'dark'
                              ? 'border-green-500 bg-green-500/5 text-green-600 dark:text-green-500'
                              : 'border-neutral-200 dark:border-white/5 bg-neutral-50 dark:bg-white/5 text-neutral-700 dark:text-slate-400 hover:border-neutral-300 dark:hover:border-white/10'
                          }`}
                        >
                          <Moon className="w-5 h-5" />
                          <span className="font-bold">Escuro</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button 
                        onClick={() => showToast('Configurações de perfil salvas com sucesso!', 'success')}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors"
                      >
                        <Save className="w-4 h-4" />
                        Salvar Alterações
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'notificacoes' && (
                <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 overflow-hidden shadow-sm">
                  <div className="p-6 border-b border-neutral-200 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Notificações do Sistema</h3>
                      <p className="text-neutral-700 dark:text-slate-400 text-sm mt-1">
                        Visualize e gerencie seus alertas e mensagens.
                      </p>
                    </div>
                    {allNotifications.length > 0 && (
                      <button 
                        onClick={handleClearAll}
                        className="text-sm font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Limpar todas
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-neutral-200 dark:divide-white/5">
                    {allNotifications.length > 0 ? (
                      allNotifications.map((notification) => (
                        <div key={notification.id} className="p-6 hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors group flex items-start justify-between">
                          <div className="flex items-start gap-4">
                            <div className={`p-2 rounded-xl shrink-0 ${
                              notification.type === 'expiry' ? 'bg-amber-500/10 text-amber-500' :
                              notification.type === 'admin' ? 'bg-blue-500/10 text-blue-500' :
                              notification.type === 'message' ? 'bg-green-500/10 text-green-500' :
                              'bg-purple-500/10 text-purple-500'
                            }`}>
                              {notification.type === 'expiry' ? <Clock className="w-5 h-5" /> :
                               notification.type === 'admin' ? <ShieldCheck className="w-5 h-5" /> :
                               notification.type === 'message' ? <MessageCircle className="w-5 h-5" /> :
                               <UserCheck className="w-5 h-5" />}
                            </div>
                            <div>
                              <h4 className="font-semibold text-neutral-900 dark:text-white">{notification.title}</h4>
                              <p className="text-neutral-700 dark:text-slate-400 text-sm mt-1">{notification.description}</p>
                              <p className="text-xs text-neutral-600 dark:text-slate-500 mt-2">
                                {notification.date.toLocaleString('pt-BR')}
                              </p>
                            </div>
                          </div>
                          <button 
                            onClick={() => handleDelete(notification.id)}
                            className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Excluir"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-neutral-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 text-neutral-500">
                          <Bell className="w-8 h-8" />
                        </div>
                        <h4 className="text-lg font-medium text-neutral-900 dark:text-white">Tudo limpo!</h4>
                        <p className="text-neutral-800 dark:text-slate-400 mt-1">Você não tem novas notificações no momento.</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeTab === 'seguranca' && (
                <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 overflow-hidden shadow-sm">
                  <div className="p-6 border-b border-neutral-200 dark:border-white/5">
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Segurança e Limpeza</h3>
                    <p className="text-neutral-800 dark:text-slate-400 text-sm mt-1">
                      Gerencie a limpeza de dados e segurança do sistema.
                    </p>
                  </div>
                  <div className="p-6 space-y-6">
                    <div className="space-y-4 pb-6 border-b border-neutral-200 dark:border-white/5">
                      <h4 className="text-sm font-bold text-neutral-900 dark:text-white uppercase tracking-wider">Alterar Senha de Acesso</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-neutral-800 dark:text-slate-400 mb-2">Nova Senha</label>
                          <input 
                            type="password" 
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none transition-all" 
                            placeholder="Digite a nova senha" 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-neutral-800 dark:text-slate-400 mb-2">Confirmar Nova Senha</label>
                          <input 
                            type="password" 
                            value={confirmNewPassword}
                            onChange={(e) => setConfirmNewPassword(e.target.value)}
                            className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none transition-all" 
                            placeholder="Confirme a nova senha" 
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button 
                          onClick={handleUpdatePassword}
                          className="flex items-center gap-2 px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-600/20"
                        >
                          <ShieldCheck className="w-5 h-5" />
                          Atualizar Senha
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {cleanupOptions.map((option) => (
                        <div 
                          key={option.id}
                          className="p-4 rounded-xl border border-neutral-200 dark:border-white/5 bg-neutral-50 dark:bg-white/[0.02] flex items-center justify-between group"
                        >
                          <div>
                            <h4 className="font-semibold text-neutral-900 dark:text-white">{option.label}</h4>
                            <p className="text-xs text-neutral-600 dark:text-slate-500 mt-1">{option.description}</p>
                          </div>
                          <button 
                            onClick={() => setCleanupModal({ isOpen: true, type: option.id as any })}
                            className="p-2 text-neutral-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                            title="Limpar dados"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="pt-6 border-t border-neutral-200 dark:border-white/5">
                      <div className="flex items-center justify-between p-6 bg-red-500/5 border border-red-500/10 rounded-2xl">
                        <div>
                          <h4 className="text-lg font-bold text-red-600 dark:text-red-500">Zona de Perigo</h4>
                          <p className="text-sm text-neutral-800 dark:text-slate-400 mt-1">
                            A exclusão da conta é permanente e removerá todos os seus dados.
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            setConfirmUsername('');
                            setConfirmCheckbox(false);
                            setCleanupModal({ isOpen: true, type: 'conta' });
                          }}
                          className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-colors shadow-lg shadow-red-600/20"
                        >
                          Deletar Conta
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </main>
          </div>
        </div>
      </div>

      {/* Cleanup Confirmation Modal */}
      {cleanupModal.isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-500/10 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                  {cleanupModal.type === 'conta' ? 'Excluir Minha Conta' : 'Confirmar Limpeza'}
                </h3>
              </div>
              <button 
                onClick={() => setCleanupModal({ isOpen: false, type: null })}
                className="text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              {cleanupModal.type === 'conta' ? (
                <div className="space-y-6">
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                      Esta ação é irreversível. Todos os seus clientes, planos, produtos e histórico financeiro serão excluídos permanentemente.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-900 dark:text-slate-300 mb-2">
                      Para confirmar, digite seu usuário: <span className="font-bold text-neutral-900 dark:text-white">{user?.username}</span>
                    </label>
                    <input 
                      type="text" 
                      value={confirmUsername}
                      onChange={(e) => setConfirmUsername(e.target.value)}
                      placeholder="Digite seu usuário"
                      className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-neutral-900 dark:text-white focus:ring-2 focus:ring-red-500 outline-none transition-all"
                    />
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer group">
                    <div className="relative flex items-center mt-1">
                      <input 
                        type="checkbox" 
                        checked={confirmCheckbox}
                        onChange={(e) => setConfirmCheckbox(e.target.checked)}
                        className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-neutral-300 dark:border-white/10 bg-neutral-100 dark:bg-neutral-800 checked:bg-red-500 checked:border-red-500 transition-all"
                      />
                      <X className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 left-0.5 pointer-events-none" strokeWidth={4} />
                    </div>
                    <span className="text-sm text-neutral-900 dark:text-slate-400 select-none">
                      Eu entendo que esta ação não pode ser desfeita e desejo excluir permanentemente minha conta e todos os dados associados.
                    </span>
                  </label>

                  <div className="flex gap-3 pt-4">
                    <button 
                      onClick={() => setCleanupModal({ isOpen: false, type: null })}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      onClick={handleCleanup}
                      disabled={confirmUsername !== user?.username || !confirmCheckbox}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      Excluir Conta
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-neutral-800 dark:text-slate-400">
                    Você tem certeza que deseja realizar a <span className="font-bold text-neutral-900 dark:text-white">{cleanupOptions.find(o => o.id === cleanupModal.type)?.label}</span>?
                  </p>
                  <p className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-600 dark:text-red-400 font-medium">
                    Esta ação removerá permanentemente todos os dados desta categoria e não poderá ser desfeita.
                  </p>

                  <div className="flex gap-3 mt-8">
                    <button 
                      onClick={() => setCleanupModal({ isOpen: false, type: null })}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-neutral-500 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      onClick={handleCleanup}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/20 transition-colors"
                    >
                      Confirmar Limpeza
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
