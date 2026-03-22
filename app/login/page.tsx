'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGlobalContext } from '@/contexts/GlobalContext';
import { LogIn, UserPlus, KeyRound, Mail, User, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Image from 'next/image';

type AuthMode = 'login' | 'register' | 'recover';

export default function LoginPage() {
  const { user, login, register, recover, showToast } = useGlobalContext();
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accessCodeInput, setAccessCodeInput] = useState('');

  useEffect(() => {
    if (user) {
      router.push('/');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    try {
      if (mode === 'login') {
        const success = await login(username, password);
        if (success) {
          showToast('Bem-vindo de volta!', 'success');
          router.push('/');
        } else {
          showToast('Usuário ou senha incorretos.', 'error');
        }
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          showToast('As senhas não coincidem.', 'error');
          setIsLoading(false);
          return;
        }
        const success = await register(username, email, password, accessCodeInput);
        if (success) {
          showToast('Cadastro realizado com sucesso! Faça login para continuar.', 'success');
          setMode('login');
          setPassword('');
          setConfirmPassword('');
        } else {
          showToast('Usuário ou e-mail já cadastrados.', 'error');
        }
      } else if (mode === 'recover') {
        const success = await recover(email);
        if (success) {
          setMode('login');
        } else {
          showToast('E-mail não encontrado em nossa base.', 'error');
        }
      }
    } catch (error) {
      showToast('Ocorreu um erro inesperado.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4 selection:bg-[#00A884]/30 selection:text-[#00A884]">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#00A884]/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md z-10"
      >
        <div className="bg-[#202C33] border border-white/5 rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="p-8 text-center border-b border-white/5 bg-white/5 flex flex-col items-center">
            <div className="mb-2">
              <Image src="/logo.png" alt="Gestor Waplay Logo" width={180} height={180} className="object-contain rounded-2xl drop-shadow-2xl" priority />
            </div>
            <p className="text-slate-400 text-sm mt-2">
              {mode === 'login' && 'Acesse sua conta para gerenciar suas assinaturas'}
              {mode === 'register' && 'Crie sua conta e comece a automatizar hoje'}
              {mode === 'recover' && 'Recupere seu acesso através do seu e-mail'}
            </p>
          </div>

          {/* Form */}
          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  {/* Username Field */}
                  {(mode === 'login' || mode === 'register') && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                        Usuário
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <User className="h-5 w-5 text-slate-500 group-focus-within:text-[#00A884] transition-colors" />
                        </div>
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="block w-full pl-12 pr-4 py-3.5 bg-[#2A3942] border border-transparent focus:border-[#00A884]/50 rounded-2xl text-[#D1D7DB] placeholder-slate-500 focus:ring-4 focus:ring-[#00A884]/10 outline-none transition-all"
                          placeholder="Seu nome de usuário"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Field */}
                  {(mode === 'register' || mode === 'recover') && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                        E-mail
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <Mail className="h-5 w-5 text-slate-500 group-focus-within:text-[#00A884] transition-colors" />
                        </div>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="block w-full pl-12 pr-4 py-3.5 bg-[#2A3942] border border-transparent focus:border-[#00A884]/50 rounded-2xl text-[#D1D7DB] placeholder-slate-500 focus:ring-4 focus:ring-[#00A884]/10 outline-none transition-all"
                          placeholder="seu@email.com"
                        />
                      </div>
                    </div>
                  )}

                  {/* Password Field */}
                  {(mode === 'login' || mode === 'register') && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                          Senha
                        </label>
                        {mode === 'login' && (
                          <button 
                            type="button"
                            onClick={() => setMode('recover')}
                            className="text-xs font-medium text-[#00A884] hover:text-[#00A884]/80 transition-colors"
                          >
                            Esqueceu a senha?
                          </button>
                        )}
                      </div>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-[#00A884] transition-colors" />
                        </div>
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="block w-full pl-12 pr-4 py-3.5 bg-[#2A3942] border border-transparent focus:border-[#00A884]/50 rounded-2xl text-[#D1D7DB] placeholder-slate-500 focus:ring-4 focus:ring-[#00A884]/10 outline-none transition-all"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  )}

                  {/* Confirm Password Field */}
                  {mode === 'register' && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                        Confirmar Senha
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-[#00A884] transition-colors" />
                        </div>
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="block w-full pl-12 pr-4 py-3.5 bg-[#2A3942] border border-transparent focus:border-[#00A884]/50 rounded-2xl text-[#D1D7DB] placeholder-slate-500 focus:ring-4 focus:ring-[#00A884]/10 outline-none transition-all"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  )}

                  {/* Access Code Field */}
                  {mode === 'register' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                          Código de Acesso (6 dígitos)
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <KeyRound className="h-5 w-5 text-slate-500 group-focus-within:text-[#00A884] transition-colors" />
                          </div>
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={accessCodeInput}
                            onChange={(e) => setAccessCodeInput(e.target.value.replace(/\D/g, ''))}
                            className="block w-full pl-12 pr-4 py-3.5 bg-[#2A3942] border border-transparent focus:border-[#00A884]/50 rounded-2xl text-[#D1D7DB] placeholder-slate-500 focus:ring-4 focus:ring-[#00A884]/10 outline-none transition-all"
                            placeholder="000000"
                          />
                        </div>
                      </div>
                      
                      <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                        <p className="text-xs text-green-400 text-center font-medium leading-relaxed">
                          Ao se cadastrar, você ganha 3 dias de acesso gratuito automaticamente!
                        </p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 px-6 bg-[#00A884] hover:bg-[#00A884]/90 disabled:bg-[#00A884]/50 text-black font-bold rounded-2xl shadow-lg shadow-[#00A884]/10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' && 'Entrar'}
                    {mode === 'register' && 'Criar Conta'}
                    {mode === 'recover' && 'Enviar Instruções'}
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer Actions */}
            <div className="mt-8 pt-6 border-t border-white/5 flex flex-col items-center gap-4">
              {mode === 'login' ? (
                <p className="text-sm text-slate-400">
                  Não tem uma conta?{' '}
                  <button 
                    onClick={() => setMode('register')}
                    className="font-bold text-[#00A884] hover:underline"
                  >
                    Cadastre-se
                  </button>
                </p>
              ) : (
                <button 
                  onClick={() => setMode('login')}
                  className="text-sm font-bold text-[#00A884] hover:underline flex items-center gap-2"
                >
                  Voltar para o Login
                </button>
              )}
              
              {mode !== 'recover' && (
                <button 
                  onClick={() => setMode('recover')}
                  className="text-xs text-slate-500 hover:text-slate-400 transition-colors"
                >
                  Problemas para acessar? Recuperar login
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Brand Footer */}
        <p className="mt-8 text-center text-slate-500 text-xs">
          &copy; 2026 Waplay. Todos os direitos reservados.
        </p>
      </motion.div>
    </div>
  );
}
