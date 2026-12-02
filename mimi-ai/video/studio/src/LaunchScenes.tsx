import React from 'react';
import {Img,staticFile,useCurrentFrame} from 'remotion';
import {Accent,Art,C,DISPLAY,Enter,FONT,Kicker,Mic,Orbit,Stage,Title,camEase,mix,ramp} from './brand';
import {customerEnvelope} from './customerEnvelope';

const Prop:React.FC<{name:string;style:React.CSSProperties}>=({name,style})=><Img src={staticFile(`campaign/${name}.png`)} style={{objectFit:'contain',...style}}/>;
const Surface:React.FC<{children:React.ReactNode;style?:React.CSSProperties}>=({children,style})=><div style={{position:'absolute',left:120,top:300,width:1680,height:700,border:'2px solid white',borderRadius:40,overflow:'hidden',background:'linear-gradient(120deg,#fffafd,#f1dffa)',boxShadow:'0 40px 90px -45px #62277770',...style}}>{children}</div>;

/** Abstract seating illustration for launch; actual UI belongs to VoiceDemo. */
export const SeatWorld:React.FC<{pair:string[];progress?:number;style?:React.CSSProperties}>=({pair,progress=1,style})=><div style={{position:'relative',width:800,height:510,...style}}>
 <svg width={800} height={510} viewBox="0 0 800 510" style={{overflow:'visible'}}>
  <path d="M90 36Q400 -4 710 36" stroke="#b879cc" strokeWidth={5} fill="none"/>
  <text x={400} y={19} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontSize={25}>Màn hình</text>
  {['A','B','C','D','E'].map((row,r)=><g key={row} opacity={ramp(progress*100,r*6,28)}>
   <text x={27} y={102+r*77} fill={C.muted} fontFamily={FONT} fontSize={28}>{row}</text>
   {Array.from({length:10},(_,i)=>{const hot=pair.includes(`${row}${i+1}`);return <g key={i} transform={`translate(${70+i*69},${65+r*77})`}>
    <rect x={1} y={6} width={58} height={49} rx={13} fill={hot?'#b335cc':'#fff8ff'} stroke={hot?'#9d1fb6':'#dcb4e9'} strokeWidth={hot?3:1.5}/>
    <path d="M8 47h44M7 40V20M53 40V20" stroke={hot?'#eeb8ef':'#d8a7e6'} strokeWidth={3} fill="none"/>
    <text x={30} y={37} textAnchor="middle" fill={hot?'white':'#a47ab2'} fontFamily={FONT} fontSize={26}>{i+1}</text>
   </g>})}
  </g>)}
  <text x={400} y={505} textAnchor="middle" fill={C.purple} fontFamily={DISPLAY} fontWeight={600} fontSize={38}>{pair.join(' · ')}</text>
 </svg>
</div>;

const ContextFacts:React.FC<{at?:number}>=({at=0})=>{const f=useCurrentFrame();return <div style={{position:'absolute',left:58,top:55,width:555}}>
 <Kicker>MiMi đã hiểu</Kicker>
 {[['Phim','Những mảnh ghép\ncảm xúc 2'],['Rạp','Cinestar Quốc Thanh'],['Thời gian','Ngày mai · 20:30 · 2 người']].map(([label,value],i)=><div key={label} style={{marginTop:i?25:32,opacity:ramp(f,at+i*9,18),translate:`0 ${mix(15,0,ramp(f,at+i*9,22))}px`}}>
  <div style={{fontSize:32,color:C.muted,marginBottom:7}}>{label}</div>
  <div style={{fontFamily:DISPLAY,fontSize:i===0?50:40,fontWeight:550,lineHeight:1.22,letterSpacing:-1.2,whiteSpace:'pre-line'}}>{value}</div>
 </div>)}
</div>};

