"""Measure catalog-name hint coverage on saved raw train/dev output, never test."""
import argparse
import json
from pathlib import Path
from time import perf_counter
from mimi.config import ROOT
from mimi.stt_context import entity_hints


def evaluate(directory):
    directory = Path(directory)
    catalog = json.loads((ROOT.parent / 'fixtures/services.json').read_text(encoding='utf-8'))
    reports = {}
    for split in ('train', 'dev'):
        saved = json.loads((directory / f'baseline-{split}.json').read_text(encoding='utf-8'))
        rows = saved if isinstance(saved, list) else saved['results']
        details = []
        expected_total = raw_hits = hint_hits = extras = 0
        elapsed = []
        for row in rows:
            expected = {name for h in entity_hints(row['reference'], catalog)
                        if h['evidence'] == 'catalog-exact' for name in h['candidates']}
            start = perf_counter()
            hints = entity_hints(row['rawTranscript'], catalog)
            elapsed.append((perf_counter() - start) * 1000)
            raw = {name for h in hints if h['evidence'] == 'catalog-exact' for name in h['candidates']}
            suggested = {name for h in hints for name in h['candidates']}
            expected_total += len(expected)
            raw_hits += len(raw & expected)
            hint_hits += len(suggested & expected)
            extras += len(suggested - expected)
            details.append({'promptId': row['promptId'], 'expectedCatalogMentions': sorted(expected),
                            'rawExactNames': sorted(raw), 'hints': hints,
                            'unexpectedCandidates': sorted(suggested - expected)})
        reports[split] = {'utterances': len(rows), 'expectedCatalogMentions': expected_total,
                          'rawExactMatches': raw_hits, 'mentionsCoveredByHints': hint_hits,
                          'unexpectedCandidates': extras, 'meanHintMs': round(sum(elapsed) / len(elapsed), 3),
                          'maxHintMs': round(max(elapsed), 3), 'details': details}
    report = {'status': 'context-hints-not-weight-finetuning', 'rawSttUnchanged': True,
              'testEvaluated': False, 'scope': 'Catalog-name candidate coverage, including negated mentions; not WER improvement, user intent accuracy or confirmed UI actions. Same speaker, small dataset. Reference mentions use exact current catalog variants only.',
              'splits': reports}
    (directory / 'context-evaluation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    return {split: {key: value for key, value in result.items() if key != 'details'} for split, result in reports.items()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--data-dir', type=Path, default=ROOT / 'data/stt-training/export')
    args = parser.parse_args()
    print(json.dumps(evaluate(args.data_dir), ensure_ascii=True, indent=2))
