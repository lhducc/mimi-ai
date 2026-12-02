import {LAUNCH_V3_SHOTS as CAMPAIGN_SHOTS,LaunchV3Audio as CampaignAudio,LAUNCH_V3_UNITS as CAMPAIGN_UNITS,LAUNCH_V3_TOTAL} from './LaunchV3';
import {VOICE_DEMO_TIMING as T,VOICE_DEMO_SEGMENTS,VoiceDemoIntro,VoiceDemoShot,VoiceDemoCrescendo,VoiceDemoOutro,VoiceDemoBed} from './VoiceDemo';
import {CombinedV3 as Combined} from './CombinedV3';
export const WORKBENCH={
 name:'MiMi · Voice leads, UI follows',fps:30,width:1920,height:1080,total:LAUNCH_V3_TOTAL+T.duration,background:'#fcf3ff',revision:'2026-12-02-launch-v3-exact-opening',
 shots:[...Object.entries(CAMPAIGN_SHOTS).map(([id,s])=>({id:`launch-${id}`,label:s.label,from:s.from,duration:s.duration,component:CAMPAIGN_UNITS[id as keyof typeof CAMPAIGN_UNITS]})),
 {id:'demo-intro',label:'Bắt đầu bằng lời nói',from:LAUNCH_V3_TOTAL,duration:T.intro,component:VoiceDemoIntro},
 ...VOICE_DEMO_SEGMENTS.map((segment,i)=>({id:`demo-${i}`,label:`${segment.mode} · ${segment.turn+1} · ${segment.role}`,from:LAUNCH_V3_TOTAL+segment.fromFrame,duration:segment.duration,component:VoiceDemoShot,props:{segment}})),
 ...(T.crescendoFrom>T.contentEnd?[{id:'demo-read',label:'Đọc lại lựa chọn',from:LAUNCH_V3_TOTAL+T.contentEnd,duration:T.crescendoFrom-T.contentEnd,component:VoiceDemoShot,props:{hold:true,segment:{...VOICE_DEMO_SEGMENTS.at(-1)!,role:'result',sourceFrame:VOICE_DEMO_SEGMENTS.at(-1)!.sourceFrame+VOICE_DEMO_SEGMENTS.at(-1)!.duration-1}}}]:[]),
 {id:'demo-calls',label:'Những lời gọi MiMi',from:LAUNCH_V3_TOTAL+T.crescendoFrom,duration:180,component:VoiceDemoCrescendo},
 {id:'demo-outro',label:'Lựa chọn theo bạn',from:LAUNCH_V3_TOTAL+T.outroFrom,duration:120,component:VoiceDemoOutro}],
 overlays:[{id:'launch-audio',label:'Launch · voice/SFX/music',from:0,duration:LAUNCH_V3_TOTAL,component:CampaignAudio,props:{bgm:true},schema:[{key:'bgm',type:'boolean',label:'Nhạc nền',default:true}]},{id:'demo-bed',label:'Demo · music',from:LAUNCH_V3_TOTAL,duration:T.duration,component:VoiceDemoBed}],
 captions:[],transitions:[],sfx:[],bgm:[],order:['overlays'],original:Combined,
};