export const SpokenIntent:React.FC=()=>{const f=useCurrentFrame();const portal=ramp(f,282,44,camEase);const text=1-ramp(f,274,18);return <Stage>
 <div style={{opacity:text}}><Enter style={{position:'absolute',left:128,top:105}}><Kicker>Gọi MiMi</Kicker><Title size={86} style={{marginTop:18}}>Nói điều bạn cần.</Title></Enter>
 <div style={{position:'absolute',left:230,right:190,top:345,fontFamily:DISPLAY,fontSize:68,fontWeight:500,lineHeight:1.5,letterSpacing:-2,textAlign:'center'}}>
  <div style={{opacity:ramp(f,12,16)}}>Tối mai, <Accent>Những mảnh ghép cảm xúc 2.</Accent></div>
  <div style={{opacity:ramp(f,142,18)}}>Quốc Thanh. 20:30. Hai người.</div>
 </div></div>
 <Surface style={{left:mix(250,120,portal),top:mix(715,300,portal),width:mix(1420,1680,portal),height:mix(165,700,portal),borderRadius:mix(90,40,portal)}}>
  <div style={{position:'absolute',inset:0,opacity:ramp(f,290,24)}}><ContextFacts at={282}/></div>
  <div style={{position:'absolute',inset:0,height:165,display:'flex',alignItems:'center',gap:42,padding:'0 38px',opacity:1-ramp(f,282,14)}}>
   <div style={{display:'grid',placeItems:'center',width:100,height:100,borderRadius:'50%',background:`linear-gradient(135deg,${C.pink},${C.purple})`,color:'white'}}><Mic size={48}/></div>
   <div style={{display:'flex',gap:8,flex:1,alignItems:'center',justifyContent:'center',height:130}}>{Array.from({length:64},(_,i)=>{const sample=customerEnvelope[Math.floor(f-8-(63-i)*1.15)]??0;const height=Math.max(5,sample*Math.sin((i+1)/65*Math.PI)*125*(1-ramp(f,305,18)));return <div key={i} style={{width:6,height,borderRadius:5,background:height>6?'linear-gradient(#ed2bb4,#8b2ac2)':'#d8bfdf'}}/>})}</div>
   <div style={{fontSize:32,color:C.purple}}>{f<303?'…':'✓'}</div>
  </div>
 </Surface>
</Stage>};

export const Understanding:React.FC=()=>{const f=useCurrentFrame();const hero=ramp(f,112,38,camEase);return <Stage>
 <Enter style={{position:'absolute',left:128,top:104}}><Kicker>Từ lời nói đến lựa chọn</Kicker><Title size={84} style={{marginTop:16}}>MiMi hiểu. <Accent>Việc thành hình.</Accent></Title></Enter>
 <Surface><ContextFacts at={-50}/>
  <div style={{position:'absolute',left:725,top:62,opacity:1-hero*.78,scale:String(mix(1,.88,hero)),transformOrigin:'50% 65%'}}><SeatWorld pair={f<64?[]:['D5','D6']} progress={ramp(f,12,44)}/></div>
  <Prop name="cinema-pair" style={{position:'absolute',left:665,top:25,width:990,height:600,opacity:hero,translate:`0 ${mix(80,0,hero)}px`}}/>
  <div style={{position:'absolute',left:815,top:565,width:700,textAlign:'center',opacity:ramp(f,82,22)}}><div style={{fontFamily:DISPLAY,fontSize:45,fontWeight:550,color:C.purple}}>MiMi gợi ý D5 · D6</div><div style={{fontSize:32,color:C.muted,marginTop:8}}>Liền nhau · Gần giữa phòng</div></div>
 </Surface>
</Stage>};

export const JourneyScene:React.FC=()=>{const f=useCurrentFrame();const t=ramp(f,40,65,camEase);return <Stage dark>
 <Enter style={{position:'absolute',left:128,top:120}}><Kicker dark>Cho những chuyến đi</Kicker><Title size={108} style={{marginTop:25}}>Một chuyến<br/>về nhà.</Title></Enter>
 <svg width={1920} height={1080} style={{position:'absolute',inset:0}}><path d="M140 880C660 1060 980 690 1735 785" stroke="#d295e8" strokeWidth={4} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1-t}/></svg>
 <Prop name="sleeper-coach" style={{position:'absolute',left:695,top:245,width:1140,height:620,translate:`${mix(150,0,ramp(f,0,54,camEase))}px 0`,opacity:ramp(f,0,24)}}/>
 <div style={{position:'absolute',left:140,top:750,opacity:ramp(f,60,24)}}><div style={{fontSize:32,color:'#deb9eb'}}>TP. Hồ Chí Minh → Đà Lạt</div><div style={{fontFamily:DISPLAY,fontSize:52,marginTop:18}}>22:00 <span style={{color:'#c48bdb'}}>→</span> 04:00</div></div>
</Stage>};

export const CoffeeScene:React.FC=()=>{const f=useCurrentFrame();return <Stage>
 <Enter style={{position:'absolute',left:128,top:150}}><Kicker>Một khoảng nghỉ cho bạn</Kicker><Title size={108} style={{marginTop:28}}>Một chút<br/><Accent>thảnh thơi.</Accent></Title></Enter>
 <Prop name="takeaway-bac-xiu" style={{position:'absolute',left:1075,top:30,width:700,height:1000,opacity:ramp(f,0,25),translate:`0 ${mix(100,0,ramp(f,0,48,camEase))}px`}}/>
 <div style={{position:'absolute',left:137,top:650,width:780}}>{['Bạc xỉu, theo ý bạn.','Ít ngọt · Ít đá','Mang đi · Nguyễn Huệ'].map((text,i)=><div key={text} style={{fontFamily:i?FONT:DISPLAY,fontSize:i?34:47,fontWeight:500,lineHeight:1.4,color:i?C.muted:C.ink,marginTop:16,opacity:ramp(f,35+i*17,22),translate:`${mix(25,0,ramp(f,35+i*17,24))}px 0`}}>{text}</div>)}</div>
</Stage>};

