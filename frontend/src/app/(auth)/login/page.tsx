'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/core/api/httpClient';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@webtexno.uz',
    password: 'password123',
    style: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
  },
  {
    label: 'Menejer',
    email: 'manager@webtexno.uz',
    password: 'password123',
    style: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  },
  {
    label: 'Xodim',
    email: 'employee@webtexno.uz',
    password: 'password123',
    style: 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200',
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login({ email: loginEmail.trim(), password: loginPassword });
      router.replace('/dashboard');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Tizimga kirishda xatolik yuz berdi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email va parolni kiriting.');
      return;
    }
    await performLogin(email, password);
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    await performLogin(demoEmail, demoPassword);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4">
      {/* LabbayAI-style ambient glowing orbs */}
      <div className="animate-orb-pulse pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
      <div
        className="animate-orb-pulse pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
        style={{ animationDelay: '1.8s' }}
      />

      <div className="fixed right-5 top-5 z-20">
        <ThemeToggle />
      </div>

      <div className="animate-dialog-in relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Tizimga kirish</h1>
            <p className="text-xs text-slate-500">Webtexno Mini CRM platformasi</p>
          </div>
        </div>

        {error && (
          <div className="animate-pop-in mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email manzil
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@webtexno.uz"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Parol
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-full bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Kirilmoqda...' : 'Kirish'}
          </button>
        </form>

        {/* Demo Login */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Shield className="h-3.5 w-3.5 text-indigo-500" />
            <span>Demo kirish (1 bosishda):</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin(acc.email, acc.password)}
                className={`btn-press rounded-full border px-2.5 py-2 text-xs font-semibold disabled:opacity-50 ${acc.style}`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          Yangi hisoblar faqat Super Admin yoki Admin tomonidan yaratiladi.
        </p>
      </div>
    </div>
  );
}
