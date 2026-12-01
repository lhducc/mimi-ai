"""Offline experiment: same pinned VietASR weights, optional decoder hotwords.

Run in the isolated experiment venv. Never changes the live backend or reads test.
"""
import argparse
import hashlib
import importlib.metadata
import json
from pathlib import Path
import re
from time import perf_counter
import wave
from .collect import ROOT
from .dataset import normalize, distance

WORDS = ('MiMi', 'Mimi', 'Mi Mi', 'mimi', 'Highlands', 'highlands', 'Jollibee', 'jollibee')


def token_pieces(word, vocabulary):
    # No training tokenizer was published. Supply explicit legal token paths;
    # this greedy vocabulary segmentation is not claimed to reproduce training BPE.
    remaining = '\u2581' + word.replace(' ', '\u2581')
    result = []
    while remaining:
        candidates = [token for token in vocabulary if not token.startswith('<') and remaining.startswith(token)]
        if not candidates:
            raise ValueError('Hotword cannot be represented by the pinned vocabulary')
        piece = max(candidates, key=len)
        result.append(piece)
        remaining = remaining[len(piece):]
    return result


def name_counts(text):
    return {name: len(re.findall(pattern, text, re.I)) for name, pattern in (
        ('MiMi', r'\bmi\s*mi\b'), ('Highlands', r'\bhighlands\b'), ('Jollibee', r'\bjollibee\b')
    )}


def names(text):
    return {name for name, count in name_counts(text).items() if count}


def prefix_paths(word, vocabulary):
    """Try distinct legal initial pieces without inventing a missing BPE model."""
    full = '\u2581' + word.replace(' ', '\u2581')
    paths = [token_pieces(word, vocabulary)]
    starts = sorted((token for token in vocabulary if not token.startswith('<') and full.startswith(token)), key=len, reverse=True)
    for first in starts[:8]:
        remaining = full[len(first):]
        pieces = [first]
        while remaining:
            options = [token for token in vocabulary if not token.startswith('<') and remaining.startswith(token)]
            if not options:
                break
            piece = max(options, key=len)
            pieces.append(piece)
            remaining = remaining[len(piece):]
        if not remaining and pieces not in paths:
            paths.append(pieces)
    return paths


def run(directory, split, scores, limit=None, paths='greedy', active_paths=4):
    import numpy as np
    import sherpa_onnx
    model = ROOT / 'models/vietasr'
    manifest = json.loads((ROOT / 'model-manifest.json').read_text())['stt']
    for filename, expected in manifest['sha256'].items():
        if hashlib.sha256((model / filename).read_bytes()).hexdigest() != expected:
            raise ValueError('Pinned STT file checksum mismatch')
    vocabulary = {line.rsplit(' ', 1)[0] for line in (model / 'tokens.txt').read_text(encoding='utf-8').splitlines()}
    output = Path(directory)
    hotwords = output / 'decoder-hotwords.txt'
    encoded = [pieces for word in WORDS for pieces in (prefix_paths(word, vocabulary) if paths == 'prefix' else [token_pieces(word, vocabulary)])]
    hotwords.write_text('\n'.join(' '.join(pieces) for pieces in encoded) + '\n', encoding='utf-8')
    rows = [json.loads(line) for line in (output / f'{split}.jsonl').read_text(encoding='utf-8').splitlines()]
    if limit:
        rows = rows[:limit]
    results = []
    for score in scores:
        recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=str(model / 'encoder.int8.onnx'), decoder=str(model / 'decoder.int8.onnx'),
            joiner=str(model / 'joiner.int8.onnx'), tokens=str(model / 'tokens.txt'),
            num_threads=2, decoding_method='modified_beam_search', max_active_paths=active_paths,
            hotwords_file=str(hotwords) if score else '', hotwords_score=score, modeling_unit='')
        details = []
        edits = words = hits = expected_names = false_names = equivalent_edits = repeated_names = 0
        hits_by_name = {name: 0 for name in name_counts('')}
        seconds = decode_seconds = 0
        for row in rows:
            with wave.open(row['audio'], 'rb') as wav:
                if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, 16000):
                    raise ValueError('Expected reviewed 16 kHz mono PCM16')
                audio = np.frombuffer(wav.readframes(wav.getnframes()), dtype=np.int16).astype(np.float32) / 32768
            stream = recognizer.create_stream()
            stream.accept_waveform(16000, audio)
            start = perf_counter()
            recognizer.decode_stream(stream)
            elapsed = perf_counter() - start
            text = stream.result.text
            reference, hypothesis = normalize(row['text']), normalize(text)
            expected, actual = names(row['text']), names(text)
            equivalent_edits += distance(normalize(re.sub(r'\bmi\s+mi\b', 'mimi', row['text'], flags=re.I)),
                                         normalize(re.sub(r'\bmi\s+mi\b', 'mimi', text, flags=re.I)))
            expected_counts, actual_counts = name_counts(row['text']), name_counts(text)
            repeated_names += sum(max(0, actual_counts[name] - max(1, expected_counts[name])) for name in actual_counts)
            for name in expected & actual:
                hits_by_name[name] += 1
            edits += distance(reference, hypothesis)
            words += len(reference)
            hits += len(expected & actual)
            expected_names += len(expected)
            false_names += len(actual - expected)
            seconds += len(audio) / 16000
            decode_seconds += elapsed
            details.append({'promptId': row['promptId'], 'reference': row['text'], 'transcript': text,
                            'decodeMs': round(elapsed * 1000, 2), 'missedNames': sorted(expected - actual),
                            'falseNames': sorted(actual - expected)})
        summary = {'score': score, 'utterances': len(rows), 'werNormalized': edits / words,
                   'werWithMiMiSpacingEquivalent': equivalent_edits / words, 'excessNameRepetitions': repeated_names,
                   'expectedNames': expected_names, 'namesRecognized': hits, 'falseNames': false_names,
                   'recognizedByName': hits_by_name,
                   'meanDecodeMs': round(decode_seconds / len(rows) * 1000, 2), 'decodeRtf': decode_seconds / seconds}
        print(json.dumps(summary), flush=True)
        results.append({**summary, 'details': details})
        report = {'status': 'decoder-experiment-not-weight-finetuning', 'split': split,
                  'sherpaVersion': importlib.metadata.version('sherpa-onnx'), 'model': manifest,
                  'runtimeChanged': False, 'testEvaluated': False, 'tokenPaths': paths, 'activePaths': active_paths,
                  'scope': 'Whole recorded WAV, same modified-beam decoder with/without hotwords. No LLM/postcorrection. Not a streaming microphone latency benchmark. Token paths are greedy legal vocabulary pieces, not original BPE recipe.',
                  'results': results}
        (output / f'decoder-bias-{split}-{paths}-{active_paths}.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--data-dir', type=Path, default=ROOT / 'data/stt-training/export')
    parser.add_argument('--split', choices=['train', 'dev'], default='train')
    parser.add_argument('--scores', default='0,3,5,8')
    parser.add_argument('--limit', type=int)
    parser.add_argument('--token-paths', choices=['greedy', 'prefix'], default='greedy')
    parser.add_argument('--active-paths', choices=[4, 8, 16], type=int, default=4)
    args = parser.parse_args()
    values = [float(value) for value in args.scores.split(',')]
    if not values or any(not 0 <= value <= 20 for value in values):
        parser.error('Hotword scores must be between 0 and 20')
    run(args.data_dir, args.split, values, args.limit, args.token_paths, args.active_paths)
