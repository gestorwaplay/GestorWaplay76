'use client';

import { useState } from 'react';
import { Plus, Users, DollarSign, AlertCircle, ArrowUp, Pencil, Trash2, X, Package } from 'lucide-react';
import { useGlobalContext, Product } from '@/contexts/GlobalContext';
import { Header } from '@/components/Header';
import { supabase } from '@/lib/supabase';

export default function ProdutosPage() {
  const { products, setProducts, clients, showToast, user } = useGlobalContext();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [newProduct, setNewProduct] = useState({
    name: '',
    initial: '',
    color: 'bg-green-600',
    creditStock: 0,
    creditValue: 0
  });

  const getClientsCount = (productId: string) => {
    return clients.filter(c => c.productId === productId && !c.isArchived).length;
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const productToAdd: Product = {
      id: crypto.randomUUID(),
      name: newProduct.name,
      initial: newProduct.initial || newProduct.name.charAt(0).toUpperCase(),
      color: newProduct.color,
      creditStock: Number(newProduct.creditStock),
      creditValue: Number(newProduct.creditValue)
    };

    const { error } = await supabase.from('products').insert({
      id: productToAdd.id,
      owner_username: user?.username,
      name: productToAdd.name,
      initial: productToAdd.initial,
      color: productToAdd.color,
      credit_stock: productToAdd.creditStock,
      credit_value: productToAdd.creditValue
    });

    if (error) {
      showToast('Erro ao adicionar produto', 'error');
      return;
    }

    setProducts([productToAdd, ...products]);
    setIsAddModalOpen(false);
    showToast('Produto adicionado com sucesso', 'success');
    setNewProduct({ name: '', initial: '', color: 'bg-green-600', creditStock: 0, creditValue: 0 });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const { error } = await supabase.from('products').update({
      name: editingProduct.name,
      initial: editingProduct.initial,
      color: editingProduct.color,
      credit_stock: editingProduct.creditStock,
      credit_value: editingProduct.creditValue
    }).eq('id', editingProduct.id).eq('owner_username', user?.username);

    if (error) {
      showToast('Erro ao atualizar produto', 'error');
      return;
    }

    setProducts(products.map(p => p.id === editingProduct.id ? { ...p, ...editingProduct } : p));
    setIsEditModalOpen(false);
    setEditingProduct(null);
    showToast('Produto atualizado com sucesso', 'success');
  };

  const handleDelete = (id: string) => {
    setProductToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (productToDelete) {
      
      const { error } = await supabase.from('products')
        .delete()
        .eq('id', productToDelete)
        .eq('owner_username', user?.username);

      if (error) {
        showToast('Erro ao excluir produto', 'error');
        return;
      }

      setProducts(products.filter(p => p.id !== productToDelete));
      showToast('Produto excluído com sucesso', 'success');
    }
    setIsDeleteModalOpen(false);
    setProductToDelete(null);
  };

  return (
    <>
      <Header title="Gestão de Produtos" />
      <div className="flex-1 overflow-y-auto p-8 bg-white dark:bg-neutral-950">
        {/* Header Actions */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-neutral-900 dark:text-white text-3xl font-black tracking-tight">
              Gestão de Produtos
            </h1>
            <p className="text-neutral-800 dark:text-neutral-400 text-base max-w-lg">
              Gerencie seus serviços, controle o estoque de créditos e visualize os clientes vinculados.
            </p>
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-green-500 text-black rounded-xl font-bold shadow-lg shadow-green-500/20 hover:bg-green-400 transition-all transform hover:-translate-y-0.5 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>Adicionar Produto</span>
          </button>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="bg-white dark:bg-neutral-900/50 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 relative group hover:border-neutral-300 dark:hover:border-white/20 transition-colors">
              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => {
                    setEditingProduct(product);
                    setIsEditModalOpen(true);
                  }}
                  className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                  title="Editar"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleDelete(product.id)}
                  className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className={`w-14 h-14 rounded-xl ${product.color} flex items-center justify-center text-white font-bold text-xl shadow-lg`}>
                  {product.initial}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">{product.name}</h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {getClientsCount(product.id)} clientes vinculados
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1 font-medium uppercase tracking-wider">Estoque de Créditos</p>
                  <p className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <Package className="w-5 h-5 text-green-500" />
                    {product.creditStock}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1 font-medium uppercase tracking-wider">Valor do Crédito</p>
                  <p className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-500" />
                    R$ {product.creditValue.toFixed(2).replace('.', ',')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Product Insights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="bg-white dark:bg-neutral-900/50 p-6 rounded-xl border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-4 mb-2">
              <Package className="w-5 h-5 text-green-500" />
              <h4 className="text-sm font-bold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                Total de Créditos em Estoque
              </h4>
            </div>
            <p className="text-2xl font-black text-neutral-900 dark:text-white">
              {products.reduce((acc, p) => acc + p.creditStock, 0)}
            </p>
          </div>
          <div className="bg-white dark:bg-neutral-900/50 p-6 rounded-xl border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-4 mb-2">
              <DollarSign className="w-5 h-5 text-green-500" />
              <h4 className="text-sm font-bold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                Valor Total em Estoque
              </h4>
            </div>
            <p className="text-2xl font-black text-neutral-900 dark:text-white">
              R$ {products.reduce((acc, p) => acc + (p.creditStock * p.creditValue), 0).toFixed(2).replace('.', ',')}
            </p>
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Adicionar Produto</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Nome do Produto</label>
                <input 
                  type="text" required value={newProduct.name}
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  placeholder="Ex: Netflix 4K"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Sigla</label>
                  <input 
                    type="text" value={newProduct.initial} maxLength={2}
                    onChange={(e) => setNewProduct({...newProduct, initial: e.target.value.toUpperCase()})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                    placeholder="Ex: N"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Cor</label>
                  <select 
                    value={newProduct.color}
                    onChange={(e) => setNewProduct({...newProduct, color: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  >
                    <option value="bg-red-600">Vermelho</option>
                    <option value="bg-blue-600">Azul</option>
                    <option value="bg-green-600">Verde</option>
                    <option value="bg-amber-600">Amarelo</option>
                    <option value="bg-purple-600">Roxo</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Estoque Inicial</label>
                  <input 
                    type="number" required min="0" value={newProduct.creditStock === 0 ? '' : newProduct.creditStock}
                    onChange={(e) => setNewProduct({...newProduct, creditStock: e.target.value === '' ? 0 : Number(e.target.value)})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Valor do Crédito (R$)</label>
                  <input 
                    type="number" required min="0" step="0.01" value={newProduct.creditValue === 0 ? '' : newProduct.creditValue}
                    onChange={(e) => setNewProduct({...newProduct, creditValue: e.target.value === '' ? 0 : Number(e.target.value)})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3 justify-end">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-800 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5">Cancelar</button>
                <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-black hover:bg-green-400">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Editar Produto</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Nome do Produto</label>
                <input 
                  type="text" required value={editingProduct.name}
                  onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                  className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Sigla</label>
                  <input 
                    type="text" value={editingProduct.initial} maxLength={2}
                    onChange={(e) => setEditingProduct({...editingProduct, initial: e.target.value.toUpperCase()})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Cor</label>
                  <select 
                    value={editingProduct.color}
                    onChange={(e) => setEditingProduct({...editingProduct, color: e.target.value})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  >
                    <option value="bg-red-600">Vermelho</option>
                    <option value="bg-blue-600">Azul</option>
                    <option value="bg-green-600">Verde</option>
                    <option value="bg-amber-600">Amarelo</option>
                    <option value="bg-purple-600">Roxo</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Estoque Inicial</label>
                  <input 
                    type="number" required min="0" value={editingProduct.creditStock === 0 ? '' : editingProduct.creditStock}
                    onChange={(e) => setEditingProduct({...editingProduct, creditStock: e.target.value === '' ? 0 : Number(e.target.value)})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-300 mb-1">Valor do Crédito (R$)</label>
                  <input 
                    type="number" required min="0" step="0.01" value={editingProduct.creditValue === 0 ? '' : editingProduct.creditValue}
                    onChange={(e) => setEditingProduct({...editingProduct, creditValue: e.target.value === '' ? 0 : Number(e.target.value)})}
                    className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg px-4 py-2 text-neutral-900 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3 justify-end">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-800 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5">Cancelar</button>
                <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-black hover:bg-green-400">Salvar Alterações</button>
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
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Excluir Produto</h2>
              <button onClick={() => setIsDeleteModalOpen(false)} className="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <p className="text-neutral-800 dark:text-neutral-400 mb-6">
              Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setIsDeleteModalOpen(false)} className="px-4 py-2 text-neutral-800 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
                Cancelar
              </button>
              <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg">
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
