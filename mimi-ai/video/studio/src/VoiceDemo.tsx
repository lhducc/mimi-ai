import React from 'react';
import {Audio, Video} from '@remotion/media';
import {AbsoluteFill, Freeze, Interactive, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Accent, Art, C, DISPLAY, Enter, FONT, Kicker, Logo, Orbit, Stage, Title, mix, ramp} from './brand';
import edit from './voiceDemoEdit.json';

type Segment={mode:string;turn:number;role:string;fromFrame:number;duration:number;sourceFrame:number};
const SEGMENTS:Segment[]=edit.segments;
const INITIAL_PAIR=edit.facts.cinema.initial.join(', ');
const REFINED_PAIR=edit.facts.cinema.refined.join(', ');
const SELECTED_PAIR=edit.facts.cinema.selected.join(', ');
export const VOICE_DEMO_SEGMENTS=SEGMENTS;
export const VOICE_DEMO_TIMING={intro:90,contentEnd:edit.contentEnd,crescendoFrom:edit.crescendoFrom,outroFrom:edit.outroFrom,duration:edit.duration};
const presentation=(segment:Segment)=>{
 if(segment.mode==='bus')return {number:'02',title:'Một chuyến đi, đúng ý.',detail:'TP. Hồ Chí Minh → Đà Lạt · Chuyến đêm',request:'“Khoảng mười giờ tối, sáng tới nơi nhé.”'};
 if(segment.mode==='drink')return {number:'03',title:'Một ly theo ý thích.',detail:'Bạc xỉu · Cỡ M · Ít ngọt · Ít đá · Nguyễn Huệ',request:'“Bạc xỉu cỡ vừa, ít ngọt, ít đá, mang đi nhé.”'};
 if(segment.turn===1)return {number:'01',title:'Đổi ý, MiMi đổi theo.',detail:`${INITIAL_PAIR} → ${REFINED_PAIR} · Giữ nguyên phim, rạp và suất`,request:'“Lùi lại một hàng, vẫn hai ghế cạnh nhau nhé.”'};
 if(segment.turn===2)return {number:'01',title:'Bạn là người quyết định.',detail:`Đã chọn ${SELECTED_PAIR} · Lựa chọn chưa phải vé phát hành`,request:'“Được rồi, chọn hai ghế đó nhé.”'};
 return {number:'01',title:'Nói một lần. MiMi hiểu ý.',detail:'MiMi gợi ý hai ghế cạnh nhau gần giữa phòng.',request:'“Những mảnh ghép cảm xúc 2 · Quốc Thanh · 20:30 · Hai người.”'};
};

/** Entire untouched app recording: fit, never crop the task or MiMi card. */
const RecordedScreen:React.FC<{segment:Segment}>=({segment})=><div style={{position:'absolute',left:120,top:220,width:1680,height:760,overflow:'hidden',borderRadius:34,border:'2px solid #fff',boxShadow:'0 32px 80px -30px #59257666',background:'linear-gradient(110deg,#f8eefb,#f0e1f7)'}}>
 <Video name="Toàn bộ giao diện và card MiMi" src={staticFile(`voice-proof/voice-${segment.mode}/recording.webm`)} trimBefore={segment.sourceFrame} muted objectFit="contain" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>
</div>;

export const VoiceDemoShot:React.FC<{segment:Segment;hold?:boolean}>=({segment,hold=false})=>{
 const p=presentation(segment);
 return <Stage>
  <div style={{position:'absolute',left:120,top:70,display:'flex',gap:25,alignItems:'center'}}>
   <div style={{width:62,height:62,borderRadius:22,background:C.purple,color:'white',display:'grid',placeItems:'center',fontSize:25,fontWeight:600}}>{p.number}</div>
   <Interactive.Div name="Tiêu đề câu chuyện" style={{fontFamily:DISPLAY,fontWeight:550,fontSize:64,letterSpacing:-2.2}}>{p.title}</Interactive.Div>
  </div>
  <div style={{position:'absolute',right:120,top:153,fontSize:24,color:C.purple,display:'flex',gap:12,alignItems:'center'}}><div style={{width:8,height:8,borderRadius:20,background:C.pink}}/>{segment.role==='request'?'Bạn nói':segment.role==='action'?'MiMi cập nhật giao diện':'MiMi trả lời'}</div>
  {hold?<Freeze frame={0}><RecordedScreen segment={segment}/></Freeze>:<RecordedScreen segment={segment}/>}
  <Interactive.Div name="Chú thích biên tập" style={{position:'absolute',left:125,right:125,bottom:38,fontSize:29,color:C.muted,letterSpacing:-.3,lineHeight:1.4}}>{segment.role==='request'?p.request:p.detail}</Interactive.Div>
  {!hold&&<Audio name="Âm thanh hội thoại thật" src={staticFile(`voice-proof/voice-${segment.mode}/synchronized.wav`)} trimBefore={segment.sourceFrame} volume={.95}/>}
 </Stage>;
};

export const VoiceDemoIntro:React.FC=()=>{const f=useCurrentFrame();return <Stage dark>
 <Orbit x={910} y={290} w={790} h={430} dark progress={ramp(f,0,30)} draw={ramp(f,0,65)}/>
 <Enter style={{position:'absolute',left:130,top:220}}><Kicker dark>Trải nghiệm MiMi</Kicker><Title size={112} style={{marginTop:32}}>Bắt đầu<br/>bằng lời nói.</Title><div style={{fontSize:31,color:'#e8c7f0',marginTop:30}}>MiMi hiểu. Giao diện đổi theo.</div></Enter>
 <Art src="suggesting.png" style={{position:'absolute',left:1120,top:180,width:610,height:690,opacity:ramp(f,8,28),translate:`0 ${mix(45,0,ramp(f,8,35))}px`}}/>
 <Logo width={240} style={{position:'absolute',left:130,top:850}}/>
 </Stage>};

