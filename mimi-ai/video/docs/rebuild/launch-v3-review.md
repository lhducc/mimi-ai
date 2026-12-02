# Launch V3 — independent review, 02/12/2026

Verdict: no blocking defect found in the inspected source, audio assembly, or supplied stills. This is a partial review; the V3 final MP4 was not present when reviewed. It does not certify final moving playback or the rendered audio mix. Production code and the locked demo were not edited.

Review basis: current request to retain the teammate film's EXACT complete first 25 seconds, new user supplied Gia Huy opening voice, original picture extended through the question at 28 seconds, followed by the MiMi campaign. Applied video-shotcraft `final-review.md` and `aesthetic-rules.md`. Exact Gallery fidelity is not a requested acceptance criterion.

## Supported conclusions

1. B1/P4 ✓ Frames 0–839: `ReferenceOpening` reads the original video from its beginning, muted, without speed change, start offset, overlays, or an intervening cut. Both `E:/Donwload/mimi launch teamate.mp4` and `video/public/reference/teammate-launch.mp4` have SHA256 `c730ed9e84a47a0622534a9178c8c585807096181020b541af959c0620b3bd11`. This preserves the original first 25 seconds, including original embedded subtitles, rather than the shorter V2 reinterpretation. Final-output frame identity remains to be checked after render/encoding.

2. F1/P2 ✓ Inspected f60 invitation, f180 switching cinema apps, f270 film/session/seat/contact steps, f390 restarting the travel form, f480 separate service screens, f555 changed choices requiring repeated steps, f645/f720 growing task list, f780/f839 question. The pain point sequence remains present, in source order. Paragraph 4's Da Lat introduction at 11.1s and paragraph 5's restarting line at 12.55s are separate in the manifest; the still at f390 shows the latter. Original motion between sampled frames was not watched.

3. Q/B2 ✓ f839→840: the fully resolved question cuts intentionally to MiMi's mascot and brand stage. No blank or broken intermediate layout appears in this inspected boundary pair. f959 has the completed wordmark and description; the story proceeds from question to answer/reveal. f1285→1286 preserves the context surface position and adds the seat-screen line; no surface jump is evident in these samples.

4. A5 ✓ The 28-second, 48kHz opening WAV was independently reconstructed in memory from its nine paragraph WAVs at the manifest placements. Every paragraph matches the assembled master sample for sample, and the complete master equals those nine unique placements plus silence. No duplicated paragraph, overlap, resampling, or extra audio occurs in this assembly. Interparagraph gaps are 0.83, 0.15, 0.28, 0.17, 0.33, 0.24, 0.85, and 1.56 seconds. Source intervals are nonoverlapping. This verifies file assembly, not subjective cut naturalness or word accuracy against the source MP3.

5. A2/B1 ✓ Retimed body voice cue windows are nonoverlapping. Presence voice f841–955 ends before customer request f968–1273. Understanding voice f1304–1425 ends before refinement f1520–1609; reply f1634–1673 precedes acceptance f1679–1744. Journey f1796–1840 and coffee f1916–1967 remain inside their scenes. Source audio is muted and earlier V2 opening voice cues are filtered out.

6. A2 ✓ Final call is scheduled f2113 for 33 frames; answer starts f2148 for 61 frames. Independent source measurement using 10ms RMS blocks above −40dBFS yields final-call activity 70.643–71.313s and answer activity 71.820–73.430s: approximately 0.507s response gap. This supports the intended half-second response, within the analysis resolution of the plan's 0.517s. It is source/timeline evidence; codec output delay and mixed-output activity have not been measured for V3.

7. B1/B3/R1 ✓ Shot boundaries are contiguous, sum to 2306 frames at 30fps (76.8667s), and the final scene spans f2156–2305. `FastSignature` offsets its local animation by 28 frames; logo is already visible on entry and tagline reaches full opacity around f2175, leaving more than four seconds of branding. f2160/f2220 show the expected resolved layout. A separately stated 100-second demo would yield 176.8667s combined, under three minutes; that combined output was not inspected.

