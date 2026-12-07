import React from 'react';
import {Composition} from 'remotion';
import {ExampleReel, ReelProps} from './ExampleReel';
import {TankwisePitch, PitchProps} from './TankwisePitch';
import {FORMATS, Format} from './lib';

const exampleBrand: ReelProps['brand'] = {name: 'Acme', accent: '#FF5A1F', bg: '#101012', ink: '#F4F1EA'};

const tankBrand: PitchProps['brand'] = {
  name: 'Tankwise',
  accent: '#0b8f84',
  bg: '#f2f5f9',
  ink: '#0f1c2e',
  navy: '#0b1a2f',
  bad: '#dc3d33',
};

export const MotionCompositions: React.FC = () => (
  <>
    {(Object.keys(FORMATS) as Format[]).map((f) => (
      <Composition
        key={`Reel-${f}`}
        id={`Reel-${f}`}
        component={ExampleReel}
        durationInFrames={12 * 30}
        fps={30}
        width={FORMATS[f].w}
        height={FORMATS[f].h}
        defaultProps={{format: f, brand: exampleBrand}}
      />
    ))}
    {(Object.keys(FORMATS) as Format[]).map((f) => (
      <Composition
        key={`TankwisePitch-${f}`}
        id={`TankwisePitch-${f}`}
        component={TankwisePitch}
        durationInFrames={28 * 30}
        fps={30}
        width={FORMATS[f].w}
        height={FORMATS[f].h}
        defaultProps={{format: f, brand: tankBrand}}
      />
    ))}
  </>
);
