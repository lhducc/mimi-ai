import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';

export const C = {bg:'#fcf3ff',ink:'#2b104b',muted:'#715b85',purple:'#8b2ac2',pink:'#ed2bb4',night:'#35174f',line:'#e5c9ef'};
export const FONT = 'MiMi Be Vietnam Pro';
export const DISPLAY = 'MiMi Manrope';
loadFont({family:DISPLAY,url:staticFile('fonts/manrope-variable.ttf'),weight:'200 800'});
const ranges={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',vietnamese:'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'};
for(const weight of [400,500,600,700,800]) for(const subset of ['latin','vietnamese'] as const) loadFont({family:FONT,url:staticFile(`fonts/be-vietnam-pro-${subset}-${weight}-normal.woff2`),weight:String(weight),unicodeRange:ranges[subset]});
export const ease = Easing.bezier(.25,.46,.45,.94);
export const camEase = Easing.bezier(.55,0,.18,1);
export const ramp = (f:number,from:number,duration:number,curve=ease) => interpolate(f,[from,from+duration],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:curve});
export const mix = (a:number,b:number,t:number)=>a+(b-a)*t;
export const fade = (f:number,duration:number)=>ramp(f,0,16)*(1-ramp(f,duration-12,12));

export const Art:React.FC<{src:string;style?:React.CSSProperties}> = ({src,style})=><Img src={staticFile(`brand/${src}`)} style={{objectFit:'contain',...style}}/>;
export const Logo:React.FC<{width?:number;style?:React.CSSProperties}>=({width=280,style})=><div style={{position:'relative',width,height:width*75/162,overflow:'hidden',...style}}><Art src="logo.png" style={{position:'absolute',width:'126%',maxWidth:'none',left:'-12%',top:'-7%'}}/></div>;
export const Star:React.FC<{size?:number;color?:string;style?:React.CSSProperties}>=({size=48,color=C.pink,style})=><svg width={size} height={size} viewBox="0 0 100 100" style={style}><path d="M50 0C58 33 67 42 100 50C67 58 58 67 50 100C42 67 33 58 0 50C33 42 42 33 50 0Z" fill={color}/></svg>;

export const Stage:React.FC<{children?:React.ReactNode;dark?:boolean;style?:React.CSSProperties}>=({children,dark=false,style})=><AbsoluteFill style={{fontFamily:FONT,color:dark?'#fff8ff':C.ink,background:dark?C.night:C.bg,overflow:'hidden',...style}}>
  <AbsoluteFill style={{background:dark?'radial-gradient(ellipse at 80% 90%,#8b2ac255,transparent 60%),radial-gradient(ellipse at 10% 0%,#ed2bb426,transparent 50%)':'radial-gradient(ellipse at 85% 20%,#f2d7fb 0%,transparent 58%),radial-gradient(ellipse at 0% 100%,#f9d9ee 0%,transparent 52%)'}}/>
  <svg width={1920} height={1080} style={{position:'absolute',inset:0,pointerEvents:'none'}} viewBox="0 0 1920 1080">
   <defs><linearGradient id={dark?'stage-ribbon-dark':'stage-ribbon-light'} x1="0" y1="1" x2="1" y2="0"><stop stopColor={dark?'#ae58d7':'#d995e8'} stopOpacity=".03"/><stop offset=".55" stopColor={dark?'#cd8eeb':'#ddaaed'} stopOpacity={dark?'.13':'.18'}/><stop offset="1" stopColor="#f0b1db" stopOpacity=".04"/></linearGradient></defs>
   <path d="M-200 1030C450 430 1250 1320 2160 110" fill="none" stroke={`url(#${dark?'stage-ribbon-dark':'stage-ribbon-light'})`} strokeWidth="190"/>
   <path d="M-180 1040C520 455 1320 1300 2140 180" fill="none" stroke={dark?'#dca5ef':'#d295e2'} strokeOpacity={dark?.18:.32} strokeWidth="1.5"/>
   <ellipse cx="1840" cy="100" rx="490" ry="335" fill="none" stroke={dark?'#dda0ef':'#d7a1e7'} strokeOpacity=".2" strokeWidth="1.5"/>
   <ellipse cx="1840" cy="100" rx="520" ry="365" fill="none" stroke={dark?'#dda0ef':'#d7a1e7'} strokeOpacity=".1" strokeWidth="1"/>
   <path d="M120 65h48M120 65v48M1800 1015h-48M1800 1015v-48" stroke={dark?'#f0c7f5':'#a866c7'} strokeOpacity=".25" strokeWidth="2" fill="none"/>
  </svg>
  {children}
</AbsoluteFill>;

export const Orbit:React.FC<{x:number;y:number;w:number;h:number;rotate?:number;dark?:boolean;progress?:number;draw?:number}>=({x,y,w,h,rotate=-18,dark=false,progress=1,draw=1})=><svg width={w+30} height={h+30} style={{position:'absolute',left:x,top:y,overflow:'visible',transform:`rotate(${rotate}deg)`,opacity:progress}} viewBox={`-15 -15 ${w+30} ${h+30}`}><defs><linearGradient id={`orbit-${x}-${y}`}><stop stopColor={dark?'#f4b6f4':'#ed2bb4'} stopOpacity=".2"/><stop offset=".5" stopColor={dark?'#f5d8ff':'#ac62dc'} stopOpacity=".8"/><stop offset="1" stopColor="#9cdaf9" stopOpacity=".3"/></linearGradient></defs><ellipse cx={w/2} cy={h/2} rx={w/2} ry={h/2} fill="none" stroke={`url(#orbit-${x}-${y})`} strokeWidth={2} pathLength={1} strokeDasharray="1" strokeDashoffset={1-draw}/><circle cx={w/2+Math.cos(-Math.PI/2+Math.PI*2*draw)*w/2} cy={h/2+Math.sin(-Math.PI/2+Math.PI*2*draw)*h/2} r={7} fill={dark?'#f4a7e6':C.pink}/></svg>;

export const Kicker:React.FC<{children:React.ReactNode;dark?:boolean;style?:React.CSSProperties}>=({children,dark=false,style})=><div style={{fontSize:32,fontWeight:500,lineHeight:1.4,letterSpacing:.3,color:dark?'#dfb7ef':C.purple,...style}}>{children}</div>;
export const Title:React.FC<{children:React.ReactNode;size?:number;style?:React.CSSProperties}>=({children,size=100,style})=><div style={{fontFamily:DISPLAY,fontSize:size,fontWeight:550,lineHeight:1.2,letterSpacing:'-.045em',...style}}>{children}</div>;
export const Accent:React.FC<{children:React.ReactNode}>=({children})=><span style={{background:'linear-gradient(115deg,#d52cae,#8e28bb)',backgroundClip:'text',WebkitTextFillColor:'transparent'}}>{children}</span>;
export const Enter:React.FC<{children:React.ReactNode;at?:number;style?:React.CSSProperties}>=({children,at=0,style})=>{const f=useCurrentFrame();return <div style={{opacity:ramp(f,at,24),translate:`0 ${mix(30,0,ramp(f,at,30))}px`,...style}}>{children}</div>};

export const Mic:React.FC<{size?:number}>=({size=42})=><svg width={size} height={size} viewBox="0 0 24 24" fill="none"><rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor"/><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
