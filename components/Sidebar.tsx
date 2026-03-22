'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Users,
  Box,
  Layers,
  AppWindow,
  Receipt,
  MessageCircle,
  Settings,
  ChevronLeft,
  ChevronRight,
  UserCog,
  LogOut
} from 'lucide-react';
import Image from 'next/image';

import { useGlobalContext } from '@/contexts/GlobalContext';

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, updateUserAvatar, showToast } = useGlobalContext();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Atualiza a imagem sempre que user.avatar mudar
  useEffect(() => {
    if (user?.avatar) {
      setProfileImage(user.avatar);
    }
  }, [user?.avatar]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Imagem muito grande. Máximo 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setProfileImage(base64);
      await updateUserAvatar(base64);
      showToast('Foto de perfil atualizada!', 'success');
    };
    reader.readAsDataURL(file);
  };

  const navItems = [
    { name: 'Início', href: '/', icon: Home },
    { name: 'Clientes', href: '/clientes', icon: Users },
    { name: 'Planos', href: '/planos', icon: Layers },
    { name: 'Produtos', href: '/produtos', icon: Box },
    { name: 'Aplicativos', href: '/aplicativos', icon: AppWindow },
    { name: 'Financeiro', href: '/financeiro', icon: Receipt },
    { name: 'WhatsApp', href: '/whatsapp', icon: MessageCircle },
  ];

  const systemItems = [
    ...(user?.role === 'AdminWaplay' || user?.role === 'Master' ? [{ name: 'Gestão de Usuários', href: '/usuarios', icon: UserCog }] : []),
    { name: 'Configurações', href: '/configuracoes', icon: Settings },
  ];

  return (
    <aside 
      className={`relative bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-white/5 flex flex-col h-full shrink-0 transition-all duration-300 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-8 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 rounded-full p-1.5 text-neutral-700 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-700 z-10 transition-colors shadow-sm"
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Logo Section */}
      <div className={`p-6 flex items-center justify-center ${isCollapsed ? 'px-2' : ''}`}>
        <Link href="/" className="flex items-center justify-center transition-transform hover:scale-105">
          {isCollapsed ? (
            <Image src="/logo.png" alt="Gestor Waplay" width={44} height={44} className="object-contain rounded-xl shadow-lg" priority />
          ) : (
            <Image src="/logo.png" alt="Gestor Waplay" width={180} height={60} className="object-contain rounded-xl drop-shadow-lg" priority />
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              title={isCollapsed ? item.name : undefined}
              className={`flex items-center gap-3 py-3 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-green-500/10 border-r-4 border-green-500 text-green-500'
                  : 'text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white border-r-4 border-transparent'
              } ${isCollapsed ? 'justify-center px-0' : 'px-4'}`}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}

        {systemItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              title={isCollapsed ? item.name : undefined}
              className={`flex items-center gap-3 py-3 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-green-500/10 border-r-4 border-green-500 text-green-500'
                  : 'text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white border-r-4 border-transparent'
              } ${isCollapsed ? 'justify-center px-0' : 'px-4'}`}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-neutral-200 dark:border-white/5">
        <div className={`flex items-center ${isCollapsed ? 'flex-col gap-2' : 'gap-3'}`}>
          <div 
            className="relative w-9 h-9 shrink-0 rounded-full overflow-hidden bg-neutral-100 dark:bg-slate-800 cursor-pointer group"
            onClick={() => fileInputRef.current?.click()}
            title="Alterar foto de perfil"
          >
            <Image
              src={profileImage || `https://ui-avatars.com/api/?name=${user?.username || 'U'}&background=22c55e&color=fff&size=100`}
              alt="Perfil do Usuário"
              fill
              className="object-cover group-hover:opacity-75 transition-opacity"
              referrerPolicy="no-referrer"
              unoptimized
            />
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden flex-1">
              <p className="text-sm font-semibold truncate text-neutral-900 dark:text-white">
                {user?.username || 'Usuário'}
              </p>
              <p className="text-[10px] text-neutral-700 dark:text-slate-500 truncate leading-tight">
                {user?.role === 'AdminWaplay' ? 'Administração' : (user?.expiresAt ? `Vencimento: ${new Date(user.expiresAt).toLocaleDateString()}` : 'Sem plano')}
              </p>
            </div>
          )}
          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className={`flex items-center justify-center rounded-lg transition-colors text-neutral-700 dark:text-slate-400 hover:text-red-500 hover:bg-red-500/10 ${
              isCollapsed ? 'w-9 h-9' : 'w-8 h-8'
            }`}
            title="Sair"
          >
            <LogOut className={isCollapsed ? "w-5 h-5" : "w-4 h-4"} />
          </button>
        </div>
      </div>
    </aside>
  );
}
