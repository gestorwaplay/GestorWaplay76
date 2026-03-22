'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { CheckCircle2, X, MessageSquare, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

export type Product = {
  id: string;
  name: string;
  initial: string;
  color: string;
  creditStock: number;
  creditValue: number;
};

export type App = {
  id: string;
  name: string;
};

export type Client = {
  id: number;
  name: string;
  email: string;
  whatsapp: string;
  avatar: string;
  productId: string;
  app: string;
  user: string;
  plan: string;
  startDate: string;
  expiresAt: string;
  isArchived: boolean;
};

export type Transaction = {
  id: string;
  type: 'entrada' | 'saida';
  description: string;
  amount: number;
  date: string;
  category: string;
  status: string;
};

export type Plan = {
  id: string;
  name: string;
  status: string;
  price: string;
  duration: string;
  isPopular: boolean;
};

export type Template = {
  id: string;
  name: string;
  content: string;
  category: 'cobranca' | 'boas-vindas' | 'pagamento' | 'geral';
};

export type SystemNotification = {
  id: string;
  type: 'system' | 'message';
  title: string;
  description: string;
  date: string;
  toUserId: string;
  fromUserId: string;
};

export type User = {
  username: string;
  email: string;
  password?: string;
  role: 'AdminWaplay' | 'Master' | 'Usuário';
  parentId?: string;
  accessCode?: { code: string; expiresAt: number };
  expiresAt?: number;
  avatar?: string;
};

type GlobalContextType = {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  apps: App[];
  setApps: React.Dispatch<React.SetStateAction<App[]>>;
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  plans: Plan[];
  setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
  whatsappTemplates: Template[];
  setWhatsappTemplates: React.Dispatch<React.SetStateAction<Template[]>>;
  pixKey: string;
  setPixKey: React.Dispatch<React.SetStateAction<string>>;
  consumeCredits: (productId: string, plan: string, clientName: string, isRenewal?: boolean) => void;
  refundClientCredits: (client: Client) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  user: User | null;
  isLoaded: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string, accessCode: string) => Promise<boolean>;
  logout: () => void;
  recover: (email: string) => Promise<boolean>;
  accessCode: { code: string; expiresAt: number } | null;
  generateAccessCode: () => void;
  setManualAccessCode: (code: string) => void;
  promoteToMaster: (username: string) => Promise<boolean>;
  demoteToUser: (username: string) => Promise<boolean>;
  deleteUser: (username: string) => Promise<boolean>;
  updateUserExpiration: (username: string, months: number, years: number) => Promise<boolean>;
  updateUserCredentials: (username: string, newUsername: string, newPassword?: string) => Promise<boolean>;
  notifications: SystemNotification[];
  setNotifications: React.Dispatch<React.SetStateAction<SystemNotification[]>>;
  sendNotification: (toUserId: string, title: string, description: string) => void;
  deleteNotification: (id: string) => void;
  clearUserNotifications: (username: string) => void;
  deletedNotificationIds: string[];
  setDeletedNotificationIds: React.Dispatch<React.SetStateAction<string[]>>;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  updateUserAvatar: (avatarBase64: string) => Promise<void>;
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

// ─── Helpers para mapear snake_case do banco para camelCase do app ─────────────

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: row.id as string,
    name: row.name as string,
    initial: row.initial as string,
    color: row.color as string,
    creditStock: row.credit_stock as number,
    creditValue: row.credit_value as number,
  };
}

function mapApp(row: Record<string, unknown>): App {
  return { id: row.id as string, name: row.name as string };
}

function mapPlan(row: Record<string, unknown>): Plan {
  return {
    id: row.id as string,
    name: row.name as string,
    status: row.status as string,
    price: row.price as string,
    duration: row.duration as string,
    isPopular: row.is_popular as boolean,
  };
}

function mapClient(row: Record<string, unknown>): Client {
  return {
    id: row.id as number,
    name: row.name as string,
    email: row.email as string,
    whatsapp: row.whatsapp as string,
    avatar: row.avatar as string,
    productId: row.product_id as string,
    app: row.app as string,
    user: row.user as string,
    plan: row.plan as string,
    startDate: row.start_date as string,
    expiresAt: row.expires_at as string,
    isArchived: row.is_archived as boolean,
  };
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: row.id as string,
    type: row.type as 'entrada' | 'saida',
    description: row.description as string,
    amount: row.amount as number,
    date: row.date as string,
    category: row.category as string,
    status: row.status as string,
  };
}

