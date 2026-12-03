'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Bot,
  GripHorizontal,
  RotateCcw,
  Send,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatedChatbotMascot } from '@/components/ui/AnimatedChatbotMascot';
import {
  AI_ROBOT_SIZE,
  clampRobotPosition,
  type FloatingPosition,
} from '@/components/ui/FloatingAiRobot';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { aiApi, type AiChatMessage, type AiPageContext } from '@/core/api/ai.api';

interface AiChatDrawerProps {
  open: boolean;
  robotPos: FloatingPosition | null;
  onRobotPosChange: (pos: FloatingPosition, commitStorage?: boolean) => void;
  onClose: () => void;
  pendingPrompt?: string | null;
  onPendingPromptHandled?: () => void;
}

interface UiMessage extends AiChatMessage {
  id: string;
  model?: string;
}

const CHAT_GAP = 8;
const VIEWPORT_MARGIN = 12;
const DEFAULT_CHAT_WIDTH = 356;
const DEFAULT_CHAT_HEIGHT = 500;
const MIN_CHAT_WIDTH = 290;
const MIN_CHAT_HEIGHT = 340;
const SIZE_STORAGE_KEY = 'webtexno_ai_chat_size';

interface ChatSize {
  width: number;
  height: number;
}

type ResizeCorner = 'tl' | 'tr' | 'bl' | 'br';

function getViewportSize() {
  if (typeof window === 'undefined') {
    return { vw: 1280, vh: 800 };
  }
  return { vw: window.innerWidth, vh: window.innerHeight };
}

function clampChatSize(width: number, height: number, vw: number, vh: number) {
  const maxWidth = Math.min(760, Math.max(MIN_CHAT_WIDTH, vw - VIEWPORT_MARGIN * 2));
  const maxHeight = Math.min(
    820,
    Math.max(MIN_CHAT_HEIGHT, vh - AI_ROBOT_SIZE - VIEWPORT_MARGIN * 3),
  );
  return {
    width: Math.round(Math.min(Math.max(MIN_CHAT_WIDTH, width), maxWidth)),
    height: Math.round(Math.min(Math.max(MIN_CHAT_HEIGHT, height), maxHeight)),
    maxWidth,
    maxHeight,
    vw,
    vh,
  };
}

