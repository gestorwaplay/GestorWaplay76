'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Bell, MessageCircle, Clock, AlertCircle, Trash2, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useGlobalContext } from '@/contexts/GlobalContext';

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

export function NotificationBell() {
  const { clients, whatsappTemplates, pixKey, notifications, deleteNotification, user, deletedNotificationIds, setDeletedNotificationIds } = useGlobalContext();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSendWhatsAppModalOpen, setIsSendWhatsAppModalOpen] = useState(false);
  const [clientForWhatsApp, setClientForWhatsApp] = useState<any>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [mounted, setMounted] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allNotifications = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const clientNotifications: Notification[] = clients.filter(c => {
      if (c.isArchived || !c.expiresAt) return false;
      const expDate = new Date(c.expiresAt);
      expDate.setHours(0, 0, 0, 0);
      
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Expiring in 1, 2, or 3 days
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

    const systemNotifications: Notification[] = [
      {
        id: 'admin-1',
        type: 'admin',
        title: 'Sistema AdminWaplay',
        description: 'Backup do sistema concluído com sucesso.',
        date: new Date()
      },
      {
        id: 'master-1',
        type: 'master',
        title: 'Alerta Master',
        description: 'Novo acesso master detectado em São Paulo.',
        date: new Date()
      }
    ];

    const userMessages: Notification[] = notifications
      .filter(n => n.toUserId === user?.username)
      .map(n => ({
        id: n.id,
        type: 'message',
        title: n.title,
        description: n.description,
        date: new Date(n.date)
      }));

    return [...clientNotifications, ...systemNotifications, ...userMessages]
      .filter(n => !deletedNotificationIds.includes(n.id))
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [clients, deletedNotificationIds, notifications, user]);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletedNotificationIds(prev => [...prev, id]);
    // Also delete from global context if it's a message
    if (notifications.some(n => n.id === id)) {
      deleteNotification(id);
    }
  };

  const handleClearAll = () => {
    setDeletedNotificationIds(prev => [...prev, ...allNotifications.map(n => n.id)]);
  };

  if (!mounted) return null;

  return (
    <div className="relative" ref={notificationRef}>
      <button 
        onClick={() => setShowNotifications(!showNotifications)}
        className={`p-2 transition-colors relative rounded-lg ${showNotifications ? 'text-neutral-900 dark:text-white bg-neutral-100 dark:bg-white/10' : 'text-neutral-600 dark:text-slate-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5'}`}
      >
        <Bell className="w-5 h-5" />
        {allNotifications.length > 0 && (
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-amber-500 rounded-full border-2 border-neutral-900 animate-pulse"></span>
        )}
      </button>

      {showNotifications && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-4 border-b border-neutral-200 dark:border-white/5 flex items-center justify-between bg-neutral-50 dark:bg-white/[0.02]">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Notificações</h3>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-500/10 text-amber-500 rounded-full uppercase tracking-wider">
                {allNotifications.length}
              </span>
              {allNotifications.length > 0 && (
                <button 
                  onClick={handleClearAll}
                  className="text-[10px] font-bold text-neutral-500 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 uppercase tracking-wider transition-colors"
                >
                  Limpar tudo
                </button>
              )}
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            {allNotifications.length > 0 ? (
              allNotifications.map((notification) => {
                const whatsappUrl = notification.whatsapp ? `https://wa.me/${notification.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${notification.title}, sua assinatura está próxima do vencimento (${notification.description}). Gostaria de renovar?`)}` : null;

                return (
                  <div key={notification.id} className="p-4 border-b border-neutral-200 dark:border-white/5 hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors group relative">
                    <button 
                      onClick={(e) => handleDelete(notification.id, e)}
                      className="absolute top-4 right-4 p-1.5 text-neutral-400 dark:text-slate-600 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 rounded-md transition-all opacity-0 group-hover:opacity-100"
                      title="Excluir notificação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-start gap-3">
                      <div className={`mt-1 p-1.5 rounded-lg ${
                        notification.type === 'expiry' ? 'bg-amber-500/10 text-amber-500' :
                        notification.type === 'admin' ? 'bg-blue-500/10 text-blue-500' :
                        notification.type === 'message' ? 'bg-green-500/10 text-green-500' :
                        'bg-purple-500/10 text-purple-500'
                      }`}>
                        {notification.type === 'expiry' ? <Clock className="w-4 h-4" /> :
                         notification.type === 'admin' ? <ShieldCheck className="w-4 h-4" /> :
                         notification.type === 'message' ? <MessageCircle className="w-4 h-4" /> :
                         <UserCheck className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0 pr-6">
                        <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">{notification.title}</p>
                        <p className="text-xs mt-0.5 text-neutral-600 dark:text-slate-400">
                          {notification.description}
                        </p>
                        
                        {notification.type === 'expiry' && (
                          <div className="mt-3 flex items-center gap-2">
                            <button 
                              onClick={() => {
                                setClientForWhatsApp({
                                  name: notification.title,
                                  whatsapp: notification.whatsapp,
                                  plan: notification.plan || 'Plano',
                                  app: notification.app || 'App',
                                  expiresAt: notification.date.toISOString()
                                });
                                setIsSendWhatsAppModalOpen(true);
                              }}
                              className="flex-1 flex items-center justify-center gap-2 py-1.5 bg-green-500 hover:bg-green-400 text-black text-[11px] font-bold rounded-lg transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </button>
                            <Link 
                              href={`/clientes?search=${encodeURIComponent(notification.title)}`}
                              className="px-3 py-1.5 bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-700 dark:text-slate-300 text-[11px] font-medium rounded-lg transition-colors border border-neutral-200 dark:border-white/5"
                              onClick={() => setShowNotifications(false)}
                            >
                              Detalhes
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center">
                <div className="w-12 h-12 bg-neutral-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3 text-neutral-400 dark:text-slate-600">
                  <Bell className="w-6 h-6" />
                </div>
                <p className="text-sm text-neutral-600 dark:text-slate-500">Nenhuma notificação.</p>
              </div>
            )}
          </div>
          <div className="p-3 bg-neutral-50 dark:bg-white/[0.02] text-center">
            <Link 
              href="/clientes" 
              className="text-[11px] font-bold text-green-500 hover:text-green-400 uppercase tracking-widest"
              onClick={() => setShowNotifications(false)}
            >
              Ver todos os clientes
            </Link>
          </div>
          {/* Send WhatsApp Modal */}
          {isSendWhatsAppModalOpen && clientForWhatsApp && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-white/10">
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Enviar WhatsApp</h3>
                  <button 
                    onClick={() => setIsSendWhatsAppModalOpen(false)}
                    className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="p-6">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-neutral-700 dark:text-slate-300 mb-2">Selecione o Template</label>
                    <select 
                      value={selectedTemplateId}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-lg p-2.5 text-neutral-900 dark:text-white"
                    >
                      <option value="">Selecione um template...</option>
                      {whatsappTemplates.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  {selectedTemplateId && (
                    <div className="bg-neutral-50 dark:bg-neutral-800 p-4 rounded-lg mb-6">
                      <p className="text-sm text-neutral-700 dark:text-slate-300">
                        {whatsappTemplates.find(t => t.id === selectedTemplateId)?.content}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-3 justify-end">
                    <button 
                      type="button"
                      onClick={() => setIsSendWhatsAppModalOpen(false)}
                      className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="button"
                      disabled={!selectedTemplateId}
                      onClick={() => {
                        const template = whatsappTemplates.find(t => t.id === selectedTemplateId);
                          if (template && clientForWhatsApp.whatsapp) {
                            const message = template.content
                              .replace(/{nome}/g, clientForWhatsApp.name)
                              .replace(/{plano}/g, clientForWhatsApp.plan)
                              .replace(/{vencimento}/g, new Date(clientForWhatsApp.expiresAt).toLocaleDateString())
                              .replace(/{app}/g, clientForWhatsApp.app || 'App')
                              .replace(/{pix}/g, pixKey || 'Chave PIX não configurada');
                            
                            window.open(`https://wa.me/${clientForWhatsApp.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
                            setIsSendWhatsAppModalOpen(false);
                          } else {
                            // Optionally show a toast or alert if whatsapp is missing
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
        </div>
      )}
    </div>
  );
}
