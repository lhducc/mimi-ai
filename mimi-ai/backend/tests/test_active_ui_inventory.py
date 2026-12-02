import json
import pytest
from mimi.seat_suggestions import suggest_seats
from mimi.tools import execute_tool
from mimi.ui_actions import validate_action


def test_active_inventory_recommendation_avoids_occupied_and_couple_cells():
    inventory = {'rows': list('ABCDEF'), 'coupleRows': ['F'],
                 'available': ['C5', 'C6', 'D4', 'D5', 'D7', 'F3', 'F4']}
    seats = suggest_seats(inventory, 2)
    assert seats in (['C5', 'C6'], ['D4', 'D5'])
    assert suggest_seats(inventory, 4) == []
    context = {'service': 'cinema', 'state': {'movieId': 'inside-out',
               'theater': 'Cinestar Quốc Thanh', 'time': '20:30', 'seatInventory': inventory}}
    args = {'movieId': 'inside-out', 'theater': 'Cinestar Quốc Thanh', 'time': '20:30', 'count': 2}
    result, _ = execute_tool('cinema_adjacent_seats', json.dumps(args), context)
    assert result['seats'] == seats
    assert result['availabilityScope'] == 'current-ui-inventory'
    args['time'] = '19:15'
    with pytest.raises(ValueError, match='ACTIVE_SESSION_MISMATCH'):
        execute_tool('cinema_adjacent_seats', json.dumps(args), context)
    context['state']['seatInventory'] = None
    result, _ = execute_tool('cinema_adjacent_seats', json.dumps(args), context | {'state': context['state'] | {'branchId': 'cs-qt'}})
    assert result['error'] == 'SELECT_SHOWTIME_FIRST'


def test_bus_tools_and_validation_use_same_active_ui_trip_ids():
    context = {'service': 'bus', 'state': {'origin': 'TP. Hồ Chí Minh', 'destination': 'Đà Lạt',
        'date': '2026-12-03', 'availableTripIds': ['futa-2200'],
        'availableTrips': [{'id': 'futa-2200', 'time': '22:00', 'duration': 6}]}}
    result, _ = execute_tool('bus_search', json.dumps({'origin': 'TP. Hồ Chí Minh',
                         'destination': 'Đà Lạt', 'date': '2026-12-03'}), context)
    assert result['trips'] == context['state']['availableTrips']
    assert validate_action(json.dumps({'service': 'bus', 'tripId': 'futa-2200'}), context)[1]['tripId'] == 'futa-2200'
    with pytest.raises(ValueError, match='UNKNOWN_TRIP'):
        validate_action(json.dumps({'service': 'bus', 'tripId': 'invented'}), context)


def test_suggestion_requires_reason_and_store_must_exist_in_active_context():
    with pytest.raises(ValueError, match='SUGGESTION_REASON_REQUIRED'):
        validate_action(json.dumps({'service': 'cinema', 'suggestedSeats': ['D5', 'D6']}))
    context = {'service': 'highlands', 'state': {'availableStores': [{'id': 'nguyen-hue'}]}}
    assert validate_action(json.dumps({'service': 'highlands', 'storeId': 'nguyen-hue'}), context)[1]['storeId'] == 'nguyen-hue'
    with pytest.raises(ValueError, match='UNKNOWN_STORE'):
        validate_action(json.dumps({'service': 'highlands', 'storeId': 'made-up'}), context)


def test_relative_booking_date_guard_is_bounded():
    from mimi.request_policy import relative_booking_day
    assert relative_booking_day('Tối mai xem phim nhé') == 1
    assert relative_booking_day('Tối ngày kia đi Đà Lạt') == 2
    assert relative_booking_day('Tối nay đi nhé') == 0
    assert relative_booking_day('Không đi ngày mai') is None
    assert relative_booking_day('Ngày mai hoặc ngày kia') is None
    assert relative_booking_day('Lùi lại một hàng ghế') is None


def test_relative_guard_abstains_for_competing_calendar_dates():
    from mimi.request_policy import relative_booking_day
    for text in ['Hôm nay mình muốn đặt vé xem phim ngày 5/12',
                 'Tối mai tức ngày 5 tháng 12', 'Ngày mai thứ sáu',
                 'Tối nay đặt vé cho 2026-12-05']:
        assert relative_booking_day(text) is None
