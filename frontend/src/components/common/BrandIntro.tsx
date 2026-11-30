/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * CINEVENUE PARTNER – PREMIUM ANIMATED BRAND INTRO
 * Official cinematic launch experience for CineVenue Entertainments Pvt Ltd.
 * 
 * EXACT 7.5-SECOND TIMELINE SPECIFICATION:
 * - 0–1.0s   : Black background with floating golden particles.
 * - 1.0–2.5s : Original transparent CineVenue logo smoothly appears with golden glow.
 * - 2.5–4.0s : Logo reveal completes with subtle cinematic shine effect.
 * - 4.0–5.5s : CINEVENUE PARTNER lettering appears elegantly.
 * - 5.5–6.5s : Tagline appears: "One Platform. Infinite Entertainment."
 * - 6.5–7.5s : Complete brand composition holds briefly (6.5–7.2s), then smoothly transitions at 7500ms.
 */

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Sparkles, ChevronRight } from 'lucide-react';

interface BrandIntroProps {
  onComplete: () => void;
  durationMs?: number; // Total animation sequence duration: exactly 7500ms
}

interface Particle {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
}

export const BrandIntro: React.FC<BrandIntroProps> = ({
  onComplete,
  durationMs = 7500
}) => {
  // Phase state:
  // 0: 0–1.0s   - Cinematic Background & Golden Particles
  // 1: 1.0–2.5s - Transparent Logo Fade-In & Golden Aura
  // 2: 2.5–4.0s - Cinematic Shine Effect
  // 3: 4.0–5.5s - CINEVENUE PARTNER Lettering Reveal
  // 4: 5.5–6.5s - Tagline "One Platform. Infinite Entertainment."
  // 5: 6.5–7.5s - Hold Full Composition (6.5–7.2s) & Smooth Dissolve (7.2–7.5s)
  const [phase, setPhase] = useState<number>(0);
  const [isDismissing, setIsDismissing] = useState<boolean>(false);

  // Check prefers-reduced-motion
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Safe dismiss callback (immediately ends intro on Skip, click, or keyboard)
  const handleDismiss = useCallback(() => {
    if (isDismissing) return;
    setIsDismissing(true);
    setPhase(5);
    setTimeout(() => {
      onComplete();
    }, prefersReducedMotion ? 50 : 250);
  }, [isDismissing, onComplete, prefersReducedMotion]);

  // Lock body scroll during intro
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Keyboard shortcut (Escape, Space, Enter to skip immediately)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDismiss]);

  // Exact 7-Second Sequence Timer Lifecycle
  useEffect(() => {
    if (prefersReducedMotion) {
      // Reduced-motion accessibility: swift 400ms transition without heavy transforms
      const t = setTimeout(() => {
        onComplete();
      }, 400);
      return () => clearTimeout(t);
    }

    // 0–1.0s: Background with floating golden particles (phase 0)

    // 1.0–2.5s: Original transparent CineVenue logo smoothly appears with a golden glow
    const t1 = setTimeout(() => {
      setPhase(1);
    }, 1000);

    // 2.5–4.0s: Logo reveal completes with subtle cinematic shine effect
    const t2 = setTimeout(() => {
      setPhase(2);
    }, 2500);

    // 4.0–5.5s: CINEVENUE PARTNER lettering appears elegantly
    const t3 = setTimeout(() => {
      setPhase(3);
    }, 4000);

    // 5.5–6.5s: Tagline appears: "One Platform. Infinite Entertainment."
    const t4 = setTimeout(() => {
      setPhase(4);
    }, 5500);

    // 6.5–7.5s: Complete brand composition holds briefly (6.5–7.2s)
    const t5 = setTimeout(() => {
      setPhase(5);
    }, 6500);

    // Begin final smooth dissolve at 7200ms (300ms transition to 7500ms)
    const t6 = setTimeout(() => {
      setIsDismissing(true);
    }, 7200);

    // Automatically transition at exactly 7500ms (7.5 seconds)
    const tFinal = setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
      clearTimeout(tFinal);
    };
  }, [durationMs, onComplete, prefersReducedMotion]);

  // 16 floating golden micro-particles
  const particles: Particle[] = useMemo(() => [
    { id: 1, left: '20%', top: '65%', size: 3, duration: 2.8, delay: 0.1 },
    { id: 2, left: '32%', top: '75%', size: 2.5, duration: 3.2, delay: 0.4 },
    { id: 3, left: '80%', top: '60%', size: 3, duration: 2.6, delay: 0.2 },
    { id: 4, left: '65%', top: '78%', size: 2, duration: 3.4, delay: 0.5 },
    { id: 5, left: '50%', top: '82%', size: 3.5, duration: 2.9, delay: 0.15 },
    { id: 6, left: '12%', top: '45%', size: 2, duration: 3.1, delay: 0.6 },
    { id: 7, left: '86%', top: '38%', size: 2.5, duration: 2.7, delay: 0.3 },
    { id: 8, left: '28%', top: '30%', size: 2, duration: 3.0, delay: 0.45 },
    { id: 9, left: '72%', top: '28%', size: 3, duration: 3.3, delay: 0.2 },
    { id: 10, left: '50%', top: '22%', size: 2, duration: 2.8, delay: 0.55 },
    { id: 11, left: '22%', top: '85%', size: 2.5, duration: 3.1, delay: 0.25 },
    { id: 12, left: '78%', top: '88%', size: 2, duration: 3.5, delay: 0.35 },
    { id: 13, left: '38%', top: '58%', size: 1.5, duration: 2.7, delay: 0.7 },
    { id: 14, left: '62%', top: '64%', size: 2, duration: 3.0, delay: 0.65 },
    { id: 15, left: '15%', top: '25%', size: 2.5, duration: 3.2, delay: 0.3 },
    { id: 16, left: '85%', top: '70%', size: 2, duration: 2.9, delay: 0.4 }
  ], []);

  return (
    <div
      role="banner"
      aria-label="CineVenue Brand Introduction"
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black overflow-hidden select-none cursor-pointer transition-opacity duration-300 ease-out ${
        isDismissing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#000000',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)'
      }}
    >
      {/* =====================================================================
          0–1 SEC: CINEMATIC BACKGROUND & AMBIENT GOLDEN GLOW
          ===================================================================== */}
      {/* Central Ambient Golden Radial Glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000 ease-in-out"
        style={{
          background: `radial-gradient(ellipse 70% 60% at 50% 46%, rgba(212, 175, 55, ${
            phase >= 1 ? '0.22' : '0.10'
          }) 0%, rgba(212, 175, 55, 0.04) 45%, rgba(0, 0, 0, 0) 75%)`,
          opacity: 1
        }}
      />

      {/* Atmospheric Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, transparent 35%, rgba(0, 0, 0, 0.9) 95%)'
        }}
      />

      {/* 0–1 SEC: Subtle Floating Golden Particles */}
      {!prefersReducedMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute rounded-full bg-gradient-to-t from-amber-400 to-yellow-200 pointer-events-none"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                boxShadow: '0 0 10px rgba(250, 204, 21, 0.75)',
                animation: `floatParticle ${p.duration}s ease-in-out infinite`,
                animationDelay: `${p.delay}s`,
                opacity: 0.8
              }}
            />
          ))}
        </div>
      )}

      {/* Skip Button (Functional throughout 7 seconds) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
        className="absolute top-6 right-6 z-20 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-gold/25 border border-white/10 hover:border-gold/50 text-[11px] font-semibold text-zinc-400 hover:text-gold transition-all duration-200 flex items-center gap-1 backdrop-blur-md cursor-pointer"
        aria-label="Skip brand intro"
      >
        <span>Skip</span>
        <ChevronRight className="w-3 h-3" />
      </button>

      {/* =====================================================================
          MAIN BRAND CONTAINER
          ===================================================================== */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 max-w-2xl mx-auto w-full">

        {/* ===================================================================
            1–2.5 SEC: TRANSPARENT CINEVENUE LOGO APPEARS WITH GOLDEN GLOW
            2.5–4.0 SEC: CINEMATIC SHINE EFFECT
            (Completely transparent background, NO black rectangular box)
            =================================================================== */}
        <div
          className={`relative transition-all duration-1000 ease-out ${
            prefersReducedMotion
              ? 'opacity-100 scale-100'
              : phase >= 1
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-3'
          }`}
        >
          {/* Standalone Transparent Logo Artwork (Clean floating gold artwork, zero halo/box) */}
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 lg:w-[420px] lg:h-[420px] max-w-[90vw] max-h-[50vh] flex items-center justify-center bg-transparent">
            <img
              src="/logo-transparent.png"
              alt="CineVenue Official Transparent Logo"
              className={`w-full h-full object-contain bg-transparent transition-all duration-700 select-none ${
                phase === 2 && !prefersReducedMotion ? 'brightness-110 drop-shadow-[0_0_16px_rgba(250,204,21,0.4)]' : ''
              }`}
              draggable={false}
              loading="eager"
            />
          </div>
        </div>

        {/* ===================================================================
            4–5.5 SEC: CINEVENUE PARTNER LETTERING APPEARS
            5.5–6.5 SEC: TAGLINE APPEARS
            =================================================================== */}
        <div className="mt-4 sm:mt-6 flex flex-col items-center gap-2.5">

          {/* 4–5.5 SEC: CINEVENUE PARTNER Lettering */}
          <div
            className={`flex items-center gap-3 sm:gap-4 transition-all duration-700 ease-out ${
              prefersReducedMotion
                ? 'opacity-100'
                : phase >= 3
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3'
            }`}
          >
            <div className="w-8 sm:w-14 h-px bg-gradient-to-r from-transparent to-amber-500/60" />
            <span className="font-cinzel text-sm sm:text-base md:text-lg font-extrabold tracking-[0.36em] sm:tracking-[0.46em] text-amber-400 uppercase drop-shadow-[0_0_15px_rgba(212,175,55,0.55)]">
              CINEVENUE PARTNER
            </span>
            <div className="w-8 sm:w-14 h-px bg-gradient-to-l from-transparent to-amber-500/60" />
          </div>

          {/* 5.5–6.5 SEC: Tagline: "One Platform. Infinite Entertainment." */}
          <div
            className={`transition-all duration-700 ease-out ${
              prefersReducedMotion
                ? 'opacity-100'
                : phase >= 4
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3'
            }`}
          >
            <p className="text-sm sm:text-base font-medium tracking-wide text-zinc-300/90 max-w-sm sm:max-w-lg mt-1">
              <span>One Platform. </span>
              <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-300 drop-shadow-[0_0_12px_rgba(212,175,55,0.4)]">
                Infinite Entertainment.
              </span>
            </p>

            {/* Platform Micro-Accent */}
            <div className="flex items-center justify-center gap-2 mt-2 text-[11px] sm:text-xs text-zinc-400/80 font-mono tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-gold/80 animate-pulse" />
              <span className="uppercase">ENTERTAINMENT TECHNOLOGY PLATFORM</span>
            </div>
          </div>

        </div>

      </div>

      {/* Bottom Cinematic Gradient Bar */}
      <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-500/40 to-transparent pointer-events-none" />
    </div>
  );
};
