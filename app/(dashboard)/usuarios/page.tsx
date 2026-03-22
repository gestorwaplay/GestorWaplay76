'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, UserCog, Shield, MoreVertical, Key, RefreshCw, User, Mail, Lock, Check, Trash2, ArrowUpCircle, ArrowDownCircle, X, MessageSquare, Calendar, Pencil } from 'lucide-react';
import { Header } from '@/components/Header';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { supabase } from '@/lib/supabase';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';

export default function UsuariosPage() {
  const { user: currentUser, accessCode, generateAccessCode, setManualAccessCode, showToast, promoteToMaster, demoteToUser, deleteUser, updateUserExpiration, updateUserCredentials, sendNotification } = useGlobalContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [messageTarget, setMessageTarget] = useState<string | null>(null);
  const [messageTitle, setMessageTitle] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [newCode, setNewCode] = useState('');
  const [showCodes, setShowCodes] = useState(false);
  
  // New User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'Master' | 'Usuário'>('Usuário');

  // Tabs and Bulk Messages
  const [activeTab, setActiveTab] = useState<'usuarios' | 'mensagens'>('usuarios');
  const [bulkMessageTarget, setBulkMessageTarget] = useState<string>('all');
  const [bulkMessageTitle, setBulkMessageTitle] = useState('');
  const [bulkMessageContent, setBulkMessageContent] = useState('');

  // Load users from localStorage
  const [users, setUsers] = useState<any[]>([]);

  const loadUsers = useCallback(async () => {
    const { data: allUsers } = await supabase.from('users').select('*');
    if (!allUsers) return;

    const usersWithCounts = await Promise.all(allUsers.map(async (u: any) => {
      const { count } = await supabase.from('clients').select('id', { count: 'exact', head: true }).eq('owner_username', u.username);
      return {
        ...u,
        parentId: u.parent_id,
        expiresAt: u.expires_at,
        clientsCount: count || 0,
        avatar: `https://picsum.photos/seed/${u.username}/100/100`,
        status: 'Ativo'
      };
    }));
    
    // Filter based on hierarchy
    if (currentUser?.role === 'AdminWaplay') {
      setUsers(usersWithCounts.filter((u: any) => 
        (u.role === 'AdminWaplay' || 
        u.role === 'Master' || 
        u.parentId === currentUser.username ||
        !u.parentId) && u.username !== currentUser.username
      ));
    } else if (currentUser?.role === 'Master') {
      setUsers(usersWithCounts.filter((u: any) => u.parentId === currentUser.username || u.username === currentUser.username));
    } else {
      setUsers(usersWithCounts.filter((u: any) => u.username === currentUser?.username));
    }
  }, [currentUser]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadUsers();
    }
  }, [currentUser, loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();

    const { data: existing } = await supabase
      .from('users')
      .select('username')
      .or(`username.eq.${newUsername},email.eq.${newEmail}`);
    
    if (existing && existing.length > 0) {
      showToast('Usuário ou e-mail já cadastrados.', 'error');
      return;
    }

    const { error } = await supabase.from('users').insert({
      username: newUsername,
      email: newEmail,
      password: newPassword,
      role: newRole,
      parent_id: currentUser?.username,
      expires_at: Date.now() + 3 * 24 * 60 * 60 * 1000,
    });

    if (error) {
      showToast('Erro ao criar usuário.', 'error');
      return;
    }
    
    showToast('Usuário criado com sucesso!', 'success');
    setIsModalOpen(false);
    await loadUsers();
    
    // Reset form
    setNewUsername('');
    setNewEmail('');
    setNewPassword('');
    setNewRole('Usuário');
  };

  const handleSendBulkMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkMessageTitle || !bulkMessageContent) {
      showToast('Preencha todos os campos.', 'error');
      return;
    }

    if (bulkMessageTarget === 'all') {
      const targetUsers = users.filter(u => u.username !== currentUser?.username);
      if (targetUsers.length === 0) {
        showToast('Nenhum usuário para enviar mensagem.', 'error');
        return;
      }
      targetUsers.forEach(u => {
        sendNotification(u.username, bulkMessageTitle, bulkMessageContent);
      });
      showToast(`Mensagem enviada para ${targetUsers.length} usuários.`, 'success');
    } else {
      sendNotification(bulkMessageTarget, bulkMessageTitle, bulkMessageContent);
      showToast(`Mensagem enviada para ${bulkMessageTarget}.`, 'success');
    }

    setBulkMessageTitle('');
    setBulkMessageContent('');
  };

  const filteredUsers = users.filter(user => 
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!mounted) return null;
  if (currentUser?.role === 'Usuário') return null;

  return (
    <div className="flex flex-col h-full">
      <Header title="Gestão de Usuários" />

      <div className="flex-1 overflow-y-auto p-8">
        {/* Access Code Section */}
          <section className="mb-8 p-5 bg-green-500/5 border border-green-500/20 rounded-2xl">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-green-600 dark:text-[#00A884]" />
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Código de Acesso para Cadastro</h3>
                <button 
                  onClick={() => setShowCodes(!showCodes)}
                  className="ml-2 text-xs text-neutral-500 dark:text-neutral-600 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  {showCodes ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              
              <div className="flex flex-col items-start xl:items-end gap-2">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="bg-white dark:bg-neutral-950 px-5 py-2.5 rounded-xl border border-neutral-200 dark:border-white/10 flex items-center gap-4">
                    <span className="text-xl font-mono font-bold text-green-600 dark:text-[#00A884] tracking-widest">
                      {showCodes ? (accessCode?.code || '------') : '******'}
                    </span>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <button 
                      onClick={() => generateAccessCode()}
                      className="flex items-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 rounded-xl text-neutral-600 hover:text-neutral-900 dark:hover:text-white transition-all border border-neutral-200 dark:border-white/10"
                      title="Gerar novo código aleatório"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span className="text-sm font-medium">Atualizar</span>
                    </button>
                    
                    <div className="flex items-center gap-2 ml-0 sm:ml-2 border-l-0 sm:border-l border-neutral-200 dark:border-white/10 pl-0 sm:pl-2">
                      <input 
                        type="text" 
                        maxLength={6}
                        placeholder="Manual"
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value.replace(/\D/g, ''))}
                        className="w-24 bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-center font-mono text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                      />
                      <button 
                        onClick={() => {
                          setManualAccessCode(newCode);
                          setNewCode('');
                        }}
                        className="p-2.5 bg-green-600 dark:bg-[#00A884] text-white dark:text-black rounded-xl hover:bg-green-700 dark:hover:bg-[#00A884]/90 transition-all"
                        title="Definir código manual"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-neutral-700 dark:text-neutral-600 text-xs mt-1">
                  Este código é necessário para novos registros. Ele expira automaticamente a cada 30 minutos.
                </p>
              </div>
            </div>
          </section>

        <div className="flex border-b border-neutral-200 dark:border-white/10 mb-8">
          <button
            onClick={() => setActiveTab('usuarios')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'usuarios'
                ? 'border-green-600 dark:border-[#00A884] text-green-600 dark:text-[#00A884]'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Usuários
          </button>
          <button
            onClick={() => setActiveTab('mensagens')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'mensagens'
                ? 'border-green-600 dark:border-[#00A884] text-green-600 dark:text-[#00A884]'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Enviar Mensagem
          </button>
        </div>

        {activeTab === 'usuarios' && (
          <>
            <section className="mb-8 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold leading-7 text-neutral-900 dark:text-white sm:text-3xl sm:truncate">
              Painéis de Usuários
            </h1>
            <p className="mt-1 text-sm text-neutral-700">
              Gerencie os usuários do sistema, masters e revendedores.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
            <div className="relative rounded-md shadow-sm w-full sm:w-auto sm:min-w-[300px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-neutral-500" />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:ring-green-500 focus:border-green-500 block w-full pl-10 sm:text-sm rounded-md py-2.5"
                placeholder="Buscar usuários..."
              />
            </div>
            {(currentUser?.role === 'AdminWaplay' || currentUser?.role === 'Master') && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2.5 border border-transparent rounded-md shadow-sm text-sm font-bold text-black bg-green-500 hover:bg-green-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-green-500 transition-colors"
              >
                <Plus className="-ml-1 mr-2 h-5 w-5" />
                Cadastrar Novo Usuário
              </button>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((user) => (
            <div key={user.username} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl p-6 flex flex-col relative group hover:border-neutral-300 dark:hover:border-white/20 transition-colors shadow-sm">
              <div className="flex flex-col items-center mb-6 relative">
                <button 
                  onClick={() => {
                    setEditTarget(user);
                    setIsEditModalOpen(true);
                  }}
                  className="absolute left-0 top-0 text-neutral-400 dark:text-neutral-600 hover:text-neutral-900 dark:hover:text-white p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-white/5 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Pencil className="w-5 h-5" />
                </button>
                <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-neutral-200 dark:border-white/10 mb-4">
                  <Image
                    src={user.avatar || '/default-avatar.png'}
                    alt={user.username}
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">{user.username}</h3>
                  <p className="text-sm text-neutral-800 dark:text-neutral-700 mb-4">{user.email}</p>
                  
                  {/* Management Actions */}
                  <div className="flex flex-wrap justify-center gap-1">
                    {currentUser?.role === 'AdminWaplay' && (
                      <div className="flex gap-1">
                        <button
                          onClick={async () => { await updateUserExpiration(user.username, 1, 0); await loadUsers(); }}
                          className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-green-600 dark:hover:text-green-500 hover:bg-green-500/10 rounded-lg transition-all"
                          title="+1 Mês"
                        >
                          <Calendar className="w-5 h-5" />
                        </button>
                        <button
                          onClick={async () => { await updateUserExpiration(user.username, 0, 1); await loadUsers(); }}
                          className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                          title="+1 Ano"
                        >
                          <Calendar className="w-5 h-5 font-bold" />
                        </button>
                      </div>
                    )}
                    {currentUser?.role === 'Master' && user.parentId === currentUser.username && (
                      <button
                        onClick={async () => { await updateUserExpiration(user.username, 1, 0); await loadUsers(); }}
                        className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-green-600 dark:hover:text-green-500 hover:bg-green-500/10 rounded-lg transition-all"
                        title="+1 Mês"
                      >
                        <Calendar className="w-5 h-5" />
                      </button>
                    )}
                    {currentUser?.role === 'AdminWaplay' && user.role === 'Usuário' && (
                      <button
                        onClick={async () => {
                          await promoteToMaster(user.username); await loadUsers();
                        }}
                        className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-amber-600 dark:hover:text-amber-500 hover:bg-amber-500/10 rounded-lg transition-all"
                        title="Promover a Master"
                      >
                        <ArrowUpCircle className="w-5 h-5" />
                      </button>
                    )}
                    {currentUser?.role === 'AdminWaplay' && user.role === 'Master' && (
                      <button
                        onClick={async () => {
                          if (window.confirm(`Tem certeza que deseja rebaixar o Master ${user.username} para Usuário comum?`)) {
                            await demoteToUser(user.username); await loadUsers();
                          }
                        }}
                        className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-blue-600 dark:hover:text-blue-500 hover:bg-blue-500/10 rounded-lg transition-all"
                        title="Rebaixar para Usuário"
                      >
                        <ArrowDownCircle className="w-5 h-5" />
                      </button>
                    )}
                    {((currentUser?.role === 'AdminWaplay' && user.role !== 'AdminWaplay') || 
                      (currentUser?.role === 'Master' && user.parentId === currentUser.username)) && (
                      <>
                        <button
                          onClick={() => {
                            setMessageTarget(user.username);
                            setIsMessageModalOpen(true);
                          }}
                          className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-green-600 dark:hover:text-green-500 hover:bg-green-500/10 rounded-lg transition-all"
                          title="Enviar Mensagem"
                        >
                          <MessageSquare className="w-5 h-5" />
                        </button>
                        <button
                          onClick={async () => {
                            if (window.confirm(`Tem certeza que deseja remover o usuário ${user.username}?`)) {
                              await deleteUser(user.username); await loadUsers();
                            }
                          }}
                          className="p-2 text-neutral-500 dark:text-neutral-600 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Remover Usuário"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-auto pt-4 border-t border-neutral-100 dark:border-white/5">
                <div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-500 mb-1 font-medium">Função</p>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-neutral-900 dark:text-white">
                    {user.role === 'AdminWaplay' ? <Shield className="w-4 h-4 text-red-500" /> : 
                     user.role === 'Master' ? <Shield className="w-4 h-4 text-amber-500" /> : 
                     <UserCog className="w-4 h-4 text-blue-500" />}
                    {user.role}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-500 mb-1 font-medium">Clientes</p>
                  <p className="text-sm font-bold text-neutral-900 dark:text-white">{user.clientsCount} ativos</p>
                </div>
              </div>
              {(user.expiresAt || user.role === 'AdminWaplay') && (
                <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-white/5">
                  <p className="text-[10px] text-neutral-700 dark:text-neutral-500 uppercase tracking-wider font-bold">Acesso</p>
                  {user.role === 'AdminWaplay' ? (
                    <p className="text-xs text-neutral-900 dark:text-white font-bold">Administração</p>
                  ) : (
                    /* eslint-disable-next-line react-hooks/purity */
                    <p className={`text-xs font-bold ${Date.now() > user.expiresAt ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                      {new Date(user.expiresAt).toLocaleDateString('pt-BR')} às {new Date(user.expiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              )}
              {user.parentId && (
                <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-white/5">
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-700 uppercase tracking-wider">Gerenciado por</p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-700">{user.parentId}</p>
                </div>
              )}
            </div>
          ))}
        </div>
        </>
        )}

        {activeTab === 'mensagens' && (
          <div className="max-w-3xl mx-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-2xl p-6 md:p-8 shadow-sm">
            <div className="mb-8">
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">Enviar Mensagem</h2>
              <p className="text-sm text-neutral-600 dark:text-slate-400">
                Envie notificações que aparecerão no sininho dos usuários selecionados.
              </p>
            </div>

            <form onSubmit={handleSendBulkMessage} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 dark:text-neutral-700 uppercase tracking-wider">Destinatário(s)</label>
                <select
                  value={bulkMessageTarget}
                  onChange={(e) => setBulkMessageTarget(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50 appearance-none"
                >
                  <option value="all">Todos os meus usuários ({users.filter(u => u.username !== currentUser?.username).length})</option>
                  {users.filter(u => u.username !== currentUser?.username).map(u => (
                    <option key={u.username} value={u.username}>
                      Usuário: {u.username}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 dark:text-neutral-700 uppercase tracking-wider">Título da Mensagem</label>
                <input
                  type="text"
                  required
                  value={bulkMessageTitle}
                  onChange={(e) => setBulkMessageTitle(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                  placeholder="Ex: Atualização do Sistema"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 dark:text-neutral-700 uppercase tracking-wider">Conteúdo</label>
                <textarea
                  required
                  value={bulkMessageContent}
                  onChange={(e) => setBulkMessageContent(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50 min-h-[150px] resize-none"
                  placeholder="Digite a mensagem que será enviada..."
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-green-600 dark:bg-[#00A884] text-white dark:text-black font-bold rounded-xl hover:bg-green-700 dark:hover:bg-[#00A884]/90 transition-all flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-5 h-5" />
                Enviar Mensagem
              </button>
            </form>
          </div>
        )}
      </div>

      {/* New User Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#202C33] border border-neutral-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-neutral-100 dark:border-white/5 flex items-center justify-between bg-neutral-50 dark:bg-white/5">
                <h3 className="text-xl font-bold text-neutral-900 dark:text-white">Cadastrar Novo Usuário</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-neutral-400 dark:text-neutral-600 hover:text-neutral-900 dark:hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-4">
                  <p className="text-xs text-green-600 dark:text-green-400 text-center font-medium">
                    O novo usuário terá 3 dias de acesso gratuito automaticamente.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Nome de Usuário</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400 dark:text-neutral-600" />
                    <input
                      type="text"
                      required
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                      placeholder="Ex: joao_revenda"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400 dark:text-neutral-600" />
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400 dark:text-neutral-600" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Tipo de Conta</label>
                  <div className="grid grid-cols-2 gap-3">
                    {currentUser?.role === 'AdminWaplay' && (
                      <button
                        type="button"
                        onClick={() => setNewRole('Master')}
                        className={`py-3 rounded-xl border text-sm font-bold transition-all ${
                          newRole === 'Master' ? 'bg-green-600 dark:bg-[#00A884] border-green-600 dark:border-[#00A884] text-white dark:text-black' : 'bg-neutral-50 dark:bg-neutral-950 border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-600'
                        }`}
                      >
                        Master
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNewRole('Usuário')}
                      className={`py-3 rounded-xl border text-sm font-bold transition-all ${
                        newRole === 'Usuário' ? 'bg-green-600 dark:bg-[#00A884] border-green-600 dark:border-[#00A884] text-white dark:text-black' : 'bg-neutral-50 dark:bg-neutral-950 border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-600'
                      } ${currentUser?.role !== 'AdminWaplay' ? 'col-span-2' : ''}`}
                    >
                      Usuário
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-green-600 dark:bg-[#00A884] text-white dark:text-black font-bold rounded-xl hover:bg-green-700 dark:hover:bg-[#00A884]/90 transition-all mt-4"
                >
                  Criar Usuário
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditModalOpen && editTarget && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#202C33] border border-neutral-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-neutral-100 dark:border-white/5 flex items-center justify-between">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Editar Usuário: {editTarget.username}</h2>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditTarget(null);
                  }}
                  className="p-2 text-neutral-400 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editTarget.username) {
                    showToast('Nome de usuário é obrigatório.', 'error');
                    return;
                  }
                  const ok = await updateUserCredentials(editTarget.username, editTarget.username, editTarget.password);
                  if (ok) {
                    setIsEditModalOpen(false);
                    setEditTarget(null);
                    await loadUsers();
                  }
                }}
                className="p-6 space-y-5"
              >
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">Nome de Usuário</label>
                  <input
                    type="text"
                    required
                    value={editTarget?.username || ''}
                    onChange={(e) => setEditTarget({ ...editTarget, username: e.target.value })}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                    placeholder="Nome de usuário"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Nova Senha (opcional)</label>
                  <input
                    type="password"
                    value={editTarget?.password || ''}
                    onChange={(e) => setEditTarget({ ...editTarget, password: e.target.value })}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                    placeholder="Deixe em branco para manter a atual"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-green-600 dark:bg-[#00A884] text-white dark:text-black font-bold rounded-xl hover:bg-green-700 dark:hover:bg-[#00A884]/90 transition-all mt-4"
                >
                  Salvar Alterações
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Message Modal */}
      <AnimatePresence>
        {isMessageModalOpen && messageTarget && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#202C33] border border-neutral-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-neutral-100 dark:border-white/5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Enviar Mensagem</h2>
                  <p className="text-sm text-neutral-500 dark:text-neutral-600 mt-1">Para: {messageTarget}</p>
                </div>
                <button
                  onClick={() => {
                    setIsMessageModalOpen(false);
                    setMessageTarget(null);
                    setMessageTitle('');
                    setMessageContent('');
                  }}
                  className="p-2 text-neutral-400 dark:text-neutral-600 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!messageTitle || !messageContent) {
                    showToast('Preencha todos os campos.', 'error');
                    return;
                  }
                  sendNotification(messageTarget, messageTitle, messageContent);
                  setIsMessageModalOpen(false);
                  setMessageTarget(null);
                  setMessageTitle('');
                  setMessageContent('');
                }}
                className="p-6 space-y-5"
              >
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Título</label>
                  <input
                    type="text"
                    required
                    value={messageTitle}
                    onChange={(e) => setMessageTitle(e.target.value)}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50"
                    placeholder="Título da mensagem"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 dark:text-neutral-600 uppercase tracking-wider">Mensagem</label>
                  <textarea
                    required
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 text-neutral-900 dark:text-white outline-none focus:border-green-500/50 min-h-[120px] resize-none"
                    placeholder="Digite sua mensagem aqui..."
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-green-600 dark:bg-[#00A884] text-white dark:text-black font-bold rounded-xl hover:bg-green-700 dark:hover:bg-[#00A884]/90 transition-all mt-4"
                >
                  Enviar Mensagem
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
