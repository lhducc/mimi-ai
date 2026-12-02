import {Composition,Folder} from 'remotion';
import {LaunchV3,LAUNCH_V3_TOTAL} from './LaunchV3';
import {VoiceDemo,VOICE_DEMO_TIMING} from './VoiceDemo';
import {CombinedV3} from './CombinedV3';
import {Presence} from './BrandScenes';
import {Understanding,ChangeMind} from './LaunchScenes';
export const RemotionRoot:React.FC=()=> <>
 <Composition id="MiMi-Launch" component={LaunchV3} durationInFrames={LAUNCH_V3_TOTAL} fps={30} width={1920} height={1080} defaultProps={{bgm:true}}/>
 <Composition id="MiMi-Demo" component={VoiceDemo} durationInFrames={VOICE_DEMO_TIMING.duration} fps={30} width={1920} height={1080} defaultProps={{bgm:true}}/>
 <Composition id="MiMi-Launch-Demo" component={CombinedV3} durationInFrames={LAUNCH_V3_TOTAL+VOICE_DEMO_TIMING.duration} fps={30} width={1920} height={1080} defaultProps={{bgm:true}}/>
 <Folder name="Review">
  <Composition id="Brand-Reveal" component={Presence} durationInFrames={120} fps={30} width={1920} height={1080}/>
  <Composition id="Intent-Becomes-Choice" component={Understanding} durationInFrames={210} fps={30} width={1920} height={1080}/>
  <Composition id="Voice-Refinement" component={ChangeMind} durationInFrames={270} fps={30} width={1920} height={1080}/>
 </Folder>
</>;
