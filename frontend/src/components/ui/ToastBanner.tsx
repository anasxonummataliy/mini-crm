'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastItem {
  message: string;
  type: 'success' | 'error';
}

interface ToastBannerProps {
  toast: ToastItem | null;
  onClose: () => void;
}

export function ToastBanner({ toast, onClose }: ToastBannerProps) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      )}
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        className="ml-2 rounded p-0.5 hover:bg-black/5"
        aria-label="Yopish"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
