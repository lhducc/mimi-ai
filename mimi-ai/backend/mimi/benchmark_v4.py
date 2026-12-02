"""Offline v4 grading. Never calls a model or mutates old benchmark evidence."""
from copy import deepcopy
import hashlib
import json
from .cinema_response import cinema_response_errors


def frozen_recovery_input(context, history, invalid_call):
    """Create once per scenario; all model/feedback pairs receive identical evidence."""
    seed = deepcopy({'context': context, 'history': history, 'invalidCall': invalid_call})
    raw = json.dumps(seed, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return {'input': seed, 'sha256': hashlib.sha256(raw).hexdigest()}


def assert_paired_inputs(seeds):
    if not seeds or len({seed['sha256'] for seed in seeds}) != 1:
        raise ValueError('RECOVERY_INPUTS_NOT_IDENTICAL')
    for seed in seeds:
        actual = frozen_recovery_input(**{'context': seed['input']['context'],
            'history': seed['input']['history'], 'invalid_call': seed['input']['invalidCall']})
        if actual['sha256'] != seed['sha256']:
            raise ValueError('RECOVERY_INPUT_HASH_MISMATCH')


def grade_turn(row, oracle, review=None):
    """Oracle is frozen independently from the observed UI, before the paid run.

    Concrete parser checks do not earn a semantic pass by themselves. Every final
    answer needs an attributed review; keep failed/recovered candidates visible.
    """
    before = row.get('before', {}).get('state', {})
    after = row.get('after', {}).get('state', {})
    checks = {}
    for field, expected in oracle['ui'].items():
        checks[field] = after.get(field) == expected
    preserved = all(after.get(k) == before.get(k) for k in oracle.get('preserve', []))
    errors = cinema_response_errors(row.get('answer', ''), oracle['facts'])
    candidates = [e['candidateText'] for e in row.get('events', [])
                  if e.get('reason') == 'CINEMA_RESPONSE_MISMATCH' and 'candidateText' in e]
    review_complete = bool(review and review.get('reviewer') and isinstance(review.get('claimsCorrect'), bool))
    request_count = row.get('paidRequestCount')
    if not isinstance(request_count, int) or isinstance(request_count, bool) or request_count < 0:
        raise ValueError('ACTUAL_PAID_REQUEST_COUNT_REQUIRED')
    ui_passed = bool(checks) and all(checks.values())
    final_exists = bool(row.get('answer', '').strip()) and not row.get('error') and not any(
        e.get('type') == 'error' for e in row.get('events', []))
    answer_passed = (not errors and review['claimsCorrect']) if review_complete else None
    complete = ui_passed and preserved and final_exists and not errors
    task_passed = bool(complete and answer_passed) if review_complete else (False if not complete else None)
    recovery = bool(candidates) or any(e.get('type') == 'tool.result' and e.get('ok') is False
                                      or e.get('type') == 'orchestration.recovery' for e in row.get('events', []))
    return {'uiChecks': checks, 'uiPassed': ui_passed, 'selectionPreserved': preserved,
            'detectedAnswerErrors': errors, 'answerPassed': answer_passed,
            'needsReview': not review_complete, 'review': deepcopy(review),
            'taskPassed': task_passed,
            'paidRequestCount': request_count, 'execution': 'policy-only' if request_count == 0 else 'model-assisted',
            'eligibleForModelQualityRate': request_count > 0,
            'rejectedModelAnswers': [{'text': text, 'detectedErrors': cinema_response_errors(text, oracle['facts'])}
                                     for text in candidates],
            'modelAnswerNeededRecovery': bool(candidates), 'modelNeededRecovery': recovery,
            'modelFirstAttemptPassed': (task_passed and not recovery) if request_count > 0 else None}
