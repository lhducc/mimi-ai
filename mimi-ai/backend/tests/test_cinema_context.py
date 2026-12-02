import json
import pytest
from mimi.ui_actions import validate_action


def test_context_actions_are_cinema_only_and_cannot_supply_invented_facts():
    for view in ('schedule', 'price', 'availability', 'adjacent', 'endTime', 'seats', 'clear'):
        service, patch = validate_action(json.dumps({'service': 'cinema', 'contextView': view}))
        assert service == 'cinema' and patch == {'contextView': view}
    for payload in [
        {'service': 'bus', 'contextView': 'price'},
        {'service': 'highlands', 'contextView': 'availability'},
        {'service': 'cinema', 'contextView': 'price', 'price': 1000},
        {'service': 'cinema', 'afterTime': '20:00'},
        {'service': 'cinema', 'contextView': 'schedule', 'afterTime': '25:00'},
        {'service': 'cinema', 'contextView': 'adjacent', 'partySize': 9},
        {'service': 'cinema', 'optionIndex': 4},
        {'service': 'cinema', 'optionIndex': 2, 'time': '20:30'},
        {'service': 'bus', 'contextView': 'price', 'comparisonScope': 'week'},
        {'service': 'cinema', 'comparisonScope': 'week'},
        {'service': 'cinema', 'contextView': 'price', 'comparisonScope': 'month'},
    ]:
        with pytest.raises(ValueError): validate_action(json.dumps(payload))


def test_context_question_preserves_date_selection_and_keeps_options_separate():
    _, patch = validate_action(json.dumps({'service': 'cinema', 'contextView': 'schedule',
        'focusDate': '2026-12-03', 'afterTime': '17:00'}))
    assert 'date' not in patch and 'time' not in patch and 'seats' not in patch
    assert validate_action('{"service":"cinema","optionIndex":2}')[1] == {'optionIndex': 2}
    _, weekly = validate_action('{"service":"cinema","contextView":"price","comparisonScope":"week"}')
    assert weekly == {'contextView': 'price', 'comparisonScope': 'week'}
