import React from 'react';
import {Video} from '@remotion/media';
import {AbsoluteFill,Audio,Freeze,Sequence,staticFile,useCurrentFrame} from 'remotion';
import {FONT,ramp} from './brand';
import {Presence,Signature} from './BrandScenes';
import {SpokenIntent,Understanding,ChangeMind,JourneyScene,CoffeeScene,RequestsCrescendo} from './LaunchScenes';

/** User requested the teammate's complete first25s, not a shortened adaptation.
 * Keep its exact picture/edit, plus the question through28s. Replace all source
 * audio with the newly supplied Gia Huy paragraphs aligned at original pauses.
 */
export const ReferenceOpening:React.FC=()=> <AbsoluteFill>
 <Video src={staticFile('reference/teammate-opening.mp4')} muted style={{width:'100%',height:'100%'}}/>
</AbsoluteFill>;

export const LAUNCH_V3_SHOTS={
 opening:{from:0,duration:840,label:'Đầy đủ pain point — bản teammate'},
 presence:{from:840,duration:120,label:'MiMi đây'},
 voice:{from:960,duration:326,label:'Nói điều bạn cần'},
 understand:{from:1286,duration:210,label:'MiMi hiểu và gợi ý'},
 control:{from:1496,duration:270,label:'Đổi ý, MiMi đổi theo'},
 journey:{from:1766,duration:120,label:'Một chuyến về nhà'},
 coffee:{from:1886,duration:120,label:'Một ly theo ý bạn'},
 crescendo:{from:2006,duration:150,label:'MiMi ơi…'},
 signature:{from:2156,duration:150,label:'Bạn cứ nói, MiMi lo'},
} as const;
export const LAUNCH_V3_TOTAL=2306;
const FastSignature:React.FC=()=>{const f=useCurrentFrame();return <Freeze frame={f+28}><Signature/></Freeze>};
const QuickPresence:React.FC=()=>{const f=useCurrentFrame();return <Freeze frame={f+18}><Presence/></Freeze>};
const QuickChangeMind:React.FC=()=>{const f=useCurrentFrame();return <Freeze frame={f>=249?f+15:f}><ChangeMind/></Freeze>};
const QuickCalls:React.FC=()=> <RequestsCrescendo rapid/>;
export const LAUNCH_V3_UNITS={opening:ReferenceOpening,presence:QuickPresence,voice:SpokenIntent,understand:Understanding,control:QuickChangeMind,journey:JourneyScene,coffee:CoffeeScene,crescendo:QuickCalls,signature:FastSignature};
export const LAUNCH_V3_CUES=[
 {from:0,duration:840,src:'audio/voice/launch-v3/opening-synced.wav',gain:0.96},
 {from:841,duration:115,src:'audio/voice/clips/mimi01.wav',gain:0.96},
 {from:968,duration:306,src:'audio/voice/requests/customer-cinema.wav',gain:0.96},
 {from:1304,duration:122,src:'audio/voice/clips/mimi02.wav',gain:0.96},
 {from:1520,duration:90,src:'audio/voice/requests/customer-refine.wav',gain:0.96},
 {from:1634,duration:40,src:'audio/voice/requests/mimi-your-way.wav',gain:0.96},
 {from:1679,duration:66,src:'audio/voice/requests/customer-accept.wav',gain:0.96},
 {from:1796,duration:45,src:'audio/voice/requests/mimi-journey.wav',gain:0.96},
 {from:1916,duration:52,src:'audio/voice/requests/mimi-coffee.wav',gain:0.96},
 {from:2014,duration:34,src:'audio/voice/requests/call01.wav',gain:0.88},
 {from:2055,duration:53,src:'audio/voice/requests/call02.wav',gain:0.88},
 {from:2113,duration:33,src:'audio/voice/requests/call03.wav',gain:0.88},
 {from:2148,duration:61,src:'audio/voice/clips/mimi05.wav',gain:1.0},
 {from:840,duration:38,src:'audio/sfx/mimi-brand-shimmer.wav',gain:0.6},
 {from:1277,duration:20,src:'audio/sfx/mimi-soft-whoosh.wav',gain:0.45},
 {from:1641,duration:4,src:'audio/sfx/mimi-dry-click.wav',gain:0.55},
 {from:2156,duration:38,src:'audio/sfx/mimi-brand-shimmer.wav',gain:0.5},
];
export const LaunchV3Audio:React.FC<{bgm:boolean}>=({bgm})=>{
 const f=useCurrentFrame();
 const openingSpeech=[[.55,3.67],[4.5,6.85],[7,10.82],[11.1,12.38],[12.55,14.77],[15.1,16.86],[17.1,19.6],[20.45,23.49],[25.05,27.18]];
 const openingDuck=Math.max(0,...openingSpeech.map(([a,b])=>ramp(f,a*30-8,7)*(1-ramp(f,b*30,12))));
 const bodyDuck=Math.max(0,...LAUNCH_V3_CUES.filter(c=>c.from>=840&&c.src.includes('/voice/')).map(c=>ramp(f,c.from-8,7)*(1-ramp(f,c.from+c.duration,12))));
 const duck=Math.max(openingDuck,bodyDuck);
 return <>
  {bgm&&<Audio src={staticFile('audio/music/house-vibez.mp3')} durationInFrames={LAUNCH_V3_TOTAL} volume={(.15-.105*duck)*ramp(f,0,24)*(1-ramp(f,LAUNCH_V3_TOTAL-65,60))}/>}
  {LAUNCH_V3_CUES.map((c,i)=><Sequence key={i} from={c.from} durationInFrames={c.duration} name={c.src.split('/').at(-1)}><Audio src={staticFile(c.src)} volume={c.gain}/></Sequence>)}
 </>;
};
export const LaunchV3:React.FC<{bgm:boolean}>=({bgm=true})=><AbsoluteFill style={{fontFamily:FONT}}>
 {Object.entries(LAUNCH_V3_SHOTS).map(([key,s])=>{
  const Unit=LAUNCH_V3_UNITS[key as keyof typeof LAUNCH_V3_UNITS];
  return <Sequence key={key} name={s.label} from={s.from} durationInFrames={s.duration}><Unit/></Sequence>;
 })}
 <LaunchV3Audio bgm={bgm}/>
</AbsoluteFill>;
