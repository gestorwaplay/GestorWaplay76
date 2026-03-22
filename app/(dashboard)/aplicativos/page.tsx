'use client';

import { useState } from 'react';
import { Plus, AppWindow, X, Pencil, Trash2 } from 'lucide-react';
import { useGlobalContext, App } from '@/contexts/GlobalContext';
import { Header } from '@/components/Header';
import { supabase } from '@/lib/supabase';

export default function AplicativosPage() {
  const { apps, setApps, clients, showToast, user } = useGlobalContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [appToDelete, setAppToDelete] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState<App | null>(null);
  const [newAppName, setNewAppName] = useState('');

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingApp) {
      const { error } = await supabase.from('apps').update({
        name: newAppName
      }).eq('id', editingApp.id).eq('owner_username', user?.username);

      if (error) {
        showToast('Erro ao atualizar aplicativo', 'error');
        return;
      }

      setApps(apps.map(a => a.id === editingApp.id ? { ...a, name: newAppName } : a));
      showToast('Aplicativo atualizado com sucesso', 'success');
    } else {
      const appToAdd: App = {
        id: crypto.randomUUID(),
        name: newAppName,
      };

      const { error } = await supabase.from('apps').insert({
        id: appToAdd.id,
        owner_username: user?.username,
        name: appToAdd.name
      });

      if (error) {
        showToast('Erro ao adicionar aplicativo', 'error');
        return;
      }

      setApps([...apps, appToAdd]);
      showToast('Aplicativo adicionado com sucesso', 'success');
    }
    setIsModalOpen(false);
    setNewAppName('');
    setEditingApp(null);
  };

  const handleDeleteApp = (id: string) => {
    setAppToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteApp = async () => {
    if (appToDelete) {

      const { error } = await supabase.from('apps').delete().eq('id', appToDelete).eq('owner_username', user?.username);

      if (error) {
        showToast('Erro ao excluir aplicativo', 'error');
        return;
      }

      setApps(apps.filter(a => a.id !== appToDelete));
      showToast('Aplicativo excluído com sucesso', 'success');
    }
    setIsDeleteModalOpen(false);
    setAppToDelete(null);
  };

  const openEditModal = (app: App) => {
    setEditingApp(app);
    setNewAppName(app.name);
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingApp(null);
    setNewAppName('');
    setIsModalOpen(true);
  };

  return (
    <>
      <Header title="Gestão de Aplicativos" />
      <div className="p-6 max-w-7xl mx-auto w-full flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Gestão de Aplicativos</h1>
          <p className="text-neutral-800 dark:text-neutral-400 text-sm mt-1">
            Gerencie os aplicativos disponíveis para seus clientes.
          </p>
        </div>
        <button 
          onClick={openAddModal}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          Novo Aplicativo
        </button>
      </div>

      {/* Content */}
      {apps.length === 0 ? (
        <div className="flex-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/5 rounded-xl flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center mb-4">
            <AppWindow className="w-8 h-8 text-neutral-500 dark:text-neutral-400" />
          </div>
          <h3 className="text-lg font-medium text-neutral-900 dark:text-white mb-2">Nenhum aplicativo cadastrado</h3>
          <p className="text-neutral-800 dark:text-neutral-400 max-w-md mx-auto mb-6">
            Você ainda não possui aplicativos cadastrados no sistema. Clique no botão abaixo para adicionar o primeiro.
          </p>
          <button 
            onClick={openAddModal}
            className="flex items-center gap-2 bg-neutral-50 dark:bg-white/5 hover:bg-neutral-100 dark:hover:bg-white/10 text-neutral-900 dark:text-white px-4 py-2 rounded-lg font-medium transition-colors border border-neutral-200 dark:border-white/10"
          >
            <Plus className="w-5 h-5" />
            Adicionar Aplicativo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {apps.map((app) => {
            const clientCount = clients.filter(c => c.app === app.name).length;
            return (
              <div key={app.id} className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200 dark:border-white/5 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
                      <AppWindow className="w-6 h-6 text-green-500" />
                    </div>
                    <h3 className="text-lg font-medium text-neutral-900 dark:text-white">{app.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEditModal(app)} className="text-neutral-700 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white p-2">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteApp(app.id)} className="text-red-400 hover:text-red-300 p-2">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-sm text-neutral-800 dark:text-neutral-400">
                  Clientes vinculados: <span className="text-neutral-900 dark:text-white font-medium">{clientCount}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{editingApp ? 'Editar Aplicativo' : 'Novo Aplicativo'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSaveApp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-400 mb-1">Nome do Aplicativo</label>
                <input 
                  type="text" required value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg">{editingApp ? 'Salvar' : 'Adicionar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Excluir Aplicativo</h2>
              <button onClick={() => setIsDeleteModalOpen(false)} className="text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <p className="text-neutral-800 dark:text-neutral-400 mb-6">
              Tem certeza que deseja excluir este aplicativo? Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setIsDeleteModalOpen(false)} className="px-4 py-2 text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-white">
                Cancelar
              </button>
              <button onClick={confirmDeleteApp} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg">
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