function loadStoredChatSize(): ChatSize | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SIZE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChatSize>;
    if (typeof parsed.width === 'number' && typeof parsed.height === 'number') {
      return { width: parsed.width, height: parsed.height };
    }
  } catch {
    // Ignore invalid stored size
  }
  return null;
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
  robotPos,
  onRobotPosChange,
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
  const [placement, setPlacement] = useState<'above' | 'below'>('above');
  const [isDraggingChat, setIsDraggingChat] = useState(false);
  const [isResizingChat, setIsResizingChat] = useState(false);
  const [viewport, setViewport] = useState(getViewportSize);
  const [chatSize, setChatSize] = useState<ChatSize>({
    width: DEFAULT_CHAT_WIDTH,
    height: DEFAULT_CHAT_HEIGHT,
  });

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<UiMessage[]>([]);
  const dragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    originX: 0,
    originY: 0,
  });
  const resizeRef = useRef<{
    active: boolean;
    corner: ResizeCorner;
    startClientX: number;
    startClientY: number;
    originW: number;
    originH: number;
    originRobotX: number;
    originRobotY: number;
    originRightSide: boolean;
    originPlacement: 'above' | 'below';
  }>({
    active: false,
    corner: 'br',
    startClientX: 0,
    startClientY: 0,
    originW: DEFAULT_CHAT_WIDTH,
    originH: DEFAULT_CHAT_HEIGHT,
    originRobotX: 0,
    originRobotY: 0,
    originRightSide: true,
    originPlacement: 'above',
  });

  messagesRef.current = messages;

  useEffect(() => {
    const stored = loadStoredChatSize();
    const vp = getViewportSize();
    setViewport(vp);
    if (stored) {
      setChatSize({ width: stored.width, height: stored.height });
    }
    const updateViewport = () => setViewport(getViewportSize());
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  const dims = useMemo(
    () => clampChatSize(chatSize.width, chatSize.height, viewport.vw, viewport.vh),
    [chatSize.width, chatSize.height, viewport.vw, viewport.vh],
  );

  useEffect(() => {
    if (open && robotPos) {
      const vp = getViewportSize();
      setViewport(vp);
      const roomAbove = robotPos.y - VIEWPORT_MARGIN - CHAT_GAP;
      const roomBelow = vp.vh - (robotPos.y + AI_ROBOT_SIZE) - VIEWPORT_MARGIN - CHAT_GAP;
      setPlacement(roomAbove >= roomBelow ? 'above' : 'below');

      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [open]); // Intentionally decide side once when opening so dragging stays smooth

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

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!robotPos || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    setIsDraggingChat(true);

    dragRef.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: robotPos.x,
      originY: robotPos.y,
    };

    const clampPairedRobot = (rawX: number, rawY: number): FloatingPosition => {
      const base = clampRobotPosition(rawX, rawY);
      const minY =
        placement === 'above'
          ? Math.min(dims.height + VIEWPORT_MARGIN + CHAT_GAP, dims.vh - AI_ROBOT_SIZE - 10)
          : 10;
      const maxY =
        placement === 'below'
          ? Math.max(10, dims.vh - dims.height - AI_ROBOT_SIZE - VIEWPORT_MARGIN - CHAT_GAP)
          : dims.vh - AI_ROBOT_SIZE - 10;
      return {
        x: base.x,
        y: Math.min(Math.max(minY, base.y), maxY),
      };
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      const state = dragRef.current;
      if (!state.active) return;
      const dx = moveEvent.clientX - state.startClientX;
      const dy = moveEvent.clientY - state.startClientY;
      onRobotPosChange(clampPairedRobot(state.originX + dx, state.originY + dy), false);
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      const state = dragRef.current;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      const dx = upEvent.clientX - state.startClientX;
      const dy = upEvent.clientY - state.startClientY;
      dragRef.current.active = false;
      setIsDraggingChat(false);
      onRobotPosChange(clampPairedRobot(state.originX + dx, state.originY + dy), true);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleResizePointerDown = (
    corner: ResizeCorner,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!robotPos || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setIsResizingChat(true);

    const originRightSide = robotPos.x + AI_ROBOT_SIZE / 2 > dims.vw / 2;
    resizeRef.current = {
      active: true,
      corner,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originW: dims.width,
      originH: dims.height,
      originRobotX: robotPos.x,
      originRobotY: robotPos.y,
      originRightSide,
      originPlacement: placement,
    };

    const computeResize = (clientX: number, clientY: number) => {
      const s = resizeRef.current;
      const dx = clientX - s.startClientX;
      const dy = clientY - s.startClientY;
      const isLeft = s.corner === 'tl' || s.corner === 'bl';
      const isTop = s.corner === 'tl' || s.corner === 'tr';

      const clamped = clampChatSize(
        isLeft ? s.originW - dx : s.originW + dx,
        isTop ? s.originH - dy : s.originH + dy,
        dims.vw,
        dims.vh,
      );

      const dW = clamped.width - s.originW;
      const dH = clamped.height - s.originH;

      let nextRobotX = s.originRobotX;
      if (isLeft && !s.originRightSide) nextRobotX -= dW;
      if (!isLeft && s.originRightSide) nextRobotX += dW;

      let nextRobotY = s.originRobotY;
      if (isTop && s.originPlacement === 'below') nextRobotY -= dH;
      if (!isTop && s.originPlacement === 'above') nextRobotY += dH;

      return {
        size: { width: clamped.width, height: clamped.height },
        robot: clampRobotPosition(nextRobotX, nextRobotY),
      };
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (!resizeRef.current.active) return;
      const next = computeResize(moveEvent.clientX, moveEvent.clientY);
      setChatSize(next.size);
      onRobotPosChange(next.robot, false);
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      const next = computeResize(upEvent.clientX, upEvent.clientY);
      resizeRef.current.active = false;
      setIsResizingChat(false);
      setChatSize(next.size);
      onRobotPosChange(next.robot, true);
      try {
        localStorage.setItem(SIZE_STORAGE_KEY, JSON.stringify(next.size));
      } catch {
        // Ignore storage quota errors
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const resetChatSize = () => {
    const next = { width: DEFAULT_CHAT_WIDTH, height: DEFAULT_CHAT_HEIGHT };
    setChatSize(next);
    try {
      localStorage.setItem(SIZE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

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

  if (!robotPos) return null;

  const isRightSide = robotPos.x + AI_ROBOT_SIZE / 2 > dims.vw / 2;
  const preferredChatX = isRightSide
    ? robotPos.x + AI_ROBOT_SIZE - dims.width
    : robotPos.x;
  const chatX = Math.min(
    Math.max(VIEWPORT_MARGIN, preferredChatX),
    Math.max(VIEWPORT_MARGIN, dims.vw - dims.width - VIEWPORT_MARGIN),
  );

  const preferredChatY =
    placement === 'above'
      ? robotPos.y - dims.height - CHAT_GAP
      : robotPos.y + AI_ROBOT_SIZE + CHAT_GAP;
  const chatY = Math.min(
    Math.max(VIEWPORT_MARGIN, preferredChatY),
    Math.max(VIEWPORT_MARGIN, dims.vh - dims.height - VIEWPORT_MARGIN),
  );

  return (
    <div
      aria-hidden={!open}
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        transform: `translate3d(${chatX}px, ${chatY}px, 0)`,
      }}
      className={`fixed left-0 top-0 z-50 ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <section
        role="dialog"
        aria-label="Gemini AI telefon chat oynasi"
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.28)] backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95 ${
          isResizingChat ? 'select-none' : 'transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${placement === 'above' ? 'origin-bottom' : 'origin-top'} ${
          open ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
        }`}
      >
        {/* Corner Resize Handles (textarea-style grips on corners) */}
        <div
          onPointerDown={(e) => handleResizePointerDown('tl', e)}
          onDoubleClick={resetChatSize}
          title="Burchakdan tortib kattalashtirish/kichraytirish (2x bosish: asl o'lcham)"
          className="group absolute left-0.5 top-0.5 z-20 flex h-4 w-4 cursor-nwse-resize touch-none items-start justify-start p-1"
        >
          <svg
            viewBox="0 0 10 10"
            className="h-2.5 w-2.5 text-slate-400/75 transition group-hover:text-indigo-500"
            aria-hidden="true"
          >
            <path
              d="M1 7L7 1M1 3.5L3.5 1"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div
          onPointerDown={(e) => handleResizePointerDown('tr', e)}
          onDoubleClick={resetChatSize}
          title="Burchakdan tortib o'lchamni o'zgartirish"
          className="absolute right-0 top-0 z-20 h-4 w-4 cursor-nesw-resize touch-none"
        />
        <div
          onPointerDown={(e) => handleResizePointerDown('bl', e)}
          onDoubleClick={resetChatSize}
          title="Burchakdan tortib o'lchamni o'zgartirish"
          className="absolute bottom-0 left-0 z-20 h-4 w-4 cursor-nesw-resize touch-none"
        />
        {/* Draggable Phone Chat Header */}
        <div
          onPointerDown={handleHeaderPointerDown}
          title="Ushlab sudrab robot bilan birga ko'chirishingiz mumkin"
          className={`flex shrink-0 touch-none select-none items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-indigo-600/10 via-violet-500/5 to-transparent px-3.5 py-3 dark:border-slate-800 ${
            isDraggingChat ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-sm shadow-indigo-600/25">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  Gemini AI
                </h2>
                <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {pathname}
                </span>
              </div>
              <p className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <GripHorizontal className="h-3 w-3 text-slate-400" />
                Sudrab ko&apos;chirish mumkin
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
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Yig'ish (Esc)"
              aria-label="Chatni yig'ish"
              className="btn-press rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-3.5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center">
              <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 p-3 dark:border-indigo-900/40 dark:from-indigo-950/30 dark:via-slate-900 dark:to-violet-950/20">
                <AnimatedChatbotMascot className="h-14 w-14 shrink-0" />
                <div>
                  <div className="mb-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Assalomu alaykum{user ? `, ${user.first_name}` : ''}!
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    Saytning joriy holatini tahlil qilib beraman. Savolni bosing:
                  </p>
                </div>
              </div>

              <div className="mt-3.5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Bir bosishda demo savollar
                </p>
                <div className="grid gap-1.5">
                  {demoQuestions.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessage(prompt)}
                      className="btn-press flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/30"
                    >
                      <span>{prompt}</span>
                      <Sparkles className="h-3 w-3 shrink-0 text-indigo-400" />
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
                  className={`flex items-start gap-2 ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400'
                    }`}
                  >
                    {isUser ? (
                      <UserIcon className="h-3 w-3" />
                    ) : (
                      <Bot className="h-3 w-3" />
                    )}
                  </div>

                  <div
                    className={`max-w-[82%] rounded-2xl px-3 py-2 text-[11px] leading-relaxed ${
                      isUser
                        ? 'rounded-tr-sm bg-indigo-600 text-white shadow-xs'
                        : 'rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {!isUser && msg.model && (
                      <div className="mt-1 text-[9px] text-slate-400">{msg.model}</div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                <Bot className="h-3 w-3" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
                  <span className="ml-1">Sayt tahlil qilinmoqda...</span>
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Always-accessible One-Click Demo Prompts Strip when chatting */}
        {messages.length > 0 && (
          <div className="shrink-0 border-t border-slate-100 bg-slate-50/80 px-2.5 py-1.5 dark:border-slate-800/80 dark:bg-slate-900/80">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {demoQuestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(prompt)}
                  className="btn-press shrink-0 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[10px] font-medium text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-800/60 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Footer */}
        <div className="shrink-0 border-t border-slate-200 bg-white p-2.5 pb-3.5 pr-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-end gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 focus-within:border-indigo-400 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:bg-slate-900">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Savol yozing..."
              disabled={sending}
              className="max-h-24 min-h-[32px] flex-1 resize-none bg-transparent px-1.5 py-1 text-[11px] text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={!input.trim() || sending}
              aria-label="Yuborish"
              className="btn-press flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Classic Bottom-Right Diagonal Resize Grip */}
        <div
          onPointerDown={(e) => handleResizePointerDown('br', e)}
          onDoubleClick={resetChatSize}
          title="Burchakdan tortib kattalashtirish/kichraytirish (2x bosish: asl o'lcham)"
          className="group absolute bottom-0.5 right-0.5 z-20 flex h-5 w-5 cursor-nwse-resize touch-none items-end justify-end p-1"
        >
          <svg
            viewBox="0 0 10 10"
            className="h-2.5 w-2.5 text-slate-400 transition group-hover:text-indigo-500"
            aria-hidden="true"
          >
            <path
              d="M9 3L3 9M9 6.5L6.5 9"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>
    </div>
  );
}
