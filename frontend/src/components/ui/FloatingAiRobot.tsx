'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical, Sparkles } from 'lucide-react';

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
const BUTTON_SIZE = 60;
const EDGE_PADDING = 12;

const FLOATING_DEMO_QUESTIONS = [
  'Hozirgi sahifa va sayt holatini tahlil qil',
  "Muddati o'tgan topshiriqlarni ko'rsat",
  'Bugungi shoshilinch ishlar rejasini tuz',
];

function clampPosition(x: number, y: number): Position {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(EDGE_PADDING, window.innerWidth - BUTTON_SIZE - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, window.innerHeight - BUTTON_SIZE - EDGE_PADDING);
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
        // Fallback to bottom-right if stored value is invalid
      }
      setPos(
        clampPosition(
          window.innerWidth - BUTTON_SIZE - 24,
          window.innerHeight - BUTTON_SIZE - 24,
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
          // Ignore storage quota issues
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
            isLowerHalf ? 'bottom-full mb-3' : 'top-full mt-3'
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

      {/* Draggable Animated Mini Robot Button */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        aria-label="Gemini AI robot yordamchini ochish yoki sudrab ko'chirish"
        title="Bosing: AI chat • Sudrang: joyini o'zgartirish"
        className={`group relative flex h-[60px] w-[60px] touch-none select-none items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-xl shadow-indigo-600/35 ring-2 ring-white/80 transition-transform duration-150 dark:ring-slate-800 ${
          isDragging
            ? 'scale-105 cursor-grabbing shadow-2xl'
            : 'animate-robot-bob cursor-grab hover:scale-105'
        }`}
      >
        <span
          aria-hidden="true"
          className="animate-orb-pulse pointer-events-none absolute -inset-1.5 rounded-3xl bg-indigo-500/25 blur-md"
        />

        {/* Animated Robot Character SVG */}
        <svg
          viewBox="0 0 48 48"
          className="relative h-10 w-10 drop-shadow-xs"
          fill="none"
          aria-hidden="true"
        >
          {/* Antenna */}
          <g className="animate-robot-wave">
            <line
              x1="24"
              y1="6"
              x2="24"
              y2="12"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="24" cy="5.5" r="2.6" fill="#38BDF8" />
          </g>

          {/* Ears / side pods */}
          <rect x="6.5" y="21" width="3.5" height="9" rx="1.75" fill="#C7D2FE" />
          <rect x="38" y="21" width="3.5" height="9" rx="1.75" fill="#C7D2FE" />

          {/* Robot Head */}
          <rect
            x="10"
            y="12"
            width="28"
            height="24"
            rx="8"
            fill="white"
            fillOpacity="0.96"
          />

          {/* Visor Screen */}
          <rect x="13.5" y="16.5" width="21" height="12.5" rx="5" fill="#0F172A" />

          {/* Animated Blinking Eyes */}
          <rect
            x="17.5"
            y="20.5"
            width="4"
            height="5"
            rx="2"
            fill="#38BDF8"
            className="animate-robot-blink"
          />
          <rect
            x="26.5"
            y="20.5"
            width="4"
            height="5"
            rx="2"
            fill="#38BDF8"
            className="animate-robot-blink"
          />

          {/* Little friendly smile indicator */}
          <path
            d="M19.5 31.5C21 33 27 33 28.5 31.5"
            stroke="#6366F1"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Online green status dot */}
        <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white shadow-xs dark:bg-slate-900">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      </button>
    </div>
  );
}