8. V1/V3/Q ✓ f840 onward retains MiMi's lavender/pink/purple, original mascot/logo, rounded soft surfaces and quiet orbital details. f1750 shows accepted E5/E6; f1796 bus and f1916 coffee are distinct service examples; f2155 shows all three calls/cards resolved. No clipping, missing artwork, unrelated neon/metal style, or obviously broken masking was found in these samples. Original opening is intentionally retained per user instruction; rules about redesigning its typography or choreography do not override exact preservation.

9. P1/P2/F3/D1 ✓ Source and samples present requests, suggestions and selected seats rather than issued tickets, successful payment or a live partner response. Main cinema/refinement segment is specific and follows the user's changes. These marketing scenes do not establish live end-to-end capability. No secrets or private contact details are visible in inspected samples; the opening's example name is embedded in the user supplied source.

10. S3/A5 ✓ Audio cue starts are retimed using the owning V2 shot's offset, and every cue has an explicit duration. BGM ducking follows new opening paragraph windows and retimed body narration. No claim is made that this proves audible SFX, ideal music balance or beat alignment.

## Suggested polish and scope limits

11. Q11 △ Secondary labels, service details and small seat text are below the skill's 1080p narrative-caption target. Large story headlines remain the dominant readable layer in inspected samples. Do not alter the exact original opening merely to satisfy this generic threshold. Full-resolution crops and 480px moving playback should determine whether any body detail intended to be read needs adjustment.

12. R2 △ The rapid ending's third card settles at local f131 (global f2137), leaving 19 frames before the signature cut; its secondary checkmark reaches full opacity at local f136, leaving 14 frames. Main card has the intended half-second rest; the decorative tick is slightly shorter. No blocker found in f2155.

13. A1/A3/A6/A7/A9/S1/S4/S5 ? No listening or final MP4 playback occurred. Naturalness of paragraph cuts, speech/music balance, SFX audibility/character, clipping, output audio delay, measured beat alignment and full-output final response gap remain unverified. Do not substitute prior-version measurements or this RMS source check for V3 output validation.

14. A8 ? Music and no-music V3 MP4 exports were unavailable. Same-timeline picture/SFX equality was not validated. A10/SFX licensing provenance was not re-audited in this limited revision review; current files are carried forward rather than newly sourced here.

15. Q/R3/R4/P1 ? The supplied stills were inspected via `launch-v3-contact-review.jpg`; unseen frames, camera/motion stability, asset-loading determinism, complete transition playback, codec sharpness and final end frame remain unverified. Still frames support composition conclusions only. Abstract marketing art is not an attempted reconstruction of an existing product screen (Q1/Q9/Q10); no document, 3D UI texture or physical object-orbit requirement applies (Q2/Q7/C3). Q5/Q8's preferred choreography does not supersede the explicitly retained opening or established ending.

16. S1–S6 / P2 ? No exact Gallery card or variant was requested, so no exact demo comparison was imposed. The retained reference has stronger direct evidence: identical source file and unmodified timeline playback.

## Remaining delivery gate

No source/still blocker identified. Required before claiming full final-review approval: inspect the rendered V3 file's frame count/duration and opening correspondence, observe its full moving playback, listen to the finished mix, check rendered peaks and ending gap, and verify any delivered no-music counterpart. Preserve the locked demo.


## Maker rendered-output verification

Latest export out/final/mimi-launch-v3.mp4 completed. ffprobe:2306frames,1920×1080,30fps,H.264/AAC,76.885s container (76.8667s video). Decoded audio peak−4.65dBFS, zero full-scale samples. No-music output copies identical video packets. Locked demo export hash unchanged. Exact file hash and measurements in launch-v3-export.json. These are technical checks, not subjective audio listening/full-speed playback certification.
