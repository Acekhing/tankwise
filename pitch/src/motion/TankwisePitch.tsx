import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadSans} from '@remotion/google-fonts/PlusJakartaSans';
import {clamp, Format, gridFromBpm, spring, SPRING, swapAlpha, track, unit} from './lib';
import {Cursor} from './figmaKit';

const {fontFamily: SANS} = loadSans('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export type PitchProps = {
  format: Format;
  brand: {name: string; accent: string; bg: string; ink: string; navy: string; bad: string};
};

const DUR = 28;
const BEATS = gridFromBpm(100, DUR, 0);
const SRC_W = 1440;
const SRC_H = 900;

const asset = (name: string) => staticFile(`tankwise/${name}`);

/** Highlight box in source screenshot pixels — rides with the camera. */
const Mark: React.FC<{
  box: [number, number, number, number]; // x,y,w,h in source px
  color: string;
  s: number;
  tin: number;
  tout?: number;
}> = ({box, color, s, tin, tout}) => {
  const p = spring(s - tin, ...SPRING.ui);
  const [x, y, w, h] = box;
  const fadeOut = tout == null ? 1 : clamp((tout - s) / 0.22);
  const opacity = clamp(p * 2.4) * 0.94 * fadeOut;
  if (opacity <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - 2,
        top: y - 2,
        width: w + 4,
        height: h + 4,
        borderRadius: 12,
        border: `2.5px solid ${color}`,
        boxShadow: `0 0 0 ${4 * p}px ${color}1a`,
        background: `${color}0a`,
        opacity,
        transform: `scale(${0.98 + 0.02 * p})`,
        transformOrigin: 'center center',
        pointerEvents: 'none',
      }}
    />
  );
};

