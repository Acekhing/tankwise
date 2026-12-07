import React from 'react';
import {Img} from 'remotion';
import {clamp, spring, SPRING} from './lib';

// Building blocks for animating REAL design screens (Figma frames exported at 2x) instead of
// redrawing the product. Boxes are [x, y, w, h] in source pixels of the exported PNG; children of
// <Crop> are positioned in those same source pixels and receive the scale `k` automatically.
export type Box = [number, number, number, number];

// Show the source region `crop` of a screen image inside a box of width `w` centred at (cx, cy).
export const Crop: React.FC<{
  src: string; srcW: number; srcH: number; crop: Box; w: number; cx: number; cy: number;
  radius?: number; style?: React.CSSProperties; children?: React.ReactNode;
}> = ({src, srcW, srcH, crop, w, cx, cy, radius = 14, style, children}) => {
  const k = w / crop[2];
  const h = crop[3] * k;
  const layer: React.CSSProperties = {position: 'absolute', left: -crop[0] * k, top: -crop[1] * k, width: srcW * k, height: srcH * k};
  return (
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, overflow: 'hidden', borderRadius: radius,
      boxShadow: '0 30px 80px -30px rgba(0,0,0,.35)', ...style}}>
      <Img src={src} style={layer} />
      <div style={layer}>
        {React.Children.map(children, (ch) => (React.isValidElement(ch) ? React.cloneElement(ch as React.ReactElement<{k?: number}>, {k}) : ch))}
      </div>
    </div>
  );
};

// Live text typed into a real input, covering its placeholder. Match font, size and colours to
// the design's tokens (sizes here are in source px).
export const Field: React.FC<{
  k?: number; box: Box; text: string; caret?: boolean; font: string; size?: number; color?: string;
  bg?: string; radius?: number; caretColor?: string;
}> = ({k = 1, box, text, caret, font, size = 30, color = '#101828', bg = '#fff', radius = 14, caretColor = '#0052FF'}) => (
  <div style={{position: 'absolute', left: (box[0] + 4) * k, top: (box[1] + 4) * k, width: (box[2] - 8) * k, height: (box[3] - 8) * k, background: bg,
    borderRadius: radius * k, display: 'flex', alignItems: 'center', paddingLeft: 22 * k, fontFamily: font, fontSize: size * k, color,
    whiteSpace: 'nowrap', overflow: 'hidden'}}>
    {text}
    {caret ? <span style={{color: caretColor, marginLeft: 2}}>|</span> : null}
  </div>
);

// A real option / radio / segment redrawn exactly over itself, so it can switch selected state.
// Sample the on/off colours from the design.
export const Option: React.FC<{
  k?: number; box: Box; label: string; on: boolean; font: string; size?: number; radius?: number;
  colors?: {onBorder: string; onBg: string; onInk: string; offBorder: string; offBg: string; offInk: string};
}> = ({k = 1, box, label, on, font, size = 30, radius = 14,
  colors = {onBorder: '#2E90FA', onBg: '#F5FAFF', onInk: '#1570EF', offBorder: '#E4E7EC', offBg: '#fff', offInk: '#101828'}}) => (
  <div style={{position: 'absolute', left: box[0] * k, top: box[1] * k, width: box[2] * k, height: box[3] * k, borderRadius: radius * k,
    boxSizing: 'border-box', border: `${(on ? 4 : 3) * k}px solid ${on ? colors.onBorder : colors.offBorder}`, background: on ? colors.onBg : colors.offBg,
    display: 'flex', alignItems: 'center', gap: 18 * k, paddingLeft: 26 * k, fontFamily: font, fontSize: size * k, color: on ? colors.onInk : colors.offInk}}>
    <span style={{width: 28 * k, height: 28 * k, borderRadius: '50%', boxSizing: 'border-box', border: `${3 * k}px solid ${on ? colors.onInk : '#667085'}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      {on ? <span style={{width: 14 * k, height: 14 * k, borderRadius: '50%', background: colors.onInk}} /> : null}
    </span>
    {label}
  </div>
);

// Press feedback on a real button: a brief dark overlay over its box while `on`.
export const Press: React.FC<{k?: number; box: Box; on: boolean; radius?: number}> = ({k = 1, box, on, radius = 16}) =>
  on ? <div style={{position: 'absolute', left: box[0] * k, top: box[1] * k, width: box[2] * k, height: box[3] * k, borderRadius: radius * k, background: 'rgba(0,0,0,.16)'}} /> : null;

// Cursor narrator in screen px, with an optional name tag in the brand colour.
export const Cursor: React.FC<{x: number; y: number; press: boolean; opacity?: number; color: string; font?: string; tag?: string}> = ({
  x, y, press, opacity = 1, color, font, tag,
}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity, transform: `scale(${press ? 0.88 : 1})`, transformOrigin: '2px 2px'}}>
    <svg width={30} height={36} viewBox="0 0 24 28"><path d="M2 1.5 L2 22 L7.6 16.8 L11.3 25.4 L14.9 23.8 L11.2 15.4 L18.8 15.4 Z" fill={color} stroke="#fff" strokeWidth={1.6} /></svg>
    {tag ? <span style={{position: 'absolute', left: 26, top: 30, fontFamily: font, fontSize: 20, color: '#fff', background: color, padding: '4px 12px',
      borderRadius: 999, whiteSpace: 'nowrap'}}>{tag}</span> : null}
  </div>
);

// Calm entrance/exit for a card: spring up + unblur in at tin, blur out at tout.
export const soft = (t: number, tin: number, tout: number, rise = 40): React.CSSProperties => {
  const pin = spring(t - tin, ...SPRING.ui);
  const pout = clamp((t - tout) / 0.22);
  return {opacity: clamp(pin * 1.6) * (1 - pout), transform: `translateY(${(1 - pin) * rise - pout * 14}px) scale(${0.97 + 0.03 * pin})`,
    filter: `blur(${(1 - pin) * 10 + pout * 12}px)`};
};
