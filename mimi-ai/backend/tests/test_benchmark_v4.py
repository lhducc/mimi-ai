from copy import deepcopy
import pytest
from mimi.benchmark_v4 import grade_turn, frozen_recovery_input, assert_paired_inputs


def evidence():
    state={'date':'2026-12-03','seats':[]}
    row={'before':{'state':deepcopy(state)}, 'after':{'state':deepcopy(state)},
         'answer':'Bạn muốn xem phim nào?', 'events':[], 'paidRequestCount':0}
    oracle={'ui':{'seats':[]},'preserve':['date','seats'],
            'facts':{'service':'cinema','state':{**state,'cinemaContext':None}}}
    return row,oracle


def test_no_semantic_pass_without_attributed_review_and_no_model_credit_for_policy():
    row,oracle=evidence()
    grade=grade_turn(row,oracle)
    assert grade['taskPassed'] is None and grade['needsReview']
    assert grade['execution']=='policy-only' and not grade['eligibleForModelQualityRate']
    assert grade_turn(row,oracle,{'reviewer':'QA','claimsCorrect':True})['taskPassed']


def test_review_cannot_override_detected_wrong_claim_or_selection():
    row,oracle=evidence();row['answer']='Có ba phương án ghế.';row['paidRequestCount']=2
    review={'reviewer':'QA','claimsCorrect':True}
    assert grade_turn(row,oracle,review)['taskPassed'] is False
    row['answer']='Bạn muốn xem phim nào?';row['after']['state']['date']='2026-12-08'
    assert not grade_turn(row,oracle,review)['selectionPreserved']
    assert not grade_turn(row,oracle,review)['taskPassed']


def test_rejected_candidate_is_visible_even_if_final_succeeds():
    row,oracle=evidence();row['paidRequestCount']=2
    row['events']=[{'reason':'CINEMA_RESPONSE_MISMATCH','candidateText':'Mình đã thanh toán.'}]
    grade=grade_turn(row,oracle,{'reviewer':'QA','claimsCorrect':True})
    assert grade['taskPassed'] and grade['modelAnswerNeededRecovery']
    assert grade['modelFirstAttemptPassed'] is False
    assert grade['rejectedModelAnswers'][0]['detectedErrors']==['TRANSACTION_NOT_CONFIRMED']


def test_recovery_comparison_requires_identical_history_context_and_fault():
    seed=frozen_recovery_input({'service':'cinema'},[{'role':'user','content':'Hai người'}],{'partySize':0})
    other=deepcopy(seed);assert_paired_inputs([seed,other])
    other['input']['history'][0]['content']='Ba người'
    with pytest.raises(ValueError,match='HASH_MISMATCH'):assert_paired_inputs([seed,other])
    other=frozen_recovery_input({'service':'cinema'},[],{'partySize':0})
    with pytest.raises(ValueError,match='NOT_IDENTICAL'):assert_paired_inputs([seed,other])


def test_actual_request_usage_is_required():
    row,oracle=evidence();row.pop('paidRequestCount')
    with pytest.raises(ValueError,match='COUNT_REQUIRED'):grade_turn(row,oracle)


def test_tool_repair_is_not_an_immediate_model_success():
    row,oracle=evidence();row['paidRequestCount']=2
    row['events']=[{'type':'tool.result','ok':False}]
    grade=grade_turn(row,oracle,{'reviewer':'QA','claimsCorrect':True})
    assert grade['taskPassed'] and grade['modelNeededRecovery']
    assert grade['modelFirstAttemptPassed'] is False