const ResultCard:React.FC<{mode:string;title:string;detail:string;at:number;left:number;top:number;rotate:number}>=({mode,title,detail,at,left,top,rotate})=>{
 const f=useCurrentFrame();const p=ramp(f,at,22);const end=SEGMENTS.filter(s=>s.mode===mode).at(-1);
 if(!end)return null;
 return <div style={{position:'absolute',left,top,width:690,height:420,background:'#fff8ff',border:'2px solid #ffffff',borderRadius:27,overflow:'hidden',color:C.ink,boxShadow:'0 30px 65px -25px #12051c99',rotate:`${rotate}deg`,opacity:p,translate:`${mix(65,0,p)}px ${mix(40,0,p)}px`}}>
  <div style={{height:320,overflow:'hidden',position:'relative'}}><div style={{position:'absolute',width:1440,height:1000,scale:.66,translate:'-198px -190px',transformOrigin:'0 0'}}><Freeze frame={Math.max(0,end.duration-5)}><Video name="Kết quả đã ghi hình" src={staticFile(`voice-proof/voice-${mode}/recording.webm`)} trimBefore={end.sourceFrame} muted style={{width:1440,height:1000}}/></Freeze></div></div>
  <div style={{padding:'18px 24px',fontFamily:DISPLAY,fontSize:30,fontWeight:600}}>{title}<span style={{float:'right',fontSize:23,color:C.purple,fontFamily:FONT,fontWeight:500}}>{detail}</span></div>
 </div>;
};

export const VoiceDemoCrescendo:React.FC=()=> <Stage dark>
 <div style={{position:'absolute',left:120,top:150,width:660}}><Kicker dark>MiMi ơi…</Kicker><Title size={96} style={{marginTop:28}}>Một lời gọi.<br/>Nhiều việc<br/>được gỡ.</Title></div>
 <ResultCard mode="cinema" title="Hai ghế theo ý bạn" detail={edit.facts.cinema.selected.join(' · ')} at={0} left={1025} top={100} rotate={-5}/>
 <ResultCard mode="bus" title="Chuyến đi phù hợp" detail="Đà Lạt" at={52} left={980} top={330} rotate={3}/>
 <ResultCard mode="drink" title="Một ly đúng vị" detail="Ít ngọt · Ít đá" at={108} left={1040} top={560} rotate={-2}/>
 <Sequence from={5} durationInFrames={34} name="MiMi ơi"><Audio src={staticFile('audio/voice/requests/call01.wav')} volume={.85}/></Sequence>
 <Sequence from={56} durationInFrames={53} name="MiMi ơi giúp mình"><Audio src={staticFile('audio/voice/requests/call02.wav')} volume={.85}/></Sequence>
 <Sequence from={118} durationInFrames={33} name="MiMi ơi kết"><Audio src={staticFile('audio/voice/requests/call03.wav')} volume={.85}/></Sequence>
 </Stage>;

export const VoiceDemoOutro:React.FC=()=> <Stage dark>
 <Enter style={{position:'absolute',left:130,top:240}}><Logo width={380}/><Title size={91} style={{marginTop:35}}>Bạn nói. MiMi hiểu.<br/><Accent>Lựa chọn theo bạn.</Accent></Title></Enter>
 <Art src="suggesting.png" style={{position:'absolute',left:1230,top:225,width:530,height:640}}/>
 </Stage>;

export const VoiceDemoBed:React.FC=()=>{const f=useCurrentFrame();return <Audio name="House Vibez · nhạc nền" src={staticFile('audio/music/house-vibez.mp3')} durationInFrames={edit.duration} volume={.04*ramp(f,0,25)*(1-ramp(f,edit.duration-60,60))}/>};

export const VoiceDemo:React.FC<{bgm:boolean}>=({bgm=true})=><AbsoluteFill style={{fontFamily:FONT}}>
 <Sequence name="Bắt đầu bằng lời nói" durationInFrames={90}><VoiceDemoIntro/></Sequence>
 {SEGMENTS.map((segment,i)=><Sequence key={i} name={`${segment.mode} · ${segment.turn+1} · ${segment.role}`} from={segment.fromFrame} durationInFrames={segment.duration}><VoiceDemoShot segment={segment}/></Sequence>)}
 {edit.contentEnd<edit.crescendoFrom&&<Sequence name="Đọc lại kết quả thực tế" from={edit.contentEnd} durationInFrames={edit.crescendoFrom-edit.contentEnd}><VoiceDemoShot hold segment={{...SEGMENTS[SEGMENTS.length-1],role:'result',sourceFrame:SEGMENTS[SEGMENTS.length-1].sourceFrame+SEGMENTS[SEGMENTS.length-1].duration-1}}/></Sequence>}
 <Sequence name="Những lời gọi MiMi" from={edit.crescendoFrom} durationInFrames={180}><VoiceDemoCrescendo/></Sequence>
 <Sequence name="Lựa chọn theo bạn" from={edit.outroFrom} durationInFrames={120}><VoiceDemoOutro/></Sequence>
 {bgm&&<VoiceDemoBed/>}
 </AbsoluteFill>;
