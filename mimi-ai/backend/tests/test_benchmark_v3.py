import asyncio
import json
from mimi.benchmark_v3 import detailed_feedback, EvaluationProvider
from mimi.config import Settings
from mimi.providers import Completion


def messages(args, error='INVALID_TOOL_ARGUMENTS'):
    return [{'role':'system','content':'Rules'},
            {'role':'assistant','tool_calls':[{'id':'a','function':{'name':'update_ui','arguments':json.dumps(args)}}]},
            {'role':'tool','tool_call_id':'a','content':json.dumps({'error':error})}]


def test_feedback_uses_general_rule_preserves_error_and_original():
    original=messages({'service':'cinema','optionIndex':2,'seats':['F6','F7']})
    changed, audit=detailed_feedback(original)
    value=json.loads(changed[-1]['content'])
    assert value['error']=='INVALID_TOOL_ARGUMENTS' and value['validationCode']=='OPTION_SELECTION_ONLY'
    assert 'F6' not in value['instruction'] and 'optionIndex' in value['instruction']
    assert json.loads(original[-1]['content'])=={'error':'INVALID_TOOL_ARGUMENTS'}
    assert len(audit)==1


def test_schema_error_excludes_input_and_does_not_invent_party():
    result,audit=detailed_feedback(messages({'service':'cinema','contextView':'seats','partySize':0}))
    value=json.loads(result[-1]['content'])
    assert value['validation'][0]['field']=='partySize'
    assert 'input' not in value['validation'][0]
    assert 'ask' in value['instruction']


def test_no_request_cap_or_injection_cost(tmp_path):
    (tmp_path/'payloads').mkdir()
    class Fake:
        def __init__(self, settings, **kwargs):assert settings.max_calls==-1
        async def complete(self,*args):return Completion('x',[],'fake',{'prompt_tokens':5,'completion_tokens':2})
    async def scenario():
        p=EvaluationProvider(Settings(),tmp_path,Fake);p.case='case'
        p.inject={'service':'cinema','optionIndex':2,'seats':['F6']}
        result=await p.complete([],[],None)
        assert result.model=='fault-injection-no-LLM' and len(p.rows)==0
        for _ in range(35):await p.complete([],[],None)
        assert len(p.rows)==35 and all(x['status']=='completed' for x in p.rows)
    asyncio.run(scenario())
