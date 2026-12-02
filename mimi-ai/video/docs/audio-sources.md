# Audio sources and technical notes

Prepared 02/12/2026 for MiMi launch/demo. This sourcing agent has **not listened to these files**. Measurements and source descriptions are not listening judgments. The maker must audition them in the actual mix before declaring audio QA complete.

## Music

Selected underscore candidate: **House Vibez — Lily J**, copied byte-for-byte from the installed video-shotcraft BGM assets to `public/audio/music/house-vibez.mp3`.

- Original source URL recorded by the skill: <https://assets.mixkit.co/music/745/745.mp3>.
- Official catalog verification: <https://mixkit.co/free-stock-music/house/> lists House Vibez by Lily J, 1:51, tagged relaxed/melodic house.
- Official license page: <https://mixkit.co/license/#musicFree> lists Stock Music under the Free License. Official music landing page <https://mixkit.co/free-stock-music/> states tracks can be used without attribution or signup, and identifies YouTube videos, podcasts and online advertising as uses. Music has its own license, separate from stock video or SFX.
- The official full music-license panel was also verified at <https://mixkit.co/license/modal/musicFree/>: commercial/noncommercial web and social-media video uses are permitted; CDs/DVDs, television/radio broadcast and video games are excluded. Do not register this track with a rights-management service or release a music-only remix. The present deliverable is an online product video, not a broadcast license.
- The official pages above were successfully read with the web tool. A direct Python fetch of the license page returned HTTP403; no bypass attempted. No claim of saving a complete license-text snapshot.
- Do not redistribute the music as a standalone stock asset or claim ownership of the composition. It is supplied here for the MiMi video production with provenance.
- `public/audio/music/music-manifest.json` contains SHA-256, measured duration, format and levels.

Measured MP3 decoding: 111.46449s, 44.1kHz stereo, sample peak 0dBFS, overall RMS −12.131dBFS. Decode reaches full scale, so give ample mixing headroom. Starting point: volume0.05–0.12 under speech, depending on voice levels; fade both ends and duck in dialogue. This is a starting gain, not proof that the final mix is clear or unclipped.

Simple 10ms energy-onset autocorrelation has its strongest candidate near122.45 BPM (the skill notes ~123 BPM). This is **not** a fitted beat grid or a transient alignment check. Use as a quiet underscore; do not claim frame-accurate beat-synchronized editing without separate analysis and rendered-output verification.

## Freesound attempt and fallback decision

Normal skill helper was used to search CC0 files:

