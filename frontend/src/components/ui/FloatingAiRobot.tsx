'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical, Sparkles } from 'lucide-react';
import { AnimatedChatbotMascot } from '@/components/ui/AnimatedChatbotMascot';

interface FloatingAiRobotProps {
  hidden?: boolean;
  onOpenChat: () => void;
  onQuickPrompt: (prompt: string) => void;
}

interface Position {
  x: number;
  y: number;
}

const STORAGE_KEY = 'webtexno_ai_robot_pos';
const MASCOT_SIZE = 92;
const EDGE_PADDING = 10;

const FLOATING_DEMO_QUESTIONS = [
  'Hozirgi sahifa va sayt holatini tahlil qil',
  "Muddati o'tgan topshiriqlarni ko'rsat",
  'Bugungi shoshilinch ishlar rejasini tuz',
];

function clampPosition(x: number, y: number): Position {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(EDGE_PADDING, window.innerWidth - MASCOT_SIZE - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, window.innerHeight - MASCOT_SIZE - EDGE_PADDING);
  return {
    x: Math.min(Math.max(EDGE_PADDING, x), maxX),
    y: Math.min(Math.max(EDGE_PADDING, y), maxY),
  };
}

export function FloatingAiRobot({
  hidden = false,
  onOpenChat,
  onQuickPrompt,
}: FloatingAiRobotProps) {
  const [pos, setPos] = useState<Position | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const hoverTimeoutRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    const loadInitialPosition = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Position>;
          if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
            setPos(clampPosition(parsed.x, parsed.y));
            return;
          }
        }
      } catch {
        // Fallback to bottom-right if stored position is invalid
      }
      setPos(
        clampPosition(
          window.innerWidth - MASCOT_SIZE - 18,
          window.innerHeight - MASCOT_SIZE - 18,
        ),
      );
    };

    loadInitialPosition();

    const handleResize = () => {
      setPos((prev) => (prev ? clampPosition(prev.x, prev.y) : prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  }, []);

  const handleMouseEnter = () => {
    if (isDragging) return;
    clearHoverTimer();
    setMenuOpen(true);
  };

  const handleMouseLeave = () => {
    clearHoverTimer();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setMenuOpen(false);
    }, 160);
  };

  useEffect(() => {
    return () => clearHoverTimer();
  }, [clearHoverTimer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pos || e.button !== 0) return;
    e.preventDefault();
    clearHoverTimer();
    setMenuOpen(false);

    dragStateRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.active) return;

      const dx = moveEvent.clientX - state.startClientX;
      const dy = moveEvent.clientY - state.startClientY;
      if (!state.moved && Math.hypot(dx, dy) > 6) {
        state.moved = true;
        setIsDragging(true);
      }
      if (state.moved) {
        const nextPos = clampPosition(state.originX + dx, state.originY + dy);
        setPos(nextPos);
      }
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      const state = dragStateRef.current;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      const dx = upEvent.clientX - state.startClientX;
      const dy = upEvent.clientY - state.startClientY;
      const didMove = state.moved;

      dragStateRef.current.active = false;
      setIsDragging(false);

      if (didMove) {
        const finalPos = clampPosition(state.originX + dx, state.originY + dy);
        setPos(finalPos);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(finalPos));
        } catch {
          // Ignore storage quota errors
        }
      } else {
        onOpenChat();
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  if (!pos || hidden) return null;

  const isLowerHalf =
    typeof window !== 'undefined' ? pos.y > window.innerHeight * 0.5 : true;
  const isRightHalf =
    typeof window !== 'undefined' ? pos.x > window.innerWidth * 0.5 : true;

  return (
    <div
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="fixed left-0 top-0 z-40"
    >
      {/* Edge-aware floating one-click demo prompts card */}
      {menuOpen && !isDragging && (
        <div
          className={`animate-pop-in absolute z-40 w-64 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-2xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 ${
            isLowerHalf ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${isRightHalf ? 'right-0' : 'left-0'}`}
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-3 w-3" />
              Tezkor AI savollar
            </span>
            <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
              <GripVertical className="h-3 w-3" />
              Sudrash mumkin
            </span>
          </div>

          <div className="space-y-1.5">
            {FLOATING_DEMO_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onQuickPrompt(question);
                }}
                className="btn-press block w-full rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-2 text-left text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/40"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Free-floating Draggable Animated Lottie-style Chatbot Mascot */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        aria-label="Gemini AI robot yordamchini ochish yoki sudrab ko'chirish"
        title="Bosing: AI chat • Sudrang: joyini o'zgartirish"
        className={`group relative flex h-[92px] w-[92px] touch-none select-none items-center justify-center rounded-full bg-transparent transition-transform duration-150 focus:outline-none ${
          isDragging ? 'scale-105 cursor-grabbing' : 'cursor-grab hover:scale-105'
        }`}
      >
        <AnimatedChatbotMascot
          className="h-[92px] w-[92px] drop-shadow-[0_12px_20px_rgba(79,70,229,0.28)]"
          paused={isDragging}
        />
      </button>
    </div>
  );
}
