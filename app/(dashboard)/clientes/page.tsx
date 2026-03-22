'use client';

import { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Plus, Pencil, Trash2, X, Filter, RefreshCw, Archive, ArchiveRestore, CheckSquare, MessageCircle } from 'lucide-react';
import { Header } from '@/components/Header';
import Image from 'next/image';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { supabase } from '@/lib/supabase';

function getClientStatus(expiresAt: string | null) {
  if (!expiresAt) {
    return {
      statusText: 'Inativo',
      badgeClass: 'bg-white/5 text-slate-400',
      dotClass: 'bg-slate-500',
      expireText: '-',
      expireColor: 'text-slate-600',
      formattedDate: '-'
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expDate = new Date(expiresAt);
  expDate.setHours(0, 0, 0, 0);

  const diffTime = expDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const formatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const formattedDate = formatter.format(expDate);

  if (diffDays < 0) {
    return {
      statusText: 'Vencido',
      badgeClass: 'bg-red-900/20 text-red-400',
      dotClass: 'bg-red-500',
      expireText: `Venceu há ${Math.abs(diffDays)} dias`,
      expireColor: 'text-red-500',
      formattedDate
    };
  } else if (diffDays <= 3) {
    return {
      statusText: 'Expirando',
      badgeClass: 'bg-amber-900/20 text-amber-400',
      dotClass: 'bg-amber-500',
      expireText: diffDays === 0 ? 'Vence hoje' : `Vence em ${diffDays} dia${diffDays > 1 ? 's' : ''}`,
      expireColor: 'text-amber-500',
      formattedDate
    };
  } else {
    return {
      statusText: 'Ativo',
      badgeClass: 'bg-green-900/20 text-green-400',
      dotClass: 'bg-green-500',
      expireText: `Vence em ${diffDays} dias`,
      expireColor: 'text-slate-500',
      formattedDate
    };
  }
}

function getLocalDateString(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calculateExpirationDate(startDateStr: string, planName: string, plans: any[]) {
  if (!startDateStr) return '';
  const [year, month, day] = startDateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0);
  
  const plan = plans.find(p => p.name === planName);
  const duration = plan ? plan.duration : planName;

  if (duration.includes('Personalizado')) {
    const daysMatch = duration.match(/\((\d+)\s*dias?\)/i);
    if (daysMatch) date.setDate(date.getDate() + parseInt(daysMatch[1]));
    else date.setMonth(date.getMonth() + 1); // fallback
  } else {
    let monthsToAdd = 1;
    if (duration.includes('Bimestral')) monthsToAdd = 2;
    else if (duration.includes('Trimestral')) monthsToAdd = 3;
    else if (duration.includes('Semestral')) monthsToAdd = 6;
    else if (duration.includes('Anual')) monthsToAdd = 12;

    date.setMonth(date.getMonth() + monthsToAdd);
  }
  
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function ClientesContent() {
  const { clients, setClients, products, apps, plans, consumeCredits, refundClientCredits, showToast, whatsappTemplates, pixKey, user } = useGlobalContext();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);

  const [showArchived, setShowArchived] = useState(() => {
    return searchParams.get('archived') === 'true';
  });

  const [statusFilter, setStatusFilter] = useState(() => {
    return searchParams.get('status') || '';
  });

  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSendWhatsAppModalOpen, setIsSendWhatsAppModalOpen] = useState(false);
  const [clientForWhatsApp, setClientForWhatsApp] = useState<any>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [editingClient, setEditingClient] = useState<any>(null);
  const [renewingClient, setRenewingClient] = useState<any>(null);
  const [clientToDelete, setClientToDelete] = useState<number | null>(null);
  const [isBulkDelete, setIsBulkDelete] = useState(false);
  const [renewPlan, setRenewPlan] = useState('');
  const [isRefundChecked, setIsRefundChecked] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedClients, setSelectedClients] = useState<number[]>([]);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [filterApp, setFilterApp] = useState('');
  const [filterPlan, setFilterPlan] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => {
    const status = searchParams.get('status');
    if (status === 'vencido') return 'Vencido';
    if (status === 'ativo') return 'Ativo';
    return '';
  });
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  
  const router = useRouter();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const archivedParam = searchParams.get('archived');
    if (archivedParam !== null) {
      setShowArchived(archivedParam === 'true');
    }
    const statusParam = searchParams.get('status');
    if (statusParam !== null) {
      setStatusFilter(statusParam);
      if (statusParam === 'vencido') {
        setFilterStatus('Vencido');
      } else if (statusParam === 'ativo') {
        setFilterStatus('Ativo');
      }
    }
  }, [searchParams]);
  
  const [newClient, setNewClient] = useState(() => {
    const start = getLocalDateString();
    return {
      name: '',
      email: '',
      whatsapp: '',
      productId: '',
      app: apps[0]?.name || '',
      user: '',
      plan: 'Mensal (30 dias)',
      startDate: start,
      expiresAt: calculateExpirationDate(start, 'Mensal (30 dias)', plans),
      isArchived: false,
    };
  });

  const filteredClients = useMemo(() => {
    const filtered = clients.filter(client => {
      // If showing archived, ONLY show archived.
      // If showing active, ONLY show active.
      if (showArchived) {
        if (!client.isArchived) return false;
      } else {
        if (client.isArchived) return false;
      }

      const matchesSearch = searchTerm === '' || 
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const product = products.find(p => p.id === client.productId);
      const matchesProduct = filterProduct === '' || (product && product.name === filterProduct);
      const matchesApp = filterApp === '' || client.app === filterApp;
      const matchesPlan = filterPlan === '' || client.plan === filterPlan;
      
      const statusObj = getClientStatus(client.expiresAt);
      const matchesStatus = filterStatus === '' || statusObj.statusText === filterStatus;
      const matchesVencido = statusFilter !== 'vencido' || statusObj.statusText === 'Vencido';

      const matchesStartDate = filterStartDate === '' || client.startDate.startsWith(filterStartDate);
      const matchesEndDate = filterEndDate === '' || client.expiresAt.startsWith(filterEndDate);

      return matchesSearch && matchesProduct && matchesApp && matchesPlan && matchesStatus && matchesVencido && matchesStartDate && matchesEndDate;
    });

    return filtered.sort((a, b) => {
      if (sortOrder) {
        const nameA = a.name.toLowerCase();
        const nameB = b.name.toLowerCase();
        if (sortOrder === 'asc') return nameA.localeCompare(nameB);
        return nameB.localeCompare(nameA);
      }
      if (!a.expiresAt) return 1;
      if (!b.expiresAt) return -1;
      return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
    });
  }, [clients, searchTerm, filterProduct, filterApp, filterPlan, filterStatus, statusFilter, filterStartDate, filterEndDate, products, showArchived, sortOrder]);

  const totalItems = filteredClients.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const currentClients = filteredClients.slice(startIndex, endIndex);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { supabase } = await import('@/lib/supabase');
    const { data: inserted, error } = await supabase.from('clients').insert({
      owner_username: user?.username,
      name: newClient.name,
      email: newClient.email,
      whatsapp: newClient.whatsapp,
      avatar: `https://i.pravatar.cc/150?u=${Date.now()}`,
      product_id: newClient.productId,
      app: newClient.app,
      user: newClient.user,
      plan: newClient.plan,
      start_date: new Date(newClient.startDate + 'T12:00:00').toISOString(),
      expires_at: new Date(newClient.expiresAt + 'T12:00:00').toISOString(),
      is_archived: false,
    }).select().single();

    if (error || !inserted) {
      showToast('Erro ao adicionar cliente.', 'error');
      return;
    }

    const clientToAdd = {
      id: inserted.id as number,
      name: inserted.name,
      email: inserted.email,
      whatsapp: inserted.whatsapp,
      avatar: inserted.avatar,
      productId: inserted.product_id,
      app: inserted.app,
      user: inserted.user,
      plan: inserted.plan,
      startDate: inserted.start_date,
      expiresAt: inserted.expires_at,
      isArchived: inserted.is_archived,
    };

    setClients([clientToAdd, ...clients]);
    consumeCredits(newClient.productId, newClient.plan, newClient.name);
    
    setIsAddModalOpen(false);
    showToast('Cliente adicionado com sucesso', 'success');
    
    setClientForWhatsApp(clientToAdd);
    setIsSendWhatsAppModalOpen(true);
    
    const start = getLocalDateString();
    const initialPlan = plans.length > 0 ? plans[0].name : '';
    const initialApp = apps.length > 0 ? apps[0].name : '';
    setNewClient({
      name: '',
      email: '',
      whatsapp: '',
      productId: products[0]?.id || '',
      app: initialApp,
      user: '',
      plan: initialPlan,
      startDate: start,
      expiresAt: calculateExpirationDate(start, initialPlan, plans),
      isArchived: false,
    });
  };


  const handleEditClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;

    

    const { error } = await supabase.from('clients').update({
      name: editingClient.name,
      email: editingClient.email,
      whatsapp: editingClient.whatsapp,
      product_id: editingClient.productId,
      app: editingClient.app,
      user: editingClient.user,
      plan: editingClient.plan,
      start_date: new Date(editingClient.startDate + 'T12:00:00').toISOString(),
      expires_at: new Date(editingClient.expiresAt + 'T12:00:00').toISOString(),
    }).eq('id', editingClient.id).eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao atualizar cliente.', 'error');
      return;
    }

    const updatedClients = clients.map(c => {
      if (c.id === editingClient.id) {
        return {
          ...c,
          name: editingClient.name,
          email: editingClient.email,
          whatsapp: editingClient.whatsapp,
          productId: editingClient.productId,
          app: editingClient.app,
          user: editingClient.user,
          plan: editingClient.plan,
          startDate: new Date(editingClient.startDate + 'T12:00:00').toISOString(),
          expiresAt: new Date(editingClient.expiresAt + 'T12:00:00').toISOString(),
        };
      }
      return c;
    });

    setClients(updatedClients);
    setIsEditModalOpen(false);
    setEditingClient(null);
    showToast('Cliente atualizado com sucesso', 'success');
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewingClient) return;

    const todayStr = getLocalDateString();
    const expiresAtStr = renewingClient.expiresAt ? getLocalDateString(new Date(renewingClient.expiresAt)) : '';
    
    const isExpired = !expiresAtStr || expiresAtStr < todayStr;
    const baseDate = isExpired ? todayStr : expiresAtStr;
    
    const newExpiresAt = calculateExpirationDate(baseDate, renewPlan, plans);
    const newStartDate = isExpired ? new Date(todayStr + 'T12:00:00').toISOString() : renewingClient.startDate;
    const computedExpiresAt = new Date(newExpiresAt + 'T12:00:00').toISOString();

    

    const { error } = await supabase.from('clients').update({
      plan: renewPlan,
      start_date: newStartDate,
      expires_at: computedExpiresAt
    }).eq('id', renewingClient.id).eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao renovar plano', 'error');
      return;
    }

    const updatedClients = clients.map(c => {
      if (c.id === renewingClient.id) {
        return {
          ...c,
          plan: renewPlan,
          startDate: newStartDate,
          expiresAt: computedExpiresAt,
        };
      }
      return c;
    });

    setClients(updatedClients);
    consumeCredits(renewingClient.productId, renewPlan, renewingClient.name, true);
    setIsRenewModalOpen(false);
    setRenewingClient(null);
    showToast('Plano renovado com sucesso', 'success');
    
    const client = updatedClients.find(c => c.id === renewingClient.id);
    if (client) {
      setClientForWhatsApp(client);
      setIsSendWhatsAppModalOpen(true);
    }
  };

  const handleToggleArchive = async (id: number) => {
    const client = clients.find(c => c.id === id);
    if (!client) return;
    
    

    const newArchiveState = !client.isArchived;

    const { error } = await supabase.from('clients')
      .update({ is_archived: newArchiveState })
      .eq('id', id)
      .eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao arquivar/desarquivar cliente', 'error');
      return;
    }

    setClients(clients.map(c => c.id === id ? { ...c, isArchived: newArchiveState } : c));
    setSelectedClients(selectedClients.filter(selectedId => selectedId !== id));
    showToast(newArchiveState ? 'Cliente arquivado com sucesso' : 'Cliente desarquivado com sucesso', 'success');
  };

  const handleDeleteClient = (id: number) => {
    setClientToDelete(id);
    setIsBulkDelete(false);
    setIsDeleteModalOpen(true);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedClients(currentClients.map(c => c.id));
    } else {
      setSelectedClients([]);
    }
  };

  const handleSelectClient = (id: number) => {
    if (selectedClients.includes(id)) {
      setSelectedClients(selectedClients.filter(selectedId => selectedId !== id));
    } else {
      setSelectedClients([...selectedClients, id]);
    }
  };

  const handleBulkArchive = async () => {
    
    const { error } = await supabase.from('clients')
      .update({ is_archived: true })
      .in('id', selectedClients)
      .eq('owner_username', user?.username);
    if (error) {
      showToast('Erro ao arquivar clientes', 'error');
      return;
    }
    setClients(clients.map(c => selectedClients.includes(c.id) ? { ...c, isArchived: true } : c));
    setSelectedClients([]);
    showToast('Clientes arquivados com sucesso', 'success');
  };

  const handleBulkUnarchive = async () => {
    
    const { error } = await supabase.from('clients')
      .update({ is_archived: false })
      .in('id', selectedClients)
      .eq('owner_username', user?.username);
    if (error) {
      showToast('Erro ao desarquivar clientes', 'error');
      return;
    }
    setClients(clients.map(c => selectedClients.includes(c.id) ? { ...c, isArchived: false } : c));
    setSelectedClients([]);
    showToast('Clientes desarquivados com sucesso', 'success');
  };

  const handleBulkDelete = () => {
    setIsBulkDelete(true);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    const clientsToDelete = isBulkDelete 
      ? clients.filter(c => selectedClients.includes(c.id))
      : clients.filter(c => c.id === clientToDelete);

    if (isRefundChecked && clientsToDelete.length > 0) {
      for (const c of clientsToDelete) {
         await refundClientCredits(c);
      }
    }

    if (isBulkDelete && selectedClients.length > 0) {
      const { error } = await supabase.from('clients')
        .delete()
        .in('id', selectedClients)
        .eq('owner_username', user?.username);
      
      if (error) {
        showToast('Erro ao excluir clientes', 'error');
        return;
      }
      setClients(clients.filter(c => !selectedClients.includes(c.id)));
      setSelectedClients([]);
      showToast('Clientes excluídos com sucesso', 'success');
    } else if (clientToDelete !== null) {
      const { error } = await supabase.from('clients')
        .delete()
        .eq('id', clientToDelete)
        .eq('owner_username', user?.username);

      if (error) {
        showToast('Erro ao excluir cliente', 'error');
        return;
      }
      setClients(clients.filter(c => c.id !== clientToDelete));
      setSelectedClients(selectedClients.filter(selectedId => selectedId !== clientToDelete));
      showToast('Cliente excluído com sucesso', 'success');
    }
    setIsDeleteModalOpen(false);
    setClientToDelete(null);
    setIsRefundChecked(false);
  };

  return (
    <>
      <Header title="Clientes" />

      <div className="flex-1 overflow-y-auto p-8">
        {/* ActionHeader */}
        <section className="mb-8 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold leading-7 text-neutral-900 dark:text-white sm:text-3xl sm:truncate">
              Gestão de Clientes
            </h1>
            <p className="mt-1 text-sm text-neutral-700">
              Gerencie seus clientes, serviços de streaming e atribuições de contas.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
            {/* Search Input */}
            <div className="relative rounded-md shadow-sm w-full sm:w-auto sm:min-w-[300px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-neutral-500" />
              </div>
              <input
                type="text"
                name="search"
                id="search-clients"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:ring-green-500 focus:border-green-500 block w-full pl-10 sm:text-sm rounded-md py-2.5"
                placeholder="Buscar por nome, usuário ou email..."
              />
            </div>
            {/* Filter Button */}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center justify-center w-full sm:w-auto px-4 py-2.5 border rounded-md shadow-sm text-sm font-medium transition-colors ${showFilters ? 'bg-white/10 border-white/20 text-white' : 'border-neutral-200 dark:border-white/10 text-neutral-800 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5'}`}
            >
              <Filter className="-ml-1 mr-2 h-5 w-5" />
              Filtros
            </button>
            
            {/* View Archived Button */}
            <button
              type="button"
              onClick={() => {
                setShowArchived(!showArchived);
                setSelectedClients([]);
              }}
              className={`inline-flex items-center justify-center p-2.5 border rounded-md shadow-sm transition-colors ${showArchived ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 'border-neutral-200 dark:border-white/10 text-neutral-800 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5'}`}
              title={showArchived ? 'Ver Ativos' : 'Ver Arquivados'}
            >
              {showArchived ? <ArchiveRestore className="h-5 w-5" /> : <Archive className="h-5 w-5" />}
            </button>

            {/* Bulk Actions (Visible when items selected) */}
            {selectedClients.length > 0 && (
              <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                {!showArchived ? (
                  <button
                    type="button"
                    onClick={handleBulkArchive}
                    className="inline-flex items-center justify-center p-2.5 border border-white/10 rounded-md shadow-sm text-slate-300 bg-neutral-800 hover:bg-white/5 transition-colors"
                    title="Arquivar Selecionados"
                  >
                    <Archive className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleBulkUnarchive}
                    className="inline-flex items-center justify-center p-2.5 border border-white/10 rounded-md shadow-sm text-slate-300 bg-neutral-800 hover:bg-white/5 transition-colors"
                    title="Desarquivar Selecionados"
                  >
                    <ArchiveRestore className="h-5 w-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="inline-flex items-center justify-center p-2.5 border border-red-500/20 rounded-md shadow-sm text-red-600 bg-red-500/10 hover:bg-red-500/20 transition-colors"
                  title="Excluir Selecionados"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Add Button */}
            <button
              type="button"
              onClick={() => {
                const start = getLocalDateString();
                const initialPlan = plans.length > 0 ? plans[0].name : '';
                const initialApp = apps.length > 0 ? apps[0].name : '';
                const initialProduct = products.length > 0 ? products[0].id : '';
                setNewClient({
                  name: '',
                  email: '',
                  whatsapp: '',
                  productId: initialProduct,
                  app: initialApp,
                  user: '',
                  plan: initialPlan,
                  startDate: start,
                  expiresAt: calculateExpirationDate(start, initialPlan, plans),
                  isArchived: false,
                });
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2.5 border border-transparent rounded-md shadow-sm text-sm font-bold text-black bg-green-500 hover:bg-green-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-green-500 transition-colors"
            >
              <Plus className="-ml-1 mr-2 h-5 w-5" />
              Novo Cliente
            </button>
          </div>
        </section>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <section className="mb-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Produto</label>
                <select 
                  value={filterProduct}
                  onChange={(e) => setFilterProduct(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">Todos</option>
                  {products.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Aplicativo</label>
                <select 
                  value={filterApp}
                  onChange={(e) => setFilterApp(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">Todos</option>
                  {apps.map(a => (
                    <option key={a.id} value={a.name}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Plano</label>
                <select 
                  value={filterPlan}
                  onChange={(e) => setFilterPlan(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">Todos</option>
                  {[...plans].sort((a, b) => a.name.localeCompare(b.name)).map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Status</label>
                <select 
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">Todos</option>
                  <option value="Ativo">Ativo</option>
                  <option value="Expirando">Expirando</option>
                  <option value="Vencido">Vencido</option>
                  <option value="Inativo">Inativo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Data Início</label>
                <input 
                  type="date" 
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:light] dark:[color-scheme:dark]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-400 mb-1">Data Vencimento</label>
                <input 
                  type="date" 
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-md px-3 py-2 text-sm text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:light] dark:[color-scheme:dark]"
                />
              </div>
            </div>
            
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterProduct('');
                  setFilterApp('');
                  setFilterPlan('');
                  setFilterStatus('');
                  setFilterStartDate('');
                  setFilterEndDate('');
                  setStatusFilter('');
                  router.push('/clientes');
                }}
                className="text-sm text-neutral-700 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Limpar Filtros
              </button>
            </div>
          </section>
        )}

        {/* ClientTable */}
        <section className="bg-white dark:bg-neutral-900 shadow-xl border border-neutral-200 dark:border-white/10 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-neutral-200 dark:divide-white/10">
              <thead className="bg-neutral-50 dark:bg-white/5">
                <tr>
                  <th scope="col" className="px-6 py-4 text-left w-12">
                    <input 
                      type="checkbox" 
                      className="rounded border-neutral-300 dark:border-white/20 bg-white dark:bg-neutral-800 text-green-500 focus:ring-green-500 focus:ring-offset-white dark:focus:ring-offset-neutral-900"
                      checked={currentClients.length > 0 && selectedClients.length === currentClients.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider w-12"
                  >
                    #
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider cursor-pointer hover:text-neutral-900 dark:hover:text-white"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  >
                    Nome {sortOrder === 'asc' ? '▲' : sortOrder === 'desc' ? '▼' : ''}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Produto
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Aplicativo
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Usuário
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Planos
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Data Início
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Vencimento
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-right text-xs font-semibold text-neutral-700 dark:text-neutral-400 uppercase tracking-wider"
                  >
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-white/10">
                {currentClients.map((client, index) => {
                  const status = getClientStatus(client.expiresAt);
                  const product = products.find(p => p.id === client.productId) || { name: 'Desconhecido', initial: '?', color: 'bg-slate-600' };
                  return (
                    <tr key={client.id} className={`hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors ${selectedClients.includes(client.id) ? 'bg-neutral-50 dark:bg-white/5' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input 
                          type="checkbox" 
                          className="rounded border-neutral-300 dark:border-white/20 bg-white dark:bg-neutral-800 text-green-500 focus:ring-green-500 focus:ring-offset-white dark:focus:ring-offset-neutral-900"
                          checked={selectedClients.includes(client.id)}
                          onChange={() => handleSelectClient(client.id)}
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-700 dark:text-neutral-400 font-medium">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <div className="text-sm font-medium text-neutral-900 dark:text-white">
                            {client.name}
                          </div>
                          <div className="text-sm text-neutral-700 dark:text-neutral-400">
                            {client.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded ${product.color} flex items-center justify-center text-[10px] text-white font-bold`}>
                            {product.initial}
                          </div>
                          <span className="text-sm text-neutral-800 dark:text-neutral-300 font-medium">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-neutral-700 dark:text-neutral-300 font-medium">
                          {client.app}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-neutral-700 dark:text-neutral-300">
                          {client.user}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-white/10 text-neutral-800 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
                          {client.plan}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-neutral-700 dark:text-neutral-300">
                          {mounted ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(client.startDate)) : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-neutral-800 dark:text-neutral-300">{mounted ? status.formattedDate : ''}</div>
                        <div className={`text-xs font-medium ${status.expireColor}`}>
                          {mounted ? status.expireText : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${mounted ? status.badgeClass : 'bg-white/5 text-slate-400'}`}>
                          <span className={`w-1.5 h-1.5 mr-1.5 rounded-full ${mounted ? status.dotClass : 'bg-slate-500'}`}></span>
                          {mounted ? status.statusText : 'Carregando...'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-1">
                          <div className="relative group">
                            <button 
                              onClick={() => {
                                setRenewingClient(client);
                                setRenewPlan(client.plan);
                                setIsRenewModalOpen(true);
                              }}
                              className="text-blue-500 hover:text-blue-400 p-2 rounded hover:bg-blue-500/10 transition-colors" 
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-neutral-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10">
                              Renovar
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
                            </div>
                          </div>

                          <div className="relative group">
                            <button 
                              onClick={() => {
                                if (client.whatsapp.replace(/\D/g, '')) {
                                  setClientForWhatsApp(client);
                                  setIsSendWhatsAppModalOpen(true);
                                } else {
                                  showToast('Número de WhatsApp não cadastrado para este cliente.', 'error');
                                }
                              }}
                              className="text-green-500 hover:text-green-400 p-2 rounded hover:bg-green-500/10 transition-colors" 
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-neutral-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10">
                              Enviar WhatsApp
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
                            </div>
                          </div>

                          <div className="relative group">
                            <button 
                              onClick={() => {
                                setEditingClient({
                                  ...client,
                                  startDate: client.startDate ? getLocalDateString(new Date(client.startDate)) : '',
                                  expiresAt: client.expiresAt ? getLocalDateString(new Date(client.expiresAt)) : ''
                                });
                                setIsEditModalOpen(true);
                              }}
                              className="text-blue-500 hover:text-blue-400 p-2 rounded hover:bg-blue-500/10 transition-colors" 
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-neutral-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10">
                              Editar
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
                            </div>
                          </div>

                          <div className="relative group">
                            <button 
                              onClick={() => handleToggleArchive(client.id)}
                              className="text-slate-500 hover:text-amber-500 p-2 rounded hover:bg-amber-500/10 transition-colors" 
                            >
                              {client.isArchived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-neutral-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10">
                              {client.isArchived ? "Desarquivar" : "Arquivar"}
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
                            </div>
                          </div>

                          <div className="relative group">
                            <button 
                              onClick={() => handleDeleteClient(client.id)}
                              className="text-slate-500 hover:text-red-500 p-2 rounded hover:bg-red-500/10 transition-colors" 
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-neutral-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10">
                              Excluir
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Pagination Footer */}
          <footer className="bg-neutral-900 px-6 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="text-sm text-slate-500">
                Exibindo <span className="font-medium text-white">{totalItems === 0 ? 0 : startIndex + 1}</span> a{' '}
                <span className="font-medium text-white">{endIndex}</span> de{' '}
                <span className="font-medium text-white">{totalItems}</span> clientes
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="per-page" className="text-sm text-slate-500 hidden sm:block">
                  Itens por página:
                </label>
                <select
                  id="per-page"
                  value={itemsPerPage}
                  onChange={handleItemsPerPageChange}
                  className="bg-neutral-800 border border-white/10 text-white text-sm rounded focus:ring-green-500 focus:border-green-500 block p-1 outline-none"
                >
                  <option value={10}>10</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-white/10 rounded text-sm font-medium text-slate-400 hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Anterior
              </button>
              <div className="hidden sm:flex items-center px-2 text-sm text-slate-400">
                Página {currentPage} de {totalPages || 1}
              </div>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages || totalPages === 0}
                className="px-3 py-1 border border-white/10 rounded text-sm font-medium text-slate-400 hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Próximo
              </button>
            </div>
          </footer>
        </section>
      </div>

      {/* Edit Client Modal */}
      {isEditModalOpen && editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Editar Cliente</h3>
              <button 
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingClient(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditClientSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Nome</label>
                <input 
                  type="text" 
                  required
                  value={editingClient.name}
                  onChange={(e) => setEditingClient({...editingClient, name: e.target.value})}
                  className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Email (Opcional)</label>
                  <input 
                    type="email" 
                    value={editingClient.email}
                    onChange={(e) => setEditingClient({...editingClient, email: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">WhatsApp</label>
                  <input 
                    type="text" 
                    value={editingClient.whatsapp || ''}
                    onChange={(e) => setEditingClient({...editingClient, whatsapp: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Produto</label>
                  <select 
                    value={editingClient.productId}
                    onChange={(e) => setEditingClient({...editingClient, productId: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...products].sort((a, b) => a.name.localeCompare(b.name)).map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Aplicativo</label>
                  <select 
                    value={editingClient.app}
                    onChange={(e) => setEditingClient({...editingClient, app: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...apps].sort((a, b) => a.name.localeCompare(b.name)).map(a => (
                      <option key={a.id} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Plano</label>
                  <select 
                    value={editingClient.plan}
                    onChange={(e) => {
                      const plan = e.target.value;
                      const expires = calculateExpirationDate(editingClient.startDate, plan, plans);
                      setEditingClient({...editingClient, plan, expiresAt: expires});
                    }}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...plans].sort((a, b) => a.name.localeCompare(b.name)).map(p => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Usuário / Tela</label>
                  <input 
                    type="text" 
                    required
                    value={editingClient.user}
                    onChange={(e) => setEditingClient({...editingClient, user: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Data de Início</label>
                  <input 
                    type="date" 
                    required
                    value={editingClient.startDate}
                    onChange={(e) => {
                      const startDate = e.target.value;
                      const expires = calculateExpirationDate(startDate, editingClient.plan, plans);
                      setEditingClient({...editingClient, startDate, expiresAt: expires});
                    }}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Data de Vencimento</label>
                  <input 
                    type="date" 
                    required
                    value={editingClient.expiresAt}
                    onChange={(e) => setEditingClient({...editingClient, expiresAt: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingClient(null);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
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

      {/* Add Client Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Novo Cliente</h3>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddClient} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Nome</label>
                <input 
                  type="text" 
                  required
                  value={newClient.name}
                  onChange={(e) => setNewClient({...newClient, name: e.target.value})}
                  className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  placeholder="Nome do cliente"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Email (Opcional)</label>
                  <input 
                    type="email" 
                    value={newClient.email}
                    onChange={(e) => setNewClient({...newClient, email: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    placeholder="cliente@exemplo.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">WhatsApp</label>
                  <input 
                    type="text" 
                    value={newClient.whatsapp}
                    onChange={(e) => setNewClient({...newClient, whatsapp: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Produto</label>
                  <select 
                    value={newClient.productId}
                    onChange={(e) => setNewClient({...newClient, productId: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...products].sort((a, b) => a.name.localeCompare(b.name)).map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Aplicativo</label>
                  <select 
                    value={newClient.app}
                    onChange={(e) => setNewClient({...newClient, app: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...apps].sort((a, b) => a.name.localeCompare(b.name)).map(a => (
                      <option key={a.id} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Plano</label>
                  <select 
                    value={newClient.plan}
                    onChange={(e) => {
                      const plan = e.target.value;
                      const expires = calculateExpirationDate(newClient.startDate, plan, plans);
                      setNewClient({...newClient, plan, expiresAt: expires});
                    }}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    {[...plans].sort((a, b) => a.name.localeCompare(b.name)).map(p => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Usuário / Tela</label>
                  <input 
                    type="text" 
                    required
                    value={newClient.user}
                    onChange={(e) => setNewClient({...newClient, user: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    placeholder="Ex: Tela 1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Data de Início</label>
                  <input 
                    type="date" 
                    required
                    value={newClient.startDate}
                    onChange={(e) => {
                      const startDate = e.target.value;
                      const expires = calculateExpirationDate(startDate, newClient.plan, plans);
                      setNewClient({...newClient, startDate, expiresAt: expires});
                    }}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Data de Vencimento</label>
                  <input 
                    type="date" 
                    required
                    value={newClient.expiresAt}
                    onChange={(e) => setNewClient({...newClient, expiresAt: e.target.value})}
                    className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-black hover:bg-green-400 transition-colors"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Renew Client Modal */}
      {isRenewModalOpen && renewingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Renovar Cliente</h3>
              <button 
                onClick={() => {
                  setIsRenewModalOpen(false);
                  setRenewingClient(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleRenewSubmit} className="p-6 space-y-4">
              <div className="bg-white/5 p-4 rounded-lg border border-white/10 mb-4">
                <p className="text-sm text-slate-400 mb-1">Cliente</p>
                <p className="text-base font-medium text-white">{renewingClient.name}</p>
                <p className="text-sm text-slate-500">{renewingClient.user}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Plano de Renovação</label>
                <select 
                  value={renewPlan}
                  onChange={(e) => setRenewPlan(e.target.value)}
                  className="w-full bg-neutral-800 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  {plans.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-400">
                  O plano padrão é o contratado atualmente. Altere se desejar renovar com outro plano.
                </p>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    setIsRenewModalOpen(false);
                    setRenewingClient(null);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-500 text-white hover:bg-blue-400 transition-colors"
                >
                  Confirmar Renovação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send WhatsApp Modal */}
      {isSendWhatsAppModalOpen && clientForWhatsApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Enviar WhatsApp</h3>
              <button 
                onClick={() => setIsSendWhatsAppModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-300 mb-2">Selecione o Template</label>
                <select 
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full bg-neutral-800 border border-white/10 rounded-lg p-2.5 text-white"
                >
                  <option value="">Selecione um template...</option>
                  {whatsappTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              {selectedTemplateId && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Prévia da Mensagem</label>
                  <div className="bg-neutral-800 p-4 rounded-lg border border-white/5">
                    <p className="text-sm text-slate-300 whitespace-pre-wrap">
                      {(() => {
                        const template = whatsappTemplates.find(t => t.id === selectedTemplateId);
                        if (!template) return '';
                        const currentPixKey = pixKey || '';
                        return template.content
                          .replace(/{nome}/g, clientForWhatsApp.name)
                          .replace(/{plano}/g, clientForWhatsApp.plan)
                          .replace(/{vencimento}/g, new Date(clientForWhatsApp.expiresAt).toLocaleDateString())
                          .replace(/{app}/g, clientForWhatsApp.app || 'App')
                          .replace(/{pix}/g, pixKey || 'Chave PIX não configurada');
                      })()}
                    </p>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-500 italic">
                    * Para editar os templates, acesse a página de <button onClick={() => router.push('/whatsapp')} className="text-blue-400 hover:underline">WhatsApp</button>.
                  </p>
                </div>
              )}

              <div className="flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsSendWhatsAppModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  disabled={!selectedTemplateId}
                  onClick={() => {
                    const template = whatsappTemplates.find(t => t.id === selectedTemplateId);
                    if (template) {
                      const message = template.content
                        .replace(/{nome}/g, clientForWhatsApp.name)
                        .replace(/{plano}/g, clientForWhatsApp.plan)
                        .replace(/{vencimento}/g, new Date(clientForWhatsApp.expiresAt).toLocaleDateString())
                        .replace(/{app}/g, clientForWhatsApp.app || 'App')
                        .replace(/{pix}/g, pixKey || 'Chave PIX não configurada');
                      
                      window.open(`https://wa.me/${clientForWhatsApp.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
                      setIsSendWhatsAppModalOpen(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-500 transition-colors disabled:opacity-50"
                >
                  Enviar WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Confirmar Exclusão</h3>
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setClientToDelete(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-slate-300 mb-6">
                {isBulkDelete 
                  ? `Tem certeza que deseja excluir ${selectedClients.length} cliente(s)? Esta ação não pode ser desfeita.`
                  : 'Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita.'}
              </p>

              <div className="mb-6 flex items-start gap-3 bg-neutral-800/50 p-4 rounded-lg border border-white/5">
                <input 
                  type="checkbox" 
                  id="refund-credits"
                  checked={isRefundChecked}
                  onChange={(e) => setIsRefundChecked(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-white/10 bg-neutral-800 text-red-500 focus:ring-red-500 focus:ring-offset-neutral-900"
                />
                <label htmlFor="refund-credits" className="text-sm text-slate-300 cursor-pointer select-none">
                  <span className="block font-medium text-white mb-0.5">Devolver crédito e estornar financeiro</span>
                  Ao marcar esta opção, os créditos listados do plano retornarão ao estoque original e todas as entradas/saídas vinculadas serão apagadas do relatório.
                </label>
              </div>

              <div className="flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setClientToDelete(null);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={confirmDelete}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500 text-white hover:bg-red-400 transition-colors"
                >
                  Excluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function ClientesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white">Carregando clientes...</div>}>
      <ClientesContent />
    </Suspense>
  );
}
