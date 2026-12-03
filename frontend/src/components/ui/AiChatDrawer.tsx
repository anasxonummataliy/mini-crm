'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bot, RotateCcw, Send, Sparkles, User as UserIcon, X } from 'lucide-react';
import { AnimatedChatbotMascot } from '@/components/ui/AnimatedChatbotMascot';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { aiApi, type AiChatMessage, type AiPageContext } from '@/core/api/ai.api';

interface AiChatDrawerProps {
  open: boolean;
  onClose: () => void;
  pendingPrompt?: string | null;
  onPendingPromptHandled?: () => void;
}

interface UiMessage extends AiChatMessage {
  id: string;
  model?: string;
}

function captureSitePageContext(pathname: string): AiPageContext {
  let uiSnapshot = '';
  if (typeof document !== 'undefined') {
    const mainEl = document.querySelector('main');
    if (mainEl) {
      uiSnapshot = mainEl.innerText.replace(/\s+/g, ' ').trim().slice(0, 420);
    }
  }
  return {
    path: pathname,
    ui_snapshot: uiSnapshot,
  };
}

export function AiChatDrawer({
  open,
  onClose,
  pendingPrompt,
  onPendingPromptHandled,
}: AiChatDrawerProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<UiMessage[]>([]);

  messagesRef.current = messages;

  const demoQuestions = useMemo(() => {
    const base = [
      'Hozirgi sahifa va sayt holatini tahlil qil',
      "Muddati o'tgan topshiriqlarni ko'rsat",
      'Bugungi shoshilinch ishlar rejasini tuz',
    ];
    if (user?.role === 'admin' || user?.role === 'manager') {
      base.push('Xodimlar yuklamasi va mijozlar holatini tahlil qil');
    } else {
      base.push('Joriy CRM statistikasini qisqacha tahlil qil');
    }
    return base;
  }, [user?.role]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, open]);

  const sendMessage = useCallback(
    async (rawText?: string) => {
      const text = (rawText ?? input).trim();
      if (!text || sending) return;

      const userMsg: UiMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
      };
      const nextHistory = [...messagesRef.current, userMsg];
      setMessages(nextHistory);
      if (!rawText) setInput('');
      setSending(true);

      try {
        const payload: AiChatMessage[] = nextHistory.map(({ role, content }) => ({
          role,
          content,
        }));
        const pageContext = captureSitePageContext(pathname);
        const res = await aiApi.chat(payload, pageContext);
        const assistantMsg: UiMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          model: res.model,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gemini AI bilan bog'lanishda xatolik yuz berdi";
        showToast(msg, 'error');
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `Kechirasiz, javob olishda xatolik yuz berdi: ${msg}`,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [input, pathname, sending, showToast],
  );

  useEffect(() => {
    if (open && pendingPrompt && !sending) {
      const promptToSend = pendingPrompt;
      onPendingPromptHandled?.();
      void sendMessage(promptToSend);
    }
  }, [open, pendingPrompt, sending, onPendingPromptHandled, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const handleClear = () => {
    setMessages([]);
    inputRef.current?.focus();
  };

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 flex justify-end transition-[visibility] duration-300 ${
        open ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/45 backdrop-blur-xs transition-opacity duration-300 ease-out ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-label="Gemini AI yordamchi"
        className={`relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl transform-gpu transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:border-slate-800 dark:bg-slate-900 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-indigo-600/25">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Gemini AI Yordamchi
                </h2>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Sayt tahlili
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Joriy sahifa ({pathname}) va CRM holati asosida
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                title="Suhbatni tozalash"
                aria-label="Suhbatni tozalash"
                className="btn-press rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Yopish (Esc)"
              aria-label="Chatni yopish"
              className="btn-press rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center py-4">
              <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 p-4 dark:border-indigo-900/40 dark:from-indigo-950/30 dark:via-slate-900 dark:to-violet-950/20">
                <AnimatedChatbotMascot className="h-16 w-16 shrink-0" />
                <div>
                  <div className="mb-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                    Assalomu alaykum{user ? `, ${user.first_name}` : ''}!
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Men saytning joriy sahifasi va CRM ma&apos;lumotlaringizni tahlil
                    qilib beraman. Quyidagi demo savollardan birini bosing:
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Bir bosishda demo savollar
                </p>
                <div className="grid gap-2">
                  {demoQuestions.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessage(prompt)}
                      className="btn-press flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/30"
                    >
                      <span>{prompt}</span>
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400'
                    }`}
                  >
                    {isUser ? (
                      <UserIcon className="h-3.5 w-3.5" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" />
                    )}
                  </div>

                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'rounded-tr-sm bg-indigo-600 text-white shadow-xs'
                        : 'rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {!isUser && msg.model && (
                      <div className="mt-1.5 text-[10px] text-slate-400">
                        {msg.model}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                <Bot className="h-3.5 w-3.5" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
                  <span className="ml-1">Sayt va CRM tahlil qilinmoqda...</span>
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Always-accessible One-Click Demo Prompts Strip when chatting */}
        {messages.length > 0 && (
          <div className="shrink-0 border-t border-slate-100 bg-slate-50/80 px-3 py-2 dark:border-slate-800/80 dark:bg-slate-900/80">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {demoQuestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(prompt)}
                  className="btn-press shrink-0 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-800/60 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Footer */}
        <div className="shrink-0 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-400 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:bg-slate-900">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="CRM bo'yicha savol yozing..."
              disabled={sending}
              className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={!input.trim() || sending}
              aria-label="Yuborish"
              className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
            <span>Enter — yuborish, Shift+Enter — yangi qator</span>
            <span>⌘J / Esc</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