/** Full-screen product shot with camera pan/zoom into source pixel coords. */
const Cam: React.FC<{
  src: string;
  s: number;
  scaleKeys: [number, number][];
  xKeys: [number, number][]; // focus X in source px
  yKeys: [number, number][]; // focus Y in source px
  width: number;
  height: number;
  radius?: number;
  children?: React.ReactNode;
}> = ({src, s, scaleKeys, xKeys, yKeys, width, height, radius = 18, children}) => {
  const scale = track(s, scaleKeys, ...SPRING.ui);
  const fx = track(s, xKeys, ...SPRING.ui);
  const fy = track(s, yKeys, ...SPRING.ui);
  const fit = Math.max(width / SRC_W, height / SRC_H);
  const k = fit * scale;
  const left = width / 2 - fx * k;
  const top = height / 2 - fy * k;
  const layer: React.CSSProperties = {
    position: 'absolute',
    left,
    top,
    width: SRC_W * k,
    height: SRC_H * k,
  };
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        borderRadius: radius,
        boxShadow: '0 40px 100px -40px rgba(11,26,47,.45)',
      }}
    >
      <Img src={src} style={layer} />
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width: SRC_W,
          height: SRC_H,
          transform: `scale(${k})`,
          transformOrigin: '0 0',
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Caption lives in the rail under the product shot — never overlays UI/marks. */
const Caption: React.FC<{
  s: number;
  tin: number;
  tout: number;
  text: string;
  sub?: string;
  u: number;
  brand: PitchProps['brand'];
  accent?: boolean;
}> = ({s, tin, tout, text, sub, u, brand, accent}) => {
  const a = swapAlpha(s, tin, tout);
  const p = spring(s - tin, ...SPRING.heavy);
  if (a <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        opacity: a,
        transform: `translateY(${(1 - p) * 1.8 * u}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'inline-block',
          maxWidth: '88%',
          background: 'rgba(11,26,47,.96)',
          color: '#fff',
          padding: `${1.6 * u}px ${2.4 * u}px`,
          borderRadius: 1.2 * u,
          borderLeft: `${0.55 * u}px solid ${accent ? brand.bad : brand.accent}`,
          boxShadow: '0 10px 28px rgba(11,26,47,.28)',
        }}
      >
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 2.7 * u, letterSpacing: '-0.03em', lineHeight: 1.2}}>
          {text}
        </div>
        {sub ? (
          <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 1.85 * u, opacity: 0.75, marginTop: 0.4 * u, lineHeight: 1.35}}>
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Product shot chrome: Cam on top, caption rail underneath (no overlay). */
const ProductShot: React.FC<{
  u: number;
  width: number;
  height: number;
  brand: PitchProps['brand'];
  cam: (camW: number, camH: number) => React.ReactNode;
  captions: React.ReactNode;
}> = ({u, width, height, brand, cam, captions}) => {
  const pad = 2.6 * u;
  const rail = 11.5 * u;
  const camW = width - pad * 2;
  const camH = height - pad * 2 - rail;
  return (
    <AbsoluteFill style={{background: brand.bg}}>
      <div style={{position: 'absolute', left: pad, top: pad, width: camW, height: camH}}>{cam(camW, camH)}</div>
      <div style={{position: 'absolute', left: pad, right: pad, bottom: pad, height: rail}}>{captions}</div>
    </AbsoluteFill>
  );
};

export const TankwisePitch: React.FC<PitchProps> = ({format, brand}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const u = unit(format);
  const cx = width / 2;
  const cy = height / 2;

  const FADE = 0.2;
  // VO-led timeline (see pitch/work/tankwise-pitch/vo_sync.json)
  const shots: {from: number; to: number; draw: (s: number) => React.ReactNode}[] = [
    // 0–2s HOOK — VO: fuel disappears…
    {
      from: 0,
      to: 2,
      draw: (s) => (
        <AbsoluteFill style={{background: brand.navy}}>
          <div style={{position: 'absolute', left: 8 * u, right: 8 * u, top: cy - 22 * u}}>
            {['Fuel walks', 'off the fleet'].map((line, i) => {
              const p = spring(s - BEATS.beats[i] * 0.35, ...SPRING.heavy);
              return (
                <div
                  key={line}
                  style={{
                    fontFamily: SANS,
                    fontWeight: 800,
                    fontSize: (i === 1 ? 11 : 9) * u,
                    letterSpacing: '-0.04em',
                    lineHeight: 1.05,
                    color: i === 1 ? brand.accent : '#fff',
                    transform: `translateY(${(1 - p) * 10 * u}px)`,
                    opacity: clamp(p * 2.5),
                  }}
                >
                  {line}
                </div>
              );
            })}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 8 * u,
              bottom: 8 * u,
              fontFamily: SANS,
              fontWeight: 600,
              fontSize: 2.4 * u,
              color: 'rgba(255,255,255,.55)',
              opacity: clamp((s - 0.9) * 4),
            }}
          >
            Tankwise · Fleet fuel control
          </div>
        </AbsoluteFill>
      ),
    },

    // 2–13.25s ALERTS — VO: watches sensor/card/GPS → “alert immediately”
    {
      from: 2,
      to: 13.25,
      draw: (s) => (
        <ProductShot
          u={u}
          width={width}
          height={height}
          brand={brand}
          cam={(camW, camH) => (
            <Cam
              src={asset('alerts.png')}
              s={s}
              width={camW}
              height={camH}
              scaleKeys={[
                [0, 1.05],
                [0.7, 1.55],
                [2.8, 1.75],
                [7.4, 1.9],
                [9.5, 1.55],
              ]}
              xKeys={[
                [0, 720],
                [0.7, 530],
                [2.8, 520],
                [7.4, 520],
                [9.5, 720],
              ]}
              yKeys={[
                [0, 220],
                [0.7, 165],
                [2.8, 160],
                [7.4, 160],
                [9.5, 370],
              ]}
            >
              <Mark box={[432, 135, 290, 100]} color={brand.bad} s={s} tin={0.45} tout={8.9} />
              <Mark box={[60, 348, 980, 62]} color={brand.accent} s={s} tin={7.5} />
            </Cam>
          )}
          captions={
            <>
              <Caption
                s={s}
                tin={0.55}
                tout={6.8}
                text="45.8 L unaccounted for"
                sub="≈ GHS 714 in the last 24 hours"
                u={u}
                brand={brand}
                accent
              />
              <Caption
                s={s}
                tin={7.55}
                tout={10.8}
                text="Alert — act now"
                sub="Flagged the moment litres go missing"
                u={u}
                brand={brand}
                accent
              />
            </>
          }
        />
      ),
    },

    // 13.25–14.4s Open alert → View replay click — VO: “Open it…”
    {
      from: 13.25,
      to: 14.4,
      draw: (s) => {
        const curX = track(s, [[0.05, 980], [0.45, 1210], [0.9, 1220]], ...SPRING.snappy);
        const curY = track(s, [[0.05, 360], [0.45, 372], [0.9, 372]], ...SPRING.snappy);
        const press = s > 0.85 && s < 1.05;
        return (
          <ProductShot
            u={u}
            width={width}
            height={height}
            brand={brand}
            cam={(camW, camH) => (
              <Cam
                src={asset('alerts.png')}
                s={s}
                width={camW}
                height={camH}
                scaleKeys={[
                  [0, 1.55],
                  [0.7, 1.9],
                ]}
                xKeys={[
                  [0, 820],
                  [0.7, 1210],
                ]}
                yKeys={[
                  [0, 370],
                  [0.7, 372],
                ]}
              >
                <Mark box={[60, 348, 980, 62]} color={brand.accent} s={s} tin={0} tout={0.55} />
                <Mark box={[1162, 354, 100, 28]} color="#2f6fe4" s={s} tin={0.35} />
                <Cursor x={curX} y={curY} press={press} color={brand.navy} font={SANS} />
              </Cam>
            )}
            captions={
              <Caption
                s={s}
                tin={0.05}
                tout={1.2}
                text="Open the alert"
                sub="Jump straight into that vehicle’s trip"
                u={u}
                brand={brand}
              />
            }
          />
        );
      },
    },

    // 14.4–18.4s Trip replay for that vehicle — VO: drop / engine off / no pump
    {
      from: 14.4,
      to: 18.4,
      draw: (s) => (
        <ProductShot
          u={u}
          width={width}
          height={height}
          brand={brand}
          cam={(camW, camH) => (
            <Cam
              src={asset('replay.png')}
              s={s}
              width={camW}
              height={camH}
              scaleKeys={[
                [0, 1.12],
                [0.55, 1.6],
                [1.6, 1.95],
                [3.2, 1.95],
              ]}
              xKeys={[
                [0, 720],
                [0.55, 1080],
                [1.6, 1120],
                [3.2, 1120],
              ]}
              yKeys={[
                [0, 380],
                [0.55, 250],
                [1.6, 300],
                [3.2, 300],
              ]}
            >
              <Mark box={[1045, 198, 345, 70]} color={brand.accent} s={s} tin={0.35} tout={1.5} />
              <Mark box={[1055, 270, 335, 105]} color={brand.bad} s={s} tin={1.35} />
            </Cam>
          )}
          captions={
            <>
              <Caption
                s={s}
                tin={0.25}
                tout={1.35}
                text="Trip replay · GR 2194-23"
                sub="This vehicle’s fuel story, stop by stop"
                u={u}
                brand={brand}
              />
              <Caption
                s={s}
                tin={1.45}
                tout={3.9}
                text="14.2 L drop · engine off · no pump"
                sub="Sensor + GPS catch what receipts miss"
                u={u}
                brand={brand}
                accent
              />
            </>
          }
        />
      ),
    },

    // 18.4–21.25s Live map — VO: whole fleet on one map
    {
      from: 18.4,
      to: 21.25,
      draw: (s) => (
        <ProductShot
          u={u}
          width={width}
          height={height}
          brand={brand}
          cam={(camW, camH) => (
            <Cam
              src={asset('live.png')}
              s={s}
              width={camW}
              height={camH}
              scaleKeys={[
                [0, 1.08],
                [0.55, 1.35],
                [1.6, 1.75],
              ]}
              xKeys={[
                [0, 620],
                [0.55, 280],
                [1.6, 200],
              ]}
              yKeys={[
                [0, 280],
                [0.55, 180],
                [1.6, 720],
              ]}
            >
              <Mark box={[52, 122, 200, 82]} color={brand.accent} s={s} tin={0.2} tout={1.2} />
              <Mark box={[118, 702, 175, 90]} color={brand.bad} s={s} tin={1.15} />
            </Cam>
          )}
          captions={
            <>
              <Caption
                s={s}
                tin={0.15}
                tout={1.1}
                text="10 vehicles · live"
                sub="The whole fleet on one map"
                u={u}
                brand={brand}
              />
              <Caption
                s={s}
                tin={1.2}
                tout={2.7}
                text="Alert on the map"
                sub="GT 7745-20 needs attention now"
                u={u}
                brand={brand}
                accent
              />
            </>
          }
        />
      ),
    },

    // 21.25–25.4s Fuel & fills — VO: card and tank agree or payment holds
    {
      from: 21.25,
      to: 25.4,
      draw: (s) => (
        <ProductShot
          u={u}
          width={width}
          height={height}
          brand={brand}
          cam={(camW, camH) => (
            <Cam
              src={asset('fills.png')}
              s={s}
              width={camW}
              height={camH}
              scaleKeys={[
                [0, 1.1],
                [0.7, 1.55],
                [2.0, 1.85],
              ]}
              xKeys={[
                [0, 900],
                [0.7, 1180],
                [2.0, 1160],
              ]}
              yKeys={[
                [0, 220],
                [0.7, 160],
                [2.0, 320],
              ]}
            >
              <Mark box={[1151, 143, 263, 82]} color={brand.bad} s={s} tin={0.25} tout={1.35} />
              <Mark box={[1010, 255, 370, 195]} color={brand.accent} s={s} tin={1.25} />
            </Cam>
          )}
          captions={
            <>
              <Caption
                s={s}
                tin={0.2}
                tout={1.2}
                text="GHS 516 at risk"
                sub="5 fills flagged this week"
                u={u}
                brand={brand}
                accent
              />
              <Caption
                s={s}
                tin={1.35}
                tout={3.9}
                text="Card · tank · GPS — matched"
                sub="Hold payment when litres don't land in the tank"
                u={u}
                brand={brand}
              />
            </>
          }
        />
      ),
    },

    // 25.4–28s End card — VO: Tankwise. Fleet fuel control.
    {
      from: 25.4,
      to: 28,
      draw: (s) => {
        const p = spring(s, ...SPRING.heavy);
        const bar = spring(s - 0.35, ...SPRING.snappy);
        return (
          <AbsoluteFill style={{background: brand.navy}}>
            <div
              style={{
                position: 'absolute',
                left: cx - 4 * u,
                top: cy - 22 * u,
                width: 8 * u,
                height: 8 * u,
                borderRadius: 2.2 * u,
                background: `linear-gradient(135deg, ${brand.accent}, #2f6fe4)`,
                transform: `scale(${0.7 + 0.3 * p})`,
                opacity: clamp(p * 2),
                boxShadow: `0 ${2 * u}px ${6 * u}px ${brand.accent}66`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                width: '100%',
                top: cy - 8 * u,
                textAlign: 'center',
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: 10 * u,
                letterSpacing: '-0.04em',
                color: '#fff',
                transform: `scale(${0.92 + 0.08 * p})`,
                opacity: clamp(p * 2),
              }}
            >
              Tank<span style={{color: brand.accent}}>wise</span>
            </div>
            <div
              style={{
                margin: `${2 * u}px auto 0`,
                width: 28 * u * bar,
                height: 0.55 * u,
                background: brand.accent,
                position: 'absolute',
                left: cx - 14 * u * bar,
                top: cy + 6 * u,
              }}
            />
            <div
              style={{
                position: 'absolute',
                width: '100%',
                top: cy + 10 * u,
                textAlign: 'center',
                fontFamily: SANS,
                fontWeight: 600,
                fontSize: 3.2 * u,
                color: 'rgba(255,255,255,.7)',
                opacity: clamp((s - 0.7) * 3),
              }}
            >
              Fleet fuel control
            </div>
            <div
              style={{
                position: 'absolute',
                width: '100%',
                bottom: 8 * u,
                textAlign: 'center',
                fontFamily: SANS,
                fontWeight: 500,
                fontSize: 2.2 * u,
                color: 'rgba(255,255,255,.4)',
                opacity: clamp((s - 1.4) * 3),
              }}
            >
              Catch drops · verify fills · cut idle waste
            </div>
          </AbsoluteFill>
        );
      },
    },
  ];

  // Soft dissolve: next shot begins FADE before `from`, previous exits by `to`
  const shotOpacity = (from: number, to: number, i: number) => {
    const enter = i === 0 ? (t >= from ? 1 : 0) : clamp((t - (from - FADE)) / FADE);
    const exit = i === shots.length - 1 ? 1 : clamp((to - t) / FADE);
    return enter * exit;
  };

  return (
    <AbsoluteFill style={{background: brand.bg, overflow: 'hidden'}}>
      {shots.map((sh, i) => {
        const a = shotOpacity(sh.from, sh.to, i);
        if (a <= 0.001) return null;
        return (
          <AbsoluteFill key={i} style={{opacity: a}}>
            {sh.draw(t - sh.from)}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