export const ChangeMind:React.FC=()=>{const f=useCurrentFrame();const shift=ramp(f,105,40,camEase);const moving=f>=105&&f<145;const changed=f>=145;return <Stage>
 <Enter style={{position:'absolute',left:128,top:120,width:750}}><Kicker>Bạn luôn có quyền lựa chọn</Kicker><Title size={108} style={{marginTop:25}}>Đổi ý?<br/><Accent>MiMi đổi theo.</Accent></Title></Enter>
 <div style={{position:'absolute',left:130,top:585,width:720,fontFamily:DISPLAY,fontSize:56,lineHeight:1.5,color:C.muted,opacity:ramp(f,20,20)}}>“Lùi lại một hàng,<br/>vẫn hai ghế cạnh nhau nhé.”</div>
 <Surface style={{left:945,top:210,width:855,height:715}}>
  <div style={{position:'absolute',left:40,top:35,fontSize:30,color:C.purple}}>{f>=264?'Đã chọn':'MiMi gợi ý'} · {changed?'E5, E6':'D5, D6'}</div>
  <SeatWorld pair={moving?[]:changed?['E5','E6']:['D5','D6']} style={{position:'absolute',left:20,top:100}}/>
  {moving&&<svg width={800} height={510} style={{position:'absolute',left:20,top:100,overflow:'visible'}}><g transform={`translate(${mix(346,346,shift)},${mix(302,379,shift)})`}>{[0,69].map(x=><g key={x} transform={`translate(${x},0)`}><rect x={1} y={0} width={58} height={49} rx={13} fill={C.purple}/><path d="M8 41h44M7 34V14M53 34V14" stroke="#eeb8ef" strokeWidth={3} fill="none"/></g>)}</g></svg>}
  <div style={{position:'absolute',left:40,top:625,fontSize:32,color:C.muted,opacity:ramp(f,150,24)}}>Giữ nguyên phim, rạp và suất chiếu.</div>
 </Surface>
</Stage>};

export const RequestsCrescendo:React.FC<{rapid?:boolean}>=({rapid=false})=>{const f=useCurrentFrame();const items=[{at:8,title:'Hai chỗ xem phim',detail:'Đúng suất · Đúng vị trí',asset:'cinema-pair',y:245},{at:rapid?49:68,title:'Một chuyến về nhà',detail:'22:00 · TP. HCM → Đà Lạt',asset:'sleeper-coach',y:475},{at:rapid?107:112,title:'Một ly theo ý thích',detail:'Bạc xỉu · Ít ngọt · Ít đá',asset:'takeaway-bac-xiu',y:705}];return <Stage dark>
 <Orbit x={1020} y={315} w={700} h={360} dark progress={ramp(f,5,60)} draw={ramp(f,8,80,camEase)}/>
 <div style={{position:'absolute',left:125,top:105,fontFamily:DISPLAY,fontSize:112,letterSpacing:-4,opacity:ramp(f,0,20)}}>MiMi ơi…</div>
 {items.map(item=>{const p=ramp(f,item.at,rapid?24:36,camEase);return <div key={item.title} style={{position:'absolute',left:130,top:item.y,width:1010,height:190,borderRadius:32,border:'1px solid #d493e747',background:'linear-gradient(115deg,#71308b88,#4c225d88)',opacity:p,transform:`translateX(${mix(-100,0,p)}px) scale(${mix(.95,1,p)})`,display:'flex',alignItems:'center',padding:'15px 35px',gap:32}}>
  <Prop name={item.asset} style={{width:190,height:155,flexShrink:0}}/><div><div style={{fontFamily:DISPLAY,fontSize:43,fontWeight:550}}>{item.title}</div><div style={{fontSize:32,color:'#e6c6ef',marginTop:12}}>{item.detail}</div></div><div style={{marginLeft:'auto',fontSize:44,color:'#f1c4f0',opacity:ramp(f,item.at+(rapid?17:29),12)}}>✓</div>
 </div>})}
 <Art src="suggesting.png" style={{position:'absolute',left:1195,top:250,width:610,height:680,opacity:ramp(f,25,32),translate:`0 ${mix(50,0,ramp(f,25,40))}px`}}/>
</Stage>};
