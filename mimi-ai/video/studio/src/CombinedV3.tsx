import React from 'react';
import {AbsoluteFill,Sequence} from 'remotion';
import {LaunchV3,LAUNCH_V3_TOTAL} from './LaunchV3';
import {VoiceDemo,VOICE_DEMO_TIMING} from './VoiceDemo';
export const CombinedV3:React.FC<{bgm:boolean}>=({bgm=true})=><AbsoluteFill>
 <Sequence durationInFrames={LAUNCH_V3_TOTAL}><LaunchV3 bgm={bgm}/></Sequence>
 <Sequence from={LAUNCH_V3_TOTAL} durationInFrames={VOICE_DEMO_TIMING.duration}><VoiceDemo bgm={bgm}/></Sequence>
</AbsoluteFill>;
