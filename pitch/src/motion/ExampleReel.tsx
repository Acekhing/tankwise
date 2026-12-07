import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadSans} from '@remotion/google-fonts/Inter';
import {loadFont as loadDisplay} from '@remotion/google-fonts/Bangers';
import {clamp, Format, gridFromBpm, rng, spring, SPRING, stagger, swapAlpha, track, unit} from './lib';

const {fontFamily: SANS} = loadSans('normal', {weights: ['500', '700', '800'], subsets: ['latin']});
const {fontFamily: DISPLAY} = loadDisplay('normal', {weights: ['400'], subsets: ['latin']});

// Example 12s reel showing the house patterns: kinetic hook, one container morphing through
// states with a cursor, staggered grid, number punch, logo lockup. Copy it per film and replace
// the shots, copy and brand with the product's own.
export type ReelProps = {format: Format; brand: {name: string; accent: string; bg: string; ink: string}; music?: string};

const BEATS = gridFromBpm(120, 12, 0); // every shot change lands on BEATS.beats

export const ExampleReel: React.FC<ReelProps> = ({format, brand, music}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const u = unit(format); // 1% of short side
  const cx = width / 2;
  const cy = height / 2;

  const shots: {from: number; to: number; draw: (s: number) => React.ReactNode}[] = [
    // 0-2s HOOK: problem in huge kinetic type, words slam in on beats
    {
      from: 0, to: 2,
      draw: (s) => (
        <div style={{position: 'absolute', left: 8 * u, right: 8 * u, top: cy - 30 * u}}>
          {['SHIP', 'IT', 'FASTER.'].map((w, i) => {
            const p = spring(s - BEATS.beats[i], ...SPRING.snappy);
            return (
              <div key={w} style={{fontFamily: DISPLAY, fontSize: (i === 2 ? 22 : 18) * u, lineHeight: 0.9, color: i === 2 ? brand.accent : brand.ink,
                transform: `translateY(${(1 - p) * 12 * u}px) scale(${0.85 + 0.15 * p})`, opacity: clamp(p * 3), transformOrigin: 'left bottom'}}>
                {w}
              </div>
            );
          })}
        </div>
      ),
    },
    // 2-6s ONE CONTAINER, many states: button -> loader -> success, cursor drives each change
    {
      from: 2, to: 6,
      draw: (s) => {
        const k: [number, number][] = [[0, 30], [1.0, 12], [2.2, 44]]; // width in u
        const w = track(s, k, ...SPRING.ui) * u;
        const h = track(s, [[0, 9], [1.0, 12], [2.2, 30]], ...SPRING.ui) * u;
        const r = track(s, [[0, 4.5], [1.0, 6], [2.2, 3]], ...SPRING.ui) * u;
        const curX = track(s, [[0, 30], [0.5, 4], [1.9, 4]], ...SPRING.snappy) * u;
        const curY = track(s, [[0, 25], [0.5, 2], [1.9, 2]], ...SPRING.snappy) * u;
        const press = 1 - 0.08 * Math.max(0, Math.sin(clamp((s - 0.85) / 0.15) * Math.PI));
        return (
          <>
            <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, borderRadius: r, background: brand.accent,
              transform: `scale(${press})`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
              <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 3.6 * u, color: brand.bg, opacity: swapAlpha(s, -1, 1.0)}}>Get started</span>
              <div style={{position: 'absolute', width: 5 * u, height: 5 * u, borderRadius: '50%', border: `${0.7 * u}px solid ${brand.bg}`,
                borderTopColor: 'transparent', transform: `rotate(${s * 540}deg)`, opacity: swapAlpha(s, 1.0, 2.2)}} />
              <span style={{position: 'absolute', fontFamily: SANS, fontWeight: 800, fontSize: 5 * u, color: brand.bg, opacity: swapAlpha(s, 2.2, 9)}}>✓ Done</span>
            </div>
            <svg style={{position: 'absolute', left: cx + curX, top: cy + curY, width: 5 * u, height: 5 * u}} viewBox="0 0 24 24">
              <path d="M3 2l7 19 2.5-7.5L20 11z" fill={brand.ink} stroke={brand.bg} strokeWidth={1.2} />
            </svg>
          </>
        );
      },
    },
    // 6-9s STAGGERED GRID + number punch
    {
      from: 6, to: 9,
      draw: (s) => {
        const r = rng(7);
        const cols = format === 'wide' ? 10 : 6;
        const cell = (format === 'wide' ? 7 : 12) * u;
        const n = cols * 4;
        const gx = cx - (cols * cell) / 2;
        const gy = cy - 2 * cell;
        const num = Math.round(track(s, [[0, 0], [0.6, 87]], ...SPRING.heavy));
        return (
          <>
            {Array.from({length: n}).map((_, i) => {
              const p = stagger(s - r() * 0.15, i, 0.025);
              const hot = i % 7 === 3;
              return <div key={i} style={{position: 'absolute', left: gx + (i % cols) * cell + cell * 0.1, top: gy + Math.floor(i / cols) * cell + cell * 0.1,
                width: cell * 0.8, height: cell * 0.8, borderRadius: cell * 0.18, background: hot ? brand.accent : brand.ink, opacity: 0.15 + 0.85 * p * (hot ? 1 : 0.25),
                transform: `scale(${p})`}} />;
            })}
            <div style={{position: 'absolute', width: '100%', top: cy - 14 * u, textAlign: 'center', fontFamily: DISPLAY, fontSize: 30 * u, color: brand.ink,
              opacity: clamp((s - 0.5) * 4), textShadow: `0 ${u}px ${4 * u}px ${brand.bg}`}}>{num}%</div>
          </>
        );
      },
    },
    // 9-12s LOGO LOCKUP + CTA
    {
      from: 9, to: 12,
      draw: (s) => {
        const p = spring(s, ...SPRING.heavy);
        const bar = spring(s - 0.35, ...SPRING.snappy);
        return (
          <div style={{position: 'absolute', width: '100%', top: cy - 10 * u, textAlign: 'center'}}>
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 14 * u, letterSpacing: '-0.05em', color: brand.ink, transform: `scale(${0.9 + 0.1 * p})`, opacity: clamp(p * 2)}}>
              {brand.name}
            </div>
            <div style={{margin: `${2 * u}px auto 0`, width: 40 * u * bar, height: 1.2 * u, background: brand.accent}} />
            <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 4 * u, color: brand.ink, opacity: clamp((s - 0.6) * 3), marginTop: 3 * u}}>Try it free →</div>
          </div>
        );
      },
    },
  ];

  return (
    <AbsoluteFill style={{background: brand.bg, overflow: 'hidden'}}>
      {shots.map((sh, i) => (t >= sh.from && t < sh.to ? <React.Fragment key={i}>{sh.draw(t - sh.from)}</React.Fragment> : null))}
      {music ? <Audio src={staticFile(music)} /> : null}
    </AbsoluteFill>
  );
};
