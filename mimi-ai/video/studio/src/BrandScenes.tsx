import React from 'react';
import {Interactive,useCurrentFrame} from 'remotion';
import {Art,DISPLAY,Logo,Orbit,Stage,Star,camEase,fade,mix,ramp} from './brand';

export const Presence:React.FC=()=>{const f=useCurrentFrame();return <Stage dark><Orbit x={65} y={380} w={990} h={420} dark progress={ramp(f,8,18)} draw={ramp(f,10,65,camEase)}/><div style={{opacity:fade(f,207)}}>
 <div style={{position:'absolute',left:1000,top:255,opacity:ramp(f,40,25),clipPath:`inset(0 ${100*(1-ramp(f,40,36,camEase))}% 0 0)`}}><Logo width={590}/><div style={{fontSize:44,lineHeight:1.55,marginTop:18,color:'#f1dff9',opacity:ramp(f,65,22)}}>Người bạn AI<br/>cho những nhu cầu mỗi ngày.</div></div>
 <Art src="listening.png" style={{position:'absolute',left:180,top:110,width:680,height:770,translate:`0 ${mix(70,0,ramp(f,0,55))}px`,opacity:ramp(f,0,35)}}/>
 <Star size={44} color="#f5c3ed" style={{position:'absolute',left:1740,top:220,opacity:ramp(f,30,22)}}/>
 </div></Stage>};


export const Signature:React.FC=()=>{const f=useCurrentFrame();return <Stage dark><Orbit x={500} y={360} w={950} h={400} dark progress={.7}/><div style={{opacity:ramp(f,0,25)}}>
 <Art src="welcome.png" style={{position:'absolute',left:720,top:55,width:480,height:480,translate:`0 ${mix(35,0,ramp(f,0,34))}px`}}/>
 <Logo width={400} style={{position:'absolute',left:760,top:530}}/>
 <Interactive.Div name="Signature tagline" style={{position:'absolute',left:0,right:0,top:790,textAlign:'center',fontFamily:DISPLAY,fontSize:74,fontWeight:550,letterSpacing:-1.8,opacity:ramp(f,22,25)}}>Bạn cứ nói, MiMi lo!</Interactive.Div>
 </div></Stage>};
