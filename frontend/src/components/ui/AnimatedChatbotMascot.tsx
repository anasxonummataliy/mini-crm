'use client';

import React, { useId } from 'react';

interface AnimatedChatbotMascotProps {
  className?: string;
  paused?: boolean;
}

/**
 * Multi-layer 3D-shaded animated AI chatbot mascot inspired by LottieFiles
 * AI chatbot loops: levitating capsule robot, synced floor shadow, waving hand,
 * expressive glancing/blinking visor eyes, chat dots bubble, and sparkles.
 */
export function AnimatedChatbotMascot({
  className = 'h-20 w-20',
  paused = false,
}: AnimatedChatbotMascotProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#A855F7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`${uid}-shell`} x1="28" y1="20" x2="90" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>

        <linearGradient id={`${uid}-visor`} x1="34" y1="36" x2="86" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="60%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>

        <linearGradient id={`${uid}-accent`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="50%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>

        <linearGradient id={`${uid}-eye`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>

        <filter id={`${uid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient AI Aura */}
      <circle cx="60" cy="56" r="46" fill={`url(#${uid}-aura)`} />

      {/* Synced Levitation Floor Shadow */}
      <ellipse
        cx="60"
        cy="106"
        rx="24"
        ry="5.5"
        fill="#312E81"
        className={paused ? 'opacity-30' : 'animate-bot-shadow'}
      />

      {/* Main Floating Character Group */}
      <g className={paused ? '' : 'animate-bot-float'}>
        {/* Twinkling Orbit Sparkles */}
        <path
          d="M19 31L21 26L23 31L28 33L23 35L21 40L19 35L14 33L19 31Z"
          fill="#38BDF8"
          className={paused ? '' : 'animate-bot-sparkle'}
        />
        <path
          d="M99 74L100.5 70.5L102 74L105.5 75.5L102 77L100.5 80.5L99 77L95.5 75.5L99 74Z"
          fill="#F472B6"
          className={paused ? '' : 'animate-bot-sparkle-delay'}
        />

        {/* Floating Mini Speech Bubble with Typing Dots */}
        <g transform="translate(80, 14)">
          <rect
            x="0"
            y="0"
            width="28"
            height="17"
            rx="8.5"
            fill={`url(#${uid}-accent)`}
          />
          <path d="M5 14L2 20L10 15.5Z" fill="#7C3AED" />
          <circle
            cx="8.5"
            cy="8.5"
            r="1.7"
            fill="white"
            className={paused ? '' : 'animate-bot-dot-1'}
          />
          <circle
            cx="14"
            cy="8.5"
            r="1.7"
            fill="white"
            className={paused ? '' : 'animate-bot-dot-2'}
          />
          <circle
            cx="19.5"
            cy="8.5"
            r="1.7"
            fill="white"
            className={paused ? '' : 'animate-bot-dot-3'}
          />
        </g>

        {/* Antenna */}
        <g className={paused ? '' : 'animate-bot-antenna'}>
          <line
            x1="60"
            y1="14"
            x2="60"
            y2="25"
            stroke="#6366F1"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="12"
            r="4.5"
            fill="#38BDF8"
            filter={`url(#${uid}-glow)`}
          />
          <circle cx="58.6" cy="10.7" r="1.4" fill="white" />
        </g>

        {/* Left Waving Arm */}
        <g className={paused ? '' : 'animate-bot-hand-wave'}>
          <rect
            x="16"
            y="54"
            width="13"
            height="22"
            rx="6.5"
            transform="rotate(22 22 65)"
            fill={`url(#${uid}-accent)`}
          />
          <circle cx="19" cy="54" r="5" fill="#E0E7FF" />
        </g>

        {/* Right Resting Arm */}
        <rect
          x="90"
          y="61"
          width="12"
          height="20"
          rx="6"
          transform="rotate(-14 96 71)"
          fill={`url(#${uid}-accent)`}
        />

        {/* Bot Capsule Body */}
        <rect
          x="36"
          y="67"
          width="48"
          height="29"
          rx="14.5"
          fill={`url(#${uid}-shell)`}
          stroke="#C7D2FE"
          strokeWidth="1.5"
        />
        {/* Glowing Core Chest Badge */}
        <rect x="49" y="75" width="22" height="12" rx="6" fill="#E0E7FF" />
        <circle
          cx="60"
          cy="81"
          r="3.8"
          fill={`url(#${uid}-accent)`}
          filter={`url(#${uid}-glow)`}
        />

        {/* Side Ear Pods */}
        <rect x="24.5" y="41" width="7" height="18" rx="3.5" fill={`url(#${uid}-accent)`} />
        <rect x="88.5" y="41" width="7" height="18" rx="3.5" fill={`url(#${uid}-accent)`} />

        {/* Rounded Glossy Robot Head */}
        <rect
          x="29"
          y="23"
          width="62"
          height="48"
          rx="22"
          fill={`url(#${uid}-shell)`}
          stroke="#C7D2FE"
          strokeWidth="1.6"
        />
        {/* Top Specular Gloss Highlight */}
        <path
          d="M41 29.5C47 26.5 73 26.5 79 29.5"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Dark Glassy Visor Screen */}
        <rect
          x="36"
          y="33"
          width="48"
          height="29"
          rx="13"
          fill={`url(#${uid}-visor)`}
        />
        {/* Subtle Visor Reflection */}
        <path
          d="M42 37.5H57"
          stroke="white"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.22"
        />

        {/* Expressive Glancing & Blinking Cyan Eyes */}
        <g className={paused ? '' : 'animate-bot-glance'}>
          <rect
            x="45.5"
            y="40.5"
            width="7"
            height="10.5"
            rx="3.5"
            fill={`url(#${uid}-eye)`}
            filter={`url(#${uid}-glow)`}
            className={paused ? '' : 'animate-bot-blink'}
          />
          <rect
            x="67.5"
            y="40.5"
            width="7"
            height="10.5"
            rx="3.5"
            fill={`url(#${uid}-eye)`}
            filter={`url(#${uid}-glow)`}
            className={paused ? '' : 'animate-bot-blink'}
          />
          {/* Tiny eye shine glints */}
          <circle cx="48" cy="43.5" r="1.3" fill="white" opacity="0.9" />
          <circle cx="70" cy="43.5" r="1.3" fill="white" opacity="0.9" />

          {/* Friendly Happy Mouth */}
          <path
            d="M54 55C56.5 57.8 63.5 57.8 66 55"
            stroke="#67E8F9"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}