- `short soft whoosh` returned [UI Hover Micro Swish — Qvantor](https://freesound.org/people/Qvantor/sounds/878248/) and [short shimmer/whoosh — CJDeets](https://freesound.org/people/CJDeets/sounds/449645/).
- `dry mechanical click` returned [Click and Pop — GammaGool](https://freesound.org/people/GammaGool/sounds/730488/).
- `subtle shimmer` returned [UI Hover Glass Ping — Qvantor](https://freesound.org/people/Qvantor/sounds/878247/).
- The `short airy impact` search returned **HTTP429 Too Many Requests**. Automated Freesound calls stopped as required by the skill. No proxy, alternate endpoint, login bypass or old template sample substitution was used.

Search-result license labels alone are not a download-time license verification. These candidates were **not downloaded, used, or represented as licensed production files**. The first query's output is preserved in `public/audio/sfx/sfx-search-whoosh.json`.

To continue without blocking the user's overnight work, the production uses four original procedural motion cues. This deliberate sound design choice also allows a quieter custom MiMi signature rather than borrowing stock notification beeps. They are post-production punctuation, not sounds claimed to come from the live application. The dry click is an abstract tactile emphasis, not a sampled recording of a particular physical device.

## Original SFX assets

All four are original deterministic synthesis, generated directly as 48kHz mono PCM16 WAV by `public/audio/sfx/generate-original.py`. No external audio recordings, melodic samples or source assets were used. The source script and `original-audio-manifest.json` travel with the project. The manifest records hashes, measured sample peak/RMS, purpose and changes. These assets are not labeled “CC0 Freesound”; they are original project assets without third-party sample-license dependencies.

| File in `public/audio/sfx/` | Duration | Sample peak | RMS | 10ms energy-peak position | Purpose |
|---|---:|---:|---:|---:|---|
| `mimi-soft-whoosh.wav` |0.65s|−12.001dBFS|−27.068dBFS|0.31s /9.3f|One camera/page movement, soft noise envelope |
| `mimi-dry-click.wav` |0.13s|−14.001dBFS|−33.493dBFS|0.00s /0f|Single purposeful tap emphasis |
| `mimi-soft-impact.wav` |0.85s|−15.002dBFS|−31.751dBFS|0.01s /0.3f|Quiet hero/logo settle, not trailer boom |
| `mimi-brand-shimmer.wav` |1.25s|−17.001dBFS|−31.292dBFS|0.01s /0.3f|Original glass-like brand flourish, reveal/outro only |

Use sparse cues; no every-word clicks or each-card shimmer. Keep the shimmer for a brand event rather than generic UI feedback. If the final mix makes any cue sound game-like or distracting, omit it or revise the original generator and re-measure.

The energy peak is a 10ms RMS window, not LUFS/true peak or a guaranteed semantic action point. The whoosh should generally start before its intended visual landing; do not align its file head to a landing and assume it is synchronized. Source peak lag and render-pipeline audio offset are separate quantities. Final rendered alignment must be checked, not inferred from this table.

## Tool and measurement limitations

The supplied Remotion ffprobe decodes/probes these files. The bundled minimal ffmpeg lacks `f32le` output and `astats`; the skill's automatic `analyze` for the music therefore failed. Music was decoded through the supported PCM16 WAV path, measured with NumPy, and the temporary decoded WAV removed. Original SFX measurements are taken from the final PCM16 sample arrays. These are sample-domain measurements, not perceptual loudness or true-peak measurements.

Root owns ElevenLabs/voice provenance and timing. No ElevenLabs credits or UI were accessed by this sourcing task. The music/no-music final exports must use the same video/SFX/voice timeline, with only the BGM track disabled.

## Rendered launch-v4 verification

Analyzed `out/mimi-launch-v4.mp4`, SHA256 `acfea98bd6433d111d829613340879c6450ea74d92db78018a4a3d2aaebd3aeb`. Detailed measurements are in `public/audio/music/analysis/rendered-launch-v4.json`.

- Source music vs decoded rendered mix cross-correlation at six3s probes (2–5,17–20,28–31,40–43,47–50,59–62s) gave **0.000s lag at all probes**, at16kHz sample resolution. Normalized correlation0.99049–0.99999; one probe includes the end of a duck ramp. No source-grid phase was altered and no generic AAC offset was assumed.
- Whole decoded mix: integrated loudness **−21.011LUFS**, measured with pyloudnorm BS1770 K-weighted/gated400ms blocks. Sample peak **−2.088dBFS**; approximate4× reconstructed true peak **−2.075dBTP**, using SciPy resample_poly. Zero PCM samples reached the clipping threshold. The4× estimate is not a certified true-peak meter.
- Decoded audio duration70.016s includes AAC tail padding; video timeline remains70s. This measurement alone does not certify mux duration or tail audibility.
- This verifies the rendered music waveform offset and available mix levels; it does **not** change the earlier failed strict kick-grid acceptance into a pass. No subjective listening was performed by this agent.

## Final launch-v5 and demo-v4 audio verification

Final launch video `out/mimi-launch-v5.mp4` SHA256 is `74f47cb6e329f05716a963639f03ba72888dbf0eae250a0b4caf1b10b0ecc2ce`. Both launch-v4 and launch-v5 were actually decoded to PCM16/48kHz stereo, and the complete decoded PCM SHA256 matched exactly. Thus the v4 audio measurements above apply to v5; no claim of visual parity is made. The identity check and inherited measurements are recorded in `analysis/rendered-launch-v5.json`.

Final demo `out/mimi-demo-v4.mp4` SHA256 is `2eaa950e3cc3ae8249534b9f85938c9585432d54db8af83e214b8739f8e58a0a`. Eight source-music cross-correlation probes spanning4.8–94s all measured **0.000s rendered lag** at16kHz sample resolution, with normalized correlation0.999819–0.999982. Whole-mix integrated loudness is **−16.291LUFS**; sample peak **−1.841dBFS**, approximate4× reconstructed true peak **−1.836dBTP**, zero clipped PCM samples, RMS **−21.828dBFS**. Decoded AAC duration100.01067s includes tail padding; timeline is100s. Details are in `analysis/rendered-demo-v4.json`.

These final outputs were measured directly. Measurements do not replace listening for speech intelligibility, syllable joins, mix taste or narrative rhythm, and do not certify a global beat grid. The sourcing/editing agent performed no subjective listening.
