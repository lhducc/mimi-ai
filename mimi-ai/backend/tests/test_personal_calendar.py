from mimi.personal_calendar import calendar_conflicts


def event():
    return {'text': 'Họp nhóm', 'at': '2026-12-04T07:00:00+07:00',
            'endAt': '2026-12-04T07:45:00+07:00',
            'atLocal': '07:00 ngày 04/12/2026', 'endLocal': '07:45 ngày 04/12/2026'}


def context(at, end=None):
    return {'state': {'scheduleWindow': {'at': at, 'endAt': end}}}


def test_calendar_uses_absolute_time_and_distinguishes_buffer_from_overlap():
    facts = calendar_conflicts([event()], context('2026-12-04T01:00:00Z', '2026-12-04T03:00:00Z'))
    assert facts['conflicts'][0]['status'] == 'insufficient_buffer'
    assert facts['conflicts'][0]['gapMinutes'] == 15
    assert facts['conflicts'][0]['requiredBufferMinutes'] == 30
    overlap = calendar_conflicts([event()], context('2026-12-04T06:00:00+07:00', '2026-12-04T12:15:00+07:00'))
    assert overlap['conflicts'][0]['status'] == 'overlap'
    assert not calendar_conflicts([event()], context('2026-12-04T08:15:00+07:00'))['conflicts']
    assert not calendar_conflicts([event()], context('2026-12-05T08:00:00+07:00'))['conflicts']


def test_unknown_or_malformed_window_does_not_claim_a_free_schedule():
    assert calendar_conflicts([event()], {'state': {}}) is None
    assert calendar_conflicts([event()], context('invalid')) is None
    assert calendar_conflicts([event()], context('2026-12-04T08:00:00')) is None
    assert calendar_conflicts([event()], context('2026-12-04T08:00:00+07:00', '2026-12-04T07:00:00+07:00')) is None
