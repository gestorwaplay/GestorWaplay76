'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Plus, 
  Trash2, 
  ChevronRight,
  Layout,
  X,
  Save,
  Edit2,
  MessageSquare,
  MessageCircle,
  CheckCircle2
} from 'lucide-react';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { Header } from '@/components/Header';

interface Template {
  id: string;
  name: string;
  content: string;
  category: 'cobranca' | 'boas-vindas' | 'pagamento' | 'geral';
}

const DEFAULT_TEMPLATES: Template[] = [
  {
    id: '1',
    name: 'Cobrança de Vencimento',
    content: 'Olá {nome}, tudo bem? Passando para lembrar que sua assinatura do {plano} vence no dia {vencimento}. Gostaria de renovar?',
    category: 'cobranca'
  },
  {
    id: '2',
    name: 'Boas-vindas',
    content: 'Olá {nome}, seja bem-vindo! Seu acesso ao aplicativo {app} já está liberado. Qualquer dúvida estou à disposição.',
    category: 'boas-vindas'
  },
  {
    id: '3',
    name: 'Confirmação de Pagamento',
    content: 'Olá {nome}, recebemos seu pagamento! Sua assinatura foi renovada com sucesso até {vencimento}. Obrigado pela preferência!',
    category: 'pagamento'
  }
];