function mapTemplate(row: Record<string, unknown>): Template {
  return {
    id: row.id as string,
    name: row.name as string,
    content: row.content as string,
    category: row.category as Template['category'],
  };
}

function mapNotification(row: Record<string, unknown>): SystemNotification {
  return {
    id: row.id as string,
    type: row.type as 'system' | 'message',
    title: row.title as string,
    description: row.description as string,
    date: row.date as string,
    toUserId: row.to_user_id as string,
    fromUserId: row.from_user_id as string,
  };
}

function mapUser(row: Record<string, unknown>): User {
  return {
    username: row.username as string,
    email: row.email as string,
    password: row.password as string,
    role: row.role as User['role'],
    parentId: row.parent_id as string | undefined,
    expiresAt: row.expires_at as number | undefined,
    avatar: row.avatar as string | undefined,
    accessCode: row.access_code_value
      ? { code: row.access_code_value as string, expiresAt: row.access_code_expires_at as number }
      : undefined,
  };
}


// ─── Provider ──────────────────────────────────────────────────────────────────

export function GlobalProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
  const [theme, setThemeState] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('waplay_theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setThemeState(savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      setThemeState('light');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('waplay_theme', theme);
  }, [theme]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const setTheme = useCallback((newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    showToast(`Tema alterado para ${newTheme === 'dark' ? 'Escuro' : 'Claro'}`, 'info');
  }, [showToast]);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const newTheme = prev === 'light' ? 'dark' : 'light';
      showToast(`Tema alterado para ${newTheme === 'dark' ? 'Escuro' : 'Claro'}`, 'info');
      return newTheme;
    });
  }, [showToast]);

  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [whatsappTemplates, setWhatsappTemplates] = useState<Template[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pixKey, setPixKey] = useState<string>('');
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [deletedNotificationIds, setDeletedNotificationIds] = useState<string[]>([]);
  const [accessCode, setAccessCode] = useState<{ code: string; expiresAt: number } | null>(null);

  // ── Code generation ────────────────────────────────────────────────────────

  const generateCode = useCallback(() => Math.floor(100000 + Math.random() * 900000).toString(), []);

  const generateAccessCode = useCallback(async () => {
    if (!user || (user.role !== 'AdminWaplay' && user.role !== 'Master')) return;
    const newCode = generateCode();
    const expiresAt = Date.now() + 30 * 60 * 1000;
    const data = { code: newCode, expiresAt };
    setAccessCode(data);
    await supabase
      .from('users')
      .update({ access_code_value: newCode, access_code_expires_at: expiresAt })
      .eq('username', user.username);
  }, [generateCode, user]);

  const setManualAccessCode = useCallback(async (code: string) => {
    if (!user || (user.role !== 'AdminWaplay' && user.role !== 'Master')) return;
    if (code.length !== 6 || !/^\d+$/.test(code)) {
      showToast('O código deve ter 6 dígitos numéricos.', 'error');
      return;
    }
    const expiresAt = Date.now() + 30 * 60 * 1000;
    const data = { code, expiresAt };
    setAccessCode(data);
    await supabase
      .from('users')
      .update({ access_code_value: code, access_code_expires_at: expiresAt })
      .eq('username', user.username);
    showToast('Código de acesso atualizado manualmente.', 'success');
  }, [showToast, user]);

  // Handle rotation timer
  useEffect(() => {
    if (!accessCode) {
      generateAccessCode();
      return;
    }
    const nextRotation = accessCode.expiresAt - Date.now();
    const timer = setTimeout(() => { generateAccessCode(); }, Math.max(0, nextRotation));
    return () => clearTimeout(timer);
  }, [accessCode, generateAccessCode]);

  // ── Load user session ──────────────────────────────────────────────────────

  useEffect(() => {
    const init = async () => {
      // Garante que AdminWaplay existe no banco
      const { data: adminData } = await supabase
        .from('users')
        .select('*')
        .eq('username', 'AdminWaplay')
        .single();

      if (!adminData) {
        await supabase.from('users').insert({
          username: 'AdminWaplay',
          email: 'wacine038@gmail.com',
          password: 'Wa91091313',
          role: 'AdminWaplay',
        });
      }

      // Restaurar sessão do localStorage
      const savedUser = localStorage.getItem('waplay_user');
      if (savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          if (parsedUser.username === 'admin' || parsedUser.username === 'Waplay') {
            localStorage.removeItem('waplay_user');
          } else {
            const { data: dbUser } = await supabase
              .from('users')
              .select('*')
              .eq('username', parsedUser.username)
              .single();
            if (dbUser) {
              const mapped = mapUser(dbUser as Record<string, unknown>);
              setUser(mapped);
              if (mapped.accessCode && Date.now() < mapped.accessCode.expiresAt) {
                setAccessCode(mapped.accessCode);
              }
            }
          }
        } catch (e) { /* ignore */ }
      }

      // Carregar notificações
      const { data: notifData } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
      if (notifData) setNotifications(notifData.map(r => mapNotification(r as Record<string, unknown>)));

      setIsLoaded(true);
    };
    init();
  }, []);

  // ── Load data when user changes ────────────────────────────────────────────

  useEffect(() => {
    if (!user) {
      setProducts([]);
      setApps([]);
      setPlans([]);
      setWhatsappTemplates([]);
      setClients([]);
      setTransactions([]);
      setPixKey('');
      return;
    }

    const loadUserData = async () => {
      const username = user.username;

      // Products
      const { data: prodData } = await supabase.from('products').select('*').eq('owner_username', username);
      setProducts(prodData ? prodData.map(r => mapProduct(r as Record<string, unknown>)) : []);

      // Apps
      const { data: appData } = await supabase.from('apps').select('*').eq('owner_username', username);
      setApps(appData ? appData.map(r => mapApp(r as Record<string, unknown>)) : []);

      // Plans
      const { data: planData } = await supabase.from('plans').select('*').eq('owner_username', username);
      setPlans(planData ? planData.map(r => mapPlan(r as Record<string, unknown>)) : []);

      // WhatsApp Templates — insere padrões se não houver nenhum
      const { data: tplData } = await supabase.from('whatsapp_templates').select('*').eq('owner_username', username);
      if (tplData && tplData.length > 0) {
        setWhatsappTemplates(tplData.map(r => mapTemplate(r as Record<string, unknown>)));
      } else {
        const defaultTemplates = [
          { id: crypto.randomUUID(), owner_username: username, name: 'Cobrança de Vencimento', content: 'Olá {nome}, tudo bem? Passando para lembrar que sua assinatura do {plano} vence no dia {vencimento}. Gostaria de renovar? PIX: {pix}', category: 'cobranca' },
          { id: crypto.randomUUID(), owner_username: username, name: 'Boas-vindas', content: 'Olá {nome}, seja bem-vindo! Seu acesso ao aplicativo {app} já está liberado. Qualquer dúvida estou à disposição.', category: 'boas-vindas' },
          { id: crypto.randomUUID(), owner_username: username, name: 'Confirmação de Pagamento', content: 'Olá {nome}, recebemos seu pagamento! Sua assinatura foi renovada com sucesso até {vencimento}. Obrigado pela preferência!', category: 'pagamento' },
          { id: crypto.randomUUID(), owner_username: username, name: 'Cobrança Urgente', content: 'Olá {nome}! Sua assinatura venceu. Para não perder o acesso, renove agora via PIX: {pix}. Qualquer dúvida estamos à disposição!', category: 'cobranca' },
          { id: crypto.randomUUID(), owner_username: username, name: 'Lembrete 3 Dias', content: 'Olá {nome}! Sua assinatura vence em {dias_vencimento} dias, no dia {vencimento}. Renove antecipado e garanta seu acesso ininterrupto. PIX: {pix}', category: 'cobranca' },
          { id: crypto.randomUUID(), owner_username: username, name: 'Mensagem Geral', content: 'Olá {nome}, tudo bem? Entrando em contato da {empresa}. Estamos à disposição para qualquer dúvida.', category: 'geral' },
        ];
        await supabase.from('whatsapp_templates').insert(defaultTemplates);
        setWhatsappTemplates(defaultTemplates.map(t => ({ id: t.id, name: t.name, content: t.content, category: t.category as Template['category'] })));
      }

      // Clients
      const { data: clientData } = await supabase.from('clients').select('*').eq('owner_username', username);
      setClients(clientData ? clientData.map(r => mapClient(r as Record<string, unknown>)) : []);

      // Transactions
      const { data: txData } = await supabase.from('transactions').select('*').eq('owner_username', username).order('created_at', { ascending: false });
      setTransactions(txData ? txData.map(r => mapTransaction(r as Record<string, unknown>)) : []);

      // Pix key
      const { data: settingsData } = await supabase.from('user_settings').select('pix_key').eq('owner_username', username).single();
      if (settingsData) {
        setPixKey(settingsData.pix_key || '');
      } else {
        await supabase.from('user_settings').insert({ owner_username: username, pix_key: '' });
        setPixKey('');
      }
    };

    loadUserData();
  }, [user]);

  // ── Sync helpers (insert/update/delete atomicamente no Supabase) ────────────

  const setProductsAndSync = useCallback((action: React.SetStateAction<Product[]>) => {
    setProducts(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      // Detectar itens removidos
      const prevIds = new Set(prev.map(p => p.id));
      const newIds = new Set(updated.map(p => p.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('products').delete().eq('id', id).eq('owner_username', username);
      });
      // Upsert itens novos ou alterados
      updated.forEach(p => {
        supabase.from('products').upsert({
          id: p.id, owner_username: username, name: p.name, initial: p.initial,
          color: p.color, credit_stock: p.creditStock, credit_value: p.creditValue,
        }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setAppsAndSync = useCallback((action: React.SetStateAction<App[]>) => {
    setApps(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      const prevIds = new Set(prev.map(a => a.id));
      const newIds = new Set(updated.map(a => a.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('apps').delete().eq('id', id).eq('owner_username', username);
      });
      updated.forEach(a => {
        supabase.from('apps').upsert({ id: a.id, owner_username: username, name: a.name }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setPlansAndSync = useCallback((action: React.SetStateAction<Plan[]>) => {
    setPlans(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      const prevIds = new Set(prev.map(p => p.id));
      const newIds = new Set(updated.map(p => p.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('plans').delete().eq('id', id).eq('owner_username', username);
      });
      updated.forEach(p => {
        supabase.from('plans').upsert({
          id: p.id, owner_username: username, name: p.name, status: p.status,
          price: p.price, duration: p.duration, is_popular: p.isPopular,
        }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setTemplatesAndSync = useCallback((action: React.SetStateAction<Template[]>) => {
    setWhatsappTemplates(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      const prevIds = new Set(prev.map(t => t.id));
      const newIds = new Set(updated.map(t => t.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('whatsapp_templates').delete().eq('id', id).eq('owner_username', username);
      });
      updated.forEach(t => {
        supabase.from('whatsapp_templates').upsert({
          id: t.id, owner_username: username, name: t.name, content: t.content, category: t.category,
        }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setClientsAndSync = useCallback((action: React.SetStateAction<Client[]>) => {
    setClients(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      const prevIds = new Set(prev.map(c => c.id));
      const newIds = new Set(updated.map(c => c.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('clients').delete().eq('id', id).eq('owner_username', username);
      });
      updated.forEach(c => {
        supabase.from('clients').upsert({
          id: c.id, owner_username: username, name: c.name, email: c.email,
          whatsapp: c.whatsapp, avatar: c.avatar, product_id: c.productId,
          app: c.app, user: c.user, plan: c.plan, start_date: c.startDate,
          expires_at: c.expiresAt, is_archived: c.isArchived,
        }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setTransactionsAndSync = useCallback((action: React.SetStateAction<Transaction[]>) => {
    setTransactions(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (!user) return updated;
      const username = user.username;
      const prevIds = new Set(prev.map(t => t.id));
      const newIds = new Set(updated.map(t => t.id));
      prevIds.forEach(id => {
        if (!newIds.has(id)) supabase.from('transactions').delete().eq('id', id).eq('owner_username', username);
      });
      updated.forEach(t => {
        supabase.from('transactions').upsert({
          id: t.id, owner_username: username, type: t.type, description: t.description,
          amount: t.amount, date: t.date, category: t.category, status: t.status,
        }, { onConflict: 'id,owner_username' });
      });
      return updated;
    });
  }, [user]);

  const setPixKeyAndSync = useCallback((action: React.SetStateAction<string>) => {
    setPixKey(prev => {
      const updated = typeof action === 'function' ? action(prev) : action;
      if (user) {
        supabase.from('user_settings').upsert({ owner_username: user.username, pix_key: updated }, { onConflict: 'owner_username' });
      }
      return updated;
    });
  }, [user]);

  // ── Notifications ──────────────────────────────────────────────────────────

  const sendNotification = useCallback(async (toUserId: string, title: string, description: string) => {
    if (!user) return;
    const newNotification: SystemNotification = {
      id: Date.now().toString(),
      type: 'message',
      title,
      description,
      date: new Date().toISOString(),
      toUserId,
      fromUserId: user.username,
    };
    await supabase.from('notifications').insert({
      id: newNotification.id, type: newNotification.type, title: newNotification.title,
      description: newNotification.description, date: newNotification.date,
      to_user_id: newNotification.toUserId, from_user_id: newNotification.fromUserId,
    });
    setNotifications(prev => [...prev, newNotification]);
    showToast('Mensagem enviada com sucesso!', 'success');
  }, [user, showToast]);

  const deleteNotification = useCallback(async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearUserNotifications = useCallback(async (username: string) => {
    await supabase.from('notifications').delete().or(`to_user_id.eq.${username},from_user_id.eq.${username}`);
    setNotifications(prev => prev.filter(n => n.toUserId !== username && n.fromUserId !== username));
  }, []);

  // ── Auth ───────────────────────────────────────────────────────────────────

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .eq('password', password)
      .single();

    if (!data) return false;

    const foundUser = mapUser(data as Record<string, unknown>);

    if (foundUser.expiresAt && Date.now() > foundUser.expiresAt) {
      showToast('Seu período de acesso gratuito (3 dias) expirou.', 'error');
      return false;
    }

    const { password: _pw, ...userWithoutPassword } = foundUser;
    setUser(userWithoutPassword);
    if (userWithoutPassword.accessCode && Date.now() < userWithoutPassword.accessCode.expiresAt) {
      setAccessCode(userWithoutPassword.accessCode);
    } else {
      setAccessCode(null);
    }
    localStorage.setItem('waplay_user', JSON.stringify(userWithoutPassword));
    return true;
  }, [showToast]);

  const register = useCallback(async (username: string, email: string, password: string, code: string): Promise<boolean> => {
    // Encontrar dono do código
    const { data: parentData } = await supabase
      .from('users')
      .select('*')
      .eq('access_code_value', code)
      .single();

    if (!parentData) {
      showToast('Código de acesso inválido.', 'error');
      return false;
    }

    const parentUser = mapUser(parentData as Record<string, unknown>);

    if (!parentUser.accessCode || Date.now() > parentUser.accessCode.expiresAt) {
      showToast('O código de acesso expirou. Solicite um novo.', 'error');
      return false;
    }

    // Verificar se já existe
    const { data: existing } = await supabase
      .from('users')
      .select('username')
      .or(`username.eq.${username},email.eq.${email}`)
      .single();

    if (existing) {
      showToast('Usuário ou e-mail já cadastrados.', 'error');
      return false;
    }

    const expiresAt = Date.now() + 3 * 24 * 60 * 60 * 1000;
    await supabase.from('users').insert({
      username, email, password, role: 'Usuário',
      parent_id: parentUser.username, expires_at: expiresAt,
    });

    return true;
  }, [showToast]);

  const promoteToMaster = useCallback(async (username: string): Promise<boolean> => {
    const { data } = await supabase.from('users').select('role').eq('username', username).single();
    if (!data) { showToast('Usuário não encontrado.', 'error'); return false; }
    if ((data as Record<string, unknown>).role === 'AdminWaplay') { showToast('Não é possível alterar o papel do AdminWaplay.', 'error'); return false; }
    await supabase.from('users').update({ role: 'Master' }).eq('username', username);
    showToast(`Usuário ${username} promovido a Master!`, 'success');
    return true;
  }, [showToast]);

  const demoteToUser = useCallback(async (username: string): Promise<boolean> => {
    const { data } = await supabase.from('users').select('role').eq('username', username).single();
    if (!data) { showToast('Usuário não encontrado.', 'error'); return false; }
    if ((data as Record<string, unknown>).role === 'AdminWaplay') { showToast('Não é possível alterar o papel do AdminWaplay.', 'error'); return false; }
    await supabase.from('users').update({ role: 'Usuário' }).eq('username', username);
    showToast(`Usuário ${username} rebaixado para Usuário comum!`, 'success');
    return true;
  }, [showToast]);

  const deleteUser = useCallback(async (username: string): Promise<boolean> => {
    const { data } = await supabase.from('users').select('role').eq('username', username).single();
    if (!data) { showToast('Usuário não encontrado.', 'error'); return false; }
    if ((data as Record<string, unknown>).role === 'AdminWaplay') { showToast('Não é possível deletar o AdminWaplay.', 'error'); return false; }
    await supabase.from('users').delete().eq('username', username);
    showToast(`Usuário ${username} removido com sucesso.`, 'success');
    return true;
  }, [showToast]);

  const updateUserCredentials = useCallback(async (username: string, newUsername: string, newPassword?: string): Promise<boolean> => {
    if (newUsername !== username) {
      const { data: existing } = await supabase.from('users').select('username').eq('username', newUsername).single();
      if (existing) { showToast('Nome de usuário já existe.', 'error'); return false; }
    }
    const updates: Record<string, string> = { username: newUsername };
    if (newPassword) updates.password = newPassword;
    await supabase.from('users').update(updates).eq('username', username);
    showToast(`Credenciais de ${username} atualizadas com sucesso!`, 'success');
    return true;
  }, [showToast]);

  const updateUserExpiration = useCallback(async (username: string, months: number, years: number = 0): Promise<boolean> => {
    if (!user || (user.role !== 'AdminWaplay' && user.role !== 'Master')) return false;
    const { data } = await supabase.from('users').select('expires_at').eq('username', username).single();
    if (!data) return false;
    const now = new Date();
    const currentExpiry = (data as Record<string, unknown>).expires_at as number | null;
    let baseDate: Date;
    if (!currentExpiry || new Date(currentExpiry) < now) {
      baseDate = now;
    } else {
      baseDate = new Date(currentExpiry);
    }
    baseDate.setMonth(baseDate.getMonth() + months);
    baseDate.setFullYear(baseDate.getFullYear() + years);
    await supabase.from('users').update({ expires_at: baseDate.getTime() }).eq('username', username);
    showToast(`Acesso do usuário ${username} atualizado para ${baseDate.toLocaleDateString()}!`, 'success');
    return true;
  }, [user, showToast]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('waplay_user');
  }, []);

  const recover = useCallback(async (email: string): Promise<boolean> => {
    const { data } = await supabase.from('users').select('username').eq('email', email).single();
    if (data) {
      showToast(`Informações de login enviadas para ${email} (Simulado)`, 'info');
      return true;
    }
    return false;
  }, [showToast]);

  // ── Consume credits ────────────────────────────────────────────────────────

  const consumeCredits = useCallback(async (productId: string, plan: string, clientName: string, isRenewal: boolean = false) => {
    if (!user) return;
    
    const matchedPlan = plans.find(p => p.name === plan);
    const duration = matchedPlan ? matchedPlan.duration : plan;
    const revenueAmount = matchedPlan && matchedPlan.price 
      ? parseFloat(matchedPlan.price.replace(/[^\d.,]/g, '').replace(',', '.')) 
      : 0;

    let creditsToConsume = 1;
    const creditMatch = duration.match(/-\s*([\d.]+)\s*créditos?/i);
    if (creditMatch) {
      creditsToConsume = parseFloat(creditMatch[1]) || 1;
    } else if (duration.includes('Trimestral Promo')) {
      creditsToConsume = 2.5;
    } else if (duration.includes('Semestral Promo')) {
      creditsToConsume = 5;
    } else if (duration.includes('Anual Promo')) {
      creditsToConsume = 10;
    } else if (duration.includes('Bimestral')) {
      creditsToConsume = 2;
    } else if (duration.includes('Trimestral')) {
      creditsToConsume = 3;
    } else if (duration.includes('Semestral')) {
      creditsToConsume = 6;
    } else if (duration.includes('Anual')) {
      creditsToConsume = 12;
    }

    const username = user.username;
    
    // Obter o produto atual do Supabase para garantir stock real
    const { data: productData, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('owner_username', username)
      .single();

    if (productError || !productData) {
      showToast('Erro ao obter dados do produto para consumo.', 'error');
      return;
    }

    const dbProduct = mapProduct(productData as Record<string, unknown>);
    const newStock = Math.max(0, dbProduct.creditStock - creditsToConsume);
    const cost = creditsToConsume * dbProduct.creditValue;

    // Atualiza estoque no banco
    const { error: updateError } = await supabase
      .from('products')
      .update({ credit_stock: newStock })
      .eq('id', productId)
      .eq('owner_username', username);

    if (updateError) {
      showToast('Erro ao atualizar estoque do produto.', 'error');
      return;
    }

    // Cria transação no banco (Saída/Custo)
    const expenseTxId = crypto.randomUUID();
    const txDate = new Date().toISOString();
    
    const { error: txError } = await supabase
      .from('transactions')
      .insert({
        id: expenseTxId,
        owner_username: username,
        type: 'saida',
        description: `Consumo de Créditos (${creditsToConsume}x) - ${dbProduct.name} - ${clientName}`,
        amount: cost,
        date: txDate,
        category: 'Custo de Créditos',
        status: 'Concluído'
      });

    if (txError) {
      showToast('Erro ao registrar transação do consumo.', 'error');
      return;
    }

    let revenueTxData: any = null;
    if (revenueAmount > 0) {
      const revenueTxId = crypto.randomUUID();
      revenueTxData = {
        id: revenueTxId,
        owner_username: username,
        type: 'entrada',
        description: `${isRenewal ? 'Renovação' : 'Venda'} de Plano (${matchedPlan?.name || plan}) - ${dbProduct.name} - ${clientName}`,
        amount: revenueAmount,
        date: txDate,
        category: 'Vendas',
        status: 'Concluído'
      };

      const { error: revenueError } = await supabase
        .from('transactions')
        .insert(revenueTxData);
        
      if (revenueError) {
        showToast('Erro ao registrar entrada de receita.', 'error');
      }
    }

    // Se salvou no banco ok, atualiza estado global
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, creditStock: newStock } : p));
    
    setTransactions(prev => {
      const newTxs: typeof prev = [
        {
          id: expenseTxId,
          type: 'saida',
          description: `Consumo de Créditos (${creditsToConsume}x) - ${dbProduct.name} - ${clientName}`,
          amount: cost,
          date: txDate,
          category: 'Custo de Créditos',
          status: 'Concluído',
        }
      ];
      if (revenueTxData) {
        newTxs.unshift({
          id: revenueTxData.id,
          type: revenueTxData.type as 'entrada' | 'saida',
          description: revenueTxData.description,
          amount: revenueTxData.amount,
          date: revenueTxData.date,
          category: revenueTxData.category,
          status: revenueTxData.status,
        });
      }
      return [...newTxs, ...prev];
    });

  }, [user, showToast, setProducts, setTransactions, plans]);

  // ── Update user avatar ────────────────────────────────────────────────────

  const updateUserAvatar = useCallback(async (avatarBase64: string) => {
    if (!user) return;
    await supabase.from('users').update({ avatar: avatarBase64 }).eq('username', user.username);
    setUser(prev => prev ? { ...prev, avatar: avatarBase64 } : prev);
  }, [user]);

  // ── Refund credits and transactions ───────────────────────────────────────

  const refundClientCredits = useCallback(async (client: Client) => {
    if (!user) return;
    
    // 1. Calcular quantos créditos foram consumidos
    const matchedPlan = plans.find(p => p.name === client.plan);
    const duration = matchedPlan ? matchedPlan.duration : client.plan;
    let creditsToRefund = 1;
    const creditMatch = duration.match(/-\s*([\d.]+)\s*créditos?/i);
    if (creditMatch) {
      creditsToRefund = parseFloat(creditMatch[1]) || 1;
    } else if (duration.includes('Trimestral Promo')) {
      creditsToRefund = 2.5;
    } else if (duration.includes('Semestral Promo')) {
      creditsToRefund = 5;
    } else if (duration.includes('Anual Promo')) {
      creditsToRefund = 10;
    } else if (duration.includes('Bimestral')) {
      creditsToRefund = 2;
    } else if (duration.includes('Trimestral')) {
      creditsToRefund = 3;
    } else if (duration.includes('Semestral')) {
      creditsToRefund = 6;
    } else if (duration.includes('Anual')) {
      creditsToRefund = 12;
    }

    // 2. Atualizar estoque do produto
    const { data: productData } = await supabase.from('products').select('*').eq('id', client.productId).single();
    if (productData) {
       const currentStock = productData.credit_stock || 0;
       const newStock = currentStock + creditsToRefund;
       await supabase.from('products').update({ credit_stock: newStock }).eq('id', client.productId);
       setProducts(prev => prev.map(p => p.id === client.productId ? { ...p, creditStock: newStock } : p));
    }

    // 3. Excluir as transações de Custo e Venda vinculadas ao nome do cliente
    const { data: txsToDelete } = await supabase.from('transactions')
        .select('id')
        .eq('owner_username', user.username)
        .like('description', `% - ${client.name}`);
        
    if (txsToDelete && txsToDelete.length > 0) {
        const txIds = txsToDelete.map(t => t.id);
        await supabase.from('transactions').delete().in('id', txIds);
        setTransactions(prev => prev.filter(t => !txIds.includes(t.id)));
    }
  }, [user, plans, setProducts, setTransactions]);

  // ── Context value ──────────────────────────────────────────────────────────

  const contextValue = useMemo(() => ({
    products, setProducts: setProductsAndSync,
    apps, setApps: setAppsAndSync,
    clients, setClients: setClientsAndSync,
    transactions, setTransactions: setTransactionsAndSync,
    plans, setPlans: setPlansAndSync,
    whatsappTemplates, setWhatsappTemplates: setTemplatesAndSync,
    pixKey, setPixKey: setPixKeyAndSync,
    consumeCredits, showToast, user, isLoaded,
    login, register, logout, recover,
    accessCode, generateAccessCode, setManualAccessCode,
    promoteToMaster, demoteToUser, deleteUser, updateUserExpiration, updateUserCredentials,
    notifications, setNotifications, sendNotification, deleteNotification, clearUserNotifications,
    theme, setTheme, toggleTheme,
    deletedNotificationIds, setDeletedNotificationIds,
    updateUserAvatar,
    refundClientCredits,
  }), [
    products, setProductsAndSync,
    apps, setAppsAndSync,
    clients, setClientsAndSync,
    transactions, setTransactionsAndSync,
    plans, setPlansAndSync,
    whatsappTemplates, setTemplatesAndSync,
    pixKey, setPixKeyAndSync,
    consumeCredits, showToast, user, isLoaded,
    login, register, logout, recover,
    accessCode, generateAccessCode, setManualAccessCode,
    promoteToMaster, demoteToUser, deleteUser, updateUserExpiration, updateUserCredentials,
    notifications, setNotifications, sendNotification, deleteNotification, clearUserNotifications,
    theme, setTheme, toggleTheme,
    deletedNotificationIds, setDeletedNotificationIds,
    updateUserAvatar,
    refundClientCredits,
  ]);

  return (
    <GlobalContext.Provider value={contextValue}>
      {children}
      {/* Global Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${
            toast.type === 'success' ? 'bg-[#202C33] border-[#00A884]/20 text-[#D1D7DB]' :
            toast.type === 'error' ? 'bg-[#202C33] border-red-500/20 text-[#D1D7DB]' :
            toast.type === 'warning' ? 'bg-[#202C33] border-amber-500/20 text-[#D1D7DB]' :
            'bg-[#202C33] border-blue-500/20 text-[#D1D7DB]'
          }`}>
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#00A884]" />}
            {toast.type === 'error' && <X className="w-5 h-5 text-red-500" />}
            {toast.type === 'warning' && <AlertCircle className="w-5 h-5 text-amber-500" />}
            {toast.type === 'info' && <MessageSquare className="w-5 h-5 text-blue-500" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}
    </GlobalContext.Provider>
  );
}

export function useGlobalContext() {
  const context = useContext(GlobalContext);
  if (context === undefined) {
    throw new Error('useGlobalContext must be used within a GlobalProvider');
  }
  return context;
}
