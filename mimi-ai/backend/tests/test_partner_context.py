import json
import pytest
from mimi.partner_policy import partner_selection_error, partner_presentation_error
from mimi.ui_actions import validate_action


@pytest.mark.parametrize('raw', ['[]', 'null', '"bus"', '{"service":"bus","seats":null}'])
def test_selection_guard_defers_malformed_arguments_to_typed_validator(raw):
    assert partner_selection_error('Chọn hai ghế', raw, {}) is None
    with pytest.raises(ValueError):
        validate_action(raw)


@pytest.mark.parametrize('text,action', [
    ('Chuyến nào rẻ nhất, chưa chọn nha', {'service': 'bus', 'tripId': 't1'}),
    ('Gợi ý hai chỗ gần nhau', {'service': 'bus', 'seats': ['A01', 'A02']}),
    ('Size nào rẻ hơn?', {'service': 'highlands', 'productId': 'coffee', 'quantity': 2, 'size': 'S'}),
    ('Đừng đổi ly thứ hai, cho xem giá thôi', {'service': 'highlands', 'lineIndex': 2, 'size': 'L'}),
])
def test_comparison_does_not_authorize_selection(text, action):
    assert partner_selection_error(text, json.dumps(action), {'service': action['service'], 'state': {'count': 2}})['error'] == 'PARTNER_SELECTION_REQUIRED'


@pytest.mark.parametrize('text,action', [
    ('Chọn chuyến thứ hai', {'service': 'bus', 'referenceIndex': 2}),
    ('Chọn chuyến thứ hai, chưa chọn ghế', {'service': 'bus', 'referenceIndex': 2}),
    ('Mình lấy phương án 1', {'service': 'bus', 'seatOptionIndex': 1}),
    ('Đổi ly thứ hai sang size L', {'service': 'highlands', 'lineIndex': 2, 'size': 'L'}),
    ('Cho xem so sánh size', {'service': 'highlands', 'partnerView': 'sizes', 'focusProductId': 'coffee'}),
])
def test_explicit_selections_and_read_only_presentations_allowed(text, action):
    assert partner_selection_error(text, json.dumps(action), {}) is None


def test_context_schema_separates_presentation_and_mutation():
    for action in [
        {'service': 'bus', 'partnerView': 'price', 'departAfter': '18:00', 'maxPrice': 300000},
        {'service': 'highlands', 'lineIndex': 2, 'size': 'L'},
        {'service': 'highlands', 'unitIndex': 2, 'size': 'L'},
        {'service': 'highlands', 'lineIndex': 1, 'quantity': 20},
        {'service': 'highlands', 'unitIndex': 400, 'size': 'L'},
        {'service': 'highlands', 'partnerView': 'sizes', 'focusProductId': 'coffee'},
        {'service': 'bus', 'referenceIndex': 2},
        {'service': 'bus', 'seatOptionIndex': 1},
    ]:
        assert validate_action(json.dumps(action))[1]
    for action in [
        {'service': 'bus', 'partnerView': 'price', 'tripId': 'morning'},
        {'service': 'highlands', 'partnerView': 'sizes', 'quantity': 2},
        {'service': 'bus', 'seatOptionIndex': 1, 'count': 5},
        {'service': 'bus', 'referenceIndex': 2, 'date': '2026-12-07'},
        {'service': 'highlands', 'partnerView': 'seats'},
        {'service': 'highlands', 'unitIndex': 2, 'lineIndex': 1, 'size': 'L'},
        {'service': 'highlands', 'unitIndex': 2, 'quantity': 2},
        {'service': 'highlands', 'lineIndex': 1, 'quantity': 21},
        {'service': 'highlands', 'unitIndex': 401, 'size': 'L'},
        {'service': 'cinema', 'partnerView': 'price'},
    ]:
        with pytest.raises(ValueError):
            validate_action(json.dumps(action))


def test_passenger_count_policy_distinguishes_live_form_from_fixture_seat_count():
    fixture = {'service': 'bus', 'state': {'passengerCountMode': 'seats', 'count': 0}}
    assert partner_selection_error('Đổi thành ba người', '{"service":"bus","count":3}', fixture)['error'] == 'PASSENGERS_DERIVED_FROM_SEATS'
    seats = '{"service":"bus","seats":["A01","A02"]}'
    assert partner_selection_error('Chọn hai ghế A01, A02', seats, fixture) is None
    live = {'service': 'bus', 'state': {'source': 'partner-sandbox', 'count': 3}}
    assert partner_selection_error('Chọn hai ghế A01, A02', seats, live)['error'] == 'PASSENGER_SEAT_COUNT_MISMATCH'


def test_final_comparison_requires_visible_partner_presentation():
    context = {'service': 'bus', 'state': {'source': 'partner-sandbox', 'partnerContext': {'view': 'clear'}}}
    assert partner_presentation_error('Chuyến nào rẻ nhất?', context)['view'] == 'price'
    context['state']['partnerContext']['view'] = 'price'
    assert partner_presentation_error('Chuyến nào rẻ nhất?', context) is None
    assert partner_presentation_error('Chọn chuyến thứ hai', context) is None


def test_bus_comparison_words_are_not_mistaken_for_a_city_name():
    from mimi.stt_context import entity_hints
    catalog = {'busCities': ['Nha Trang', 'Đà Lạt', 'TP. Hồ Chí Minh']}
    assert entity_hints('Chuyến nào rẻ nhất trong danh sách này? Chỉ so sánh, chưa chọn chuyến nhé.', catalog, 'bus') == []
    assert entity_hints('Tìm chuyến từ Sài Gòn đi Nha Trang', catalog, 'bus')
    assert entity_hints('Mình muốn đi Nha Tran', catalog, 'bus')[0]['requiresConfirmation']