const TAGS = [
  { label: 'Saudação', value: '{saudacao}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
  { label: 'Nome do Cliente', value: '{nome}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
  { label: 'Primeiro Nome', value: '{primeiro_nome}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
  { label: 'Data de Vencimento', value: '{vencimento}', categories: ['cobranca', 'pagamento'] },
  { label: 'Dias para Vencer', value: '{dias_vencimento}', categories: ['cobranca'] },
  { label: 'Plano', value: '{plano}', categories: ['cobranca'] },
  { label: 'Aplicativo', value: '{app}', categories: ['boas-vindas', 'geral'] },
  { label: 'Usuário', value: '{usuario}', categories: ['boas-vindas'] },
  { label: 'Valor', value: '{valor}', categories: ['cobranca', 'pagamento'] },
  { label: 'Chave Pix', value: '{pix}', categories: ['cobranca', 'pagamento', 'geral'] },
  { label: 'Link de Pagamento', value: '{link_pagamento}', categories: ['cobranca', 'pagamento'] },
  { label: 'Data de Hoje', value: '{data_hoje}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
  { label: 'Nome da Empresa', value: '{empresa}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
  { label: 'Telefone', value: '{telefone}', categories: ['cobranca', 'boas-vindas', 'pagamento', 'geral'] },
];

function WhatsAppContent() {
  const { products, showToast, whatsappTemplates, setWhatsappTemplates, pixKey, setPixKey } = useGlobalContext();
  const searchParams = useSearchParams();
  
  const [manualClient] = useState({
    id: searchParams.get('id') || '',
    name: searchParams.get('name') || '',
    whatsapp: searchParams.get('number') || '',
    plan: searchParams.get('plan') || '',
    app: searchParams.get('app') || '',
    user: searchParams.get('user') || '',
    email: searchParams.get('email') || '',
    expiresAt: searchParams.get('expiresAt') || ''
  });

  const [message, setMessage] = useState('');
  const mode = searchParams.get('mode');
  const readonly = searchParams.get('readonly') === 'true';
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (mode === 'welcome') {
      const t = whatsappTemplates.find(t => t.name === 'Boas-vindas');
      if (t) {
        setSelectedTemplateId(t.id);
        setMessage(t.content);
      }
    } else if (mode === 'renewal') {
      const t = whatsappTemplates.find(t => t.name === 'Cobrança de Vencimento');
      if (t) {
        setSelectedTemplateId(t.id);
        setMessage(t.content);
      }
    }
  }, [mode, whatsappTemplates]);

  // Modal states
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isSaveAsNewModalOpen, setIsSaveAsNewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  const replaceTags = (text: string) => {
    const now = new Date();
    const hour = now.getHours();
    let saudacao = 'Bom dia';
    if (hour >= 12 && hour < 18) saudacao = 'Boa tarde';
    else if (hour >= 18 || hour < 5) saudacao = 'Boa noite';

    const firstName = manualClient.name ? manualClient.name.split(' ')[0] : 'Cliente';
    
    let daysDiff = '0';
    if (manualClient.expiresAt) {
      const expDate = new Date(manualClient.expiresAt);
      const diffTime = expDate.getTime() - now.getTime();
      daysDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24)).toString();
    }

    return text
      .replace(/{saudacao}/g, saudacao)
      .replace(/{nome}/g, manualClient.name || 'Cliente')
      .replace(/{primeiro_nome}/g, firstName)
      .replace(/{vencimento}/g, manualClient.expiresAt ? new Date(manualClient.expiresAt).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'))
      .replace(/{dias_vencimento}/g, daysDiff)
      .replace(/{plano}/g, manualClient.plan || 'Plano')
      .replace(/{app}/g, manualClient.app || 'App')
      .replace(/{usuario}/g, manualClient.user || 'Usuário')
      .replace(/{telefone}/g, manualClient.whatsapp || 'Telefone')
      .replace(/{pix}/g, pixKey || 'Chave PIX não configurada')
      .replace(/{link_pagamento}/g, 'https://pagamento.waplay.com/checkout')
      .replace(/{valor}/g, 'R$ 35,00')
      .replace(/{data_hoje}/g, new Date().toLocaleDateString('pt-BR'))
      .replace(/{empresa}/g, 'Waplay');
  };

  const handleSaveTemplate = () => {
    if (selectedTemplateId) {
      setWhatsappTemplates(whatsappTemplates.map(t => t.id === selectedTemplateId ? { ...t, content: message } : t));
      showToast('Template salvo com sucesso!');
    } else {
      setNewTemplateName('');
      setIsSaveAsNewModalOpen(true);
    }
  };

  const confirmSaveAsNew = () => {
    if (newTemplateName.trim()) {
      const newTemplate: any = { id: crypto.randomUUID(), name: newTemplateName.trim(), content: message, category: 'geral' };
      setWhatsappTemplates([...whatsappTemplates, newTemplate]);
      setSelectedTemplateId(newTemplate.id);
      setIsSaveAsNewModalOpen(false);
      setNewTemplateName('');
      showToast('Template salvo com sucesso!');
    }
  };

  const handleNewTemplate = () => {
    setNewTemplateName('');
    setIsNewModalOpen(true);
  };

  const confirmNewTemplate = () => {
    if (newTemplateName.trim()) {
      const newTemplate: any = { id: crypto.randomUUID(), name: newTemplateName.trim(), content: '', category: 'geral' };
      setWhatsappTemplates([...whatsappTemplates, newTemplate]);
      setSelectedTemplateId(newTemplate.id);
      setMessage('');
      setIsNewModalOpen(false);
      setNewTemplateName('');
      showToast('Novo template criado!');
    }
  };

  const handleDeleteTemplate = () => {
    if (!selectedTemplateId) return;
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteTemplate = () => {
    setWhatsappTemplates(whatsappTemplates.filter(t => t.id !== selectedTemplateId));
    setSelectedTemplateId('');
    setMessage('');
    setIsDeleteModalOpen(false);
    showToast('Template excluído com sucesso!');
  };

  const handleSendMessage = () => {
    if (!manualClient.whatsapp) {
      showToast('Número de WhatsApp não informado', 'error');
      return;
    }
    if (!message.trim()) {
      showToast('Escreva uma mensagem ou selecione um template', 'error');
      return;
    }
    const finalMessage = replaceTags(message);
    const cleanNumber = manualClient.whatsapp.replace(/\D/g, '');
    window.open(`https://wa.me/${cleanNumber}?text=${encodeURIComponent(finalMessage)}`, '_blank');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-950">
      <Header title="WhatsApp" />

      <div className="flex-1 overflow-hidden p-4 md:p-8 flex items-center justify-center">
        <div className="w-full max-w-5xl h-full max-h-[850px] flex flex-col">
          <div className="bg-neutral-50 dark:bg-[#0B141A] border border-neutral-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-full">
            <div className="p-8 space-y-8 flex-1 bg-neutral-50 dark:bg-[#0B141A] relative flex flex-col overflow-y-auto no-scrollbar">
              <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'url("https://static.whatsapp.net/rsrc.php/v3/yl/r/r_Q_d1mIlFq.png")' }}></div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10 shrink-0">
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#00A884]" />
                    Template
                  </label>
                  <div className="flex gap-2">
                    <select 
                      value={selectedTemplateId}
                      disabled={readonly && mode === 'welcome'}
                      onChange={(e) => {
                        const t = whatsappTemplates.find(t => t.id === e.target.value);
                        setSelectedTemplateId(e.target.value);
                        if (t) setMessage(t.content);
                      }}
                      className="flex-1 bg-white dark:bg-[#2A3942] border border-neutral-200 dark:border-white/5 rounded-xl px-4 py-3 text-neutral-900 dark:text-[#D1D7DB] outline-none focus:ring-2 focus:ring-[#00A884]/50 appearance-none disabled:opacity-50 transition-all"
                    >
                      <option value="">Selecione um template...</option>
                      {whatsappTemplates.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleNewTemplate}
                      className="p-3 bg-neutral-100 dark:bg-[#202C33] hover:bg-neutral-200 dark:hover:bg-[#2A3942] text-[#00A884] rounded-xl transition-all border border-neutral-200 dark:border-white/5 shadow-sm"
                      title="Novo Template"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                    {selectedTemplateId && (
                      <button
                        type="button"
                        onClick={handleDeleteTemplate}
                        className="p-3 bg-neutral-100 dark:bg-[#202C33] hover:bg-neutral-200 dark:hover:bg-[#2A3942] text-red-400 rounded-xl transition-all border border-neutral-200 dark:border-white/5 shadow-sm"
                        title="Excluir Template"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#00A884]" />
                    Chave PIX
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={pixKey}
                      onChange={(e) => setPixKey(e.target.value)}
                      placeholder="Ex: 123.456.789-00"
                      className="flex-1 bg-white dark:bg-[#2A3942] border border-neutral-200 dark:border-white/5 rounded-xl px-4 py-3 text-neutral-900 dark:text-[#D1D7DB] outline-none focus:ring-2 focus:ring-[#00A884]/50 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => showToast('Chave PIX salva!')}
                      className="p-3 bg-neutral-100 dark:bg-[#202C33] hover:bg-neutral-200 dark:hover:bg-[#2A3942] text-[#00A884] rounded-xl transition-all border border-neutral-200 dark:border-white/5 shadow-sm"
                      title="Confirmar Chave PIX"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3 relative z-10 shrink-0">
                <label className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#00A884]" />
                  Mensagem
                </label>
                <textarea 
                  value={message}
                  readOnly={readonly}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  placeholder="Selecione um template ou digite sua mensagem..."
                  className="w-full bg-white dark:bg-[#2A3942] border border-neutral-200 dark:border-white/5 rounded-xl px-5 py-4 text-neutral-900 dark:text-[#D1D7DB] outline-none focus:ring-2 focus:ring-[#00A884]/50 resize-none disabled:opacity-50 transition-all leading-relaxed"
                />
              </div>

              <div className="space-y-3 relative z-10 shrink-0">
                <label className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#00A884]" />
                  Tags Disponíveis
                </label>
                <div className="flex flex-wrap gap-2">
                  {TAGS.filter(tag => {
                    const selectedTemplate = whatsappTemplates.find(t => t.id === selectedTemplateId);
                    const category = selectedTemplate?.category || 'geral';
                    return tag.categories.includes(category);
                  }).map(tag => (
                    <button
                      key={tag.value}
                      type="button"
                      onClick={() => setMessage(prev => prev + tag.value)}
                      className="px-3 py-1.5 bg-neutral-100 dark:bg-[#202C33] hover:bg-neutral-200 dark:hover:bg-[#2A3942] text-neutral-500 dark:text-[#8696A0] text-[11px] font-bold rounded-lg border border-neutral-200 dark:border-white/5 transition-all flex items-center gap-1.5 hover:text-[#00A884]"
                      title={tag.label}
                    >
                      <Plus className="w-3.5 h-3.5 text-[#00A884]" />
                      {tag.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-2 relative z-10 shrink-0">
                <button 
                  type="button"
                  onClick={() => {
                    setMessage('');
                    setSelectedTemplateId('');
                  }}
                  className="px-8 py-3 rounded-xl text-sm font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] hover:text-neutral-900 dark:hover:text-[#D1D7DB] hover:bg-neutral-100 dark:hover:bg-[#202C33] transition-all"
                >
                  Limpar
                </button>
                <button 
                  type="button"
                  onClick={handleSaveTemplate}
                  disabled={!message}
                  className="px-8 py-3 bg-neutral-100 dark:bg-[#202C33] hover:bg-neutral-200 dark:hover:bg-[#2A3942] text-[#00A884] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed border border-[#00A884]/20 shadow-lg shadow-[#00A884]/5"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>

              <div className="space-y-3 relative z-10 pt-6 border-t border-neutral-200 dark:border-white/5 shrink-0">
                <label className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-[#8696A0] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#00A884]" />
                  Prévia
                </label>
                <div className="bg-neutral-100/50 dark:bg-[#2A3942]/30 rounded-2xl p-6 text-neutral-700 dark:text-[#D1D7DB] whitespace-pre-wrap text-sm italic border border-neutral-200 dark:border-white/5 max-h-32 overflow-y-auto no-scrollbar shadow-inner relative">
                  <div className="absolute top-2 right-2 px-2 py-0.5 bg-[#00A884]/10 text-[#00A884] text-[9px] font-bold rounded uppercase tracking-tighter">Preview</div>
                  {message ? replaceTags(message) : 'A prévia da sua mensagem aparecerá aqui...'}
                </div>
              </div>

              {manualClient.whatsapp && (
                <button
                  onClick={handleSendMessage}
                  className="w-full shrink-0 py-5 bg-[#00A884] hover:bg-[#029072] text-[#111B21] font-black uppercase tracking-widest rounded-2xl transition-all flex items-center justify-center gap-4 shadow-xl shadow-[#00A884]/20 active:scale-[0.98]"
                >
                  <MessageCircle className="w-6 h-6" />
                  Enviar Mensagem
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {(isNewModalOpen || isSaveAsNewModalOpen) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#202C33] border border-neutral-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-white/5">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">
                {isNewModalOpen ? 'Novo Template' : 'Salvar como Novo Template'}
              </h3>
              <button 
                onClick={() => {
                  setIsNewModalOpen(false);
                  setIsSaveAsNewModalOpen(false);
                }}
                className="p-2 text-neutral-500 dark:text-[#8696A0] hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-500 dark:text-[#8696A0]">Nome do Template</label>
                <input 
                  type="text"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="Ex: Cobrança Mensal"
                  className="w-full bg-neutral-50 dark:bg-[#2A3942] border border-neutral-200 dark:border-none rounded-lg px-4 py-3 text-neutral-900 dark:text-[#D1D7DB] outline-none focus:ring-1 focus:ring-[#00A884]"
                  autoFocus
                />
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button 
                  onClick={() => {
                    setIsNewModalOpen(false);
                    setIsSaveAsNewModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 dark:text-[#8696A0] hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={isNewModalOpen ? confirmNewTemplate : confirmSaveAsNew}
                  disabled={!newTemplateName.trim()}
                  className="px-4 py-2 bg-[#00A884] hover:bg-[#029072] text-[#111B21] font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#202C33] border border-neutral-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 space-y-4">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Excluir Template</h3>
              <p className="text-neutral-500 dark:text-[#8696A0]">
                Tem certeza que deseja excluir este template? Esta ação não pode ser desfeita.
              </p>
              <div className="flex gap-3 justify-end pt-4">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 dark:text-[#8696A0] hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDeleteTemplate}
                  className="px-4 py-2 bg-red-500 hover:bg-red-400 text-white font-medium rounded-lg transition-all"
                >
                  Excluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WhatsAppContentWrapper() {
  const searchParams = useSearchParams();
  const number = searchParams.get('number') || '';
  return <WhatsAppContent key={number} />;
}

export default function WhatsAppPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white">Carregando...</div>}>
      <WhatsAppContentWrapper />
    </Suspense>
  );
}
