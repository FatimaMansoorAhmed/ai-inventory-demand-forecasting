
import pytest

from src.inventory import calculate_reorder_point


def test_calculate_reorder_point():
    result = calculate_reorder_point(
        daily_demand=[20, 22, 24, 26, 25, 23, 21],
        lead_time_days=7
    )

    assert result["average_daily_demand"] == 23.0
    assert result["demand_std"] == 2.16
    assert result["lead_time_days"] == 7
    assert result["safety_stock"] == 9
    assert result["reorder_point"] == 170


def test_reject_empty_demand():
    with pytest.raises(ValueError):
        calculate_reorder_point([], lead_time_days=7)


def test_reject_negative_lead_time():
    with pytest.raises(ValueError):
        calculate_reorder_point([20, 22, 24], lead_time_days=-2)


def test_reject_negative_demand():
    with pytest.raises(ValueError):
        calculate_reorder_point([20, -5, 24], lead_time_days=7)

def test_reject_non_finite_demand():
    with pytest.raises(ValueError):
        calculate_reorder_point([20, float("nan"), 24], 7)

    with pytest.raises(ValueError):
        calculate_reorder_point([20, float("inf"), 24], 7)


def test_reject_negative_service_level():
    with pytest.raises(ValueError):
        calculate_reorder_point([20, 22, 24], 7, service_level_z=-1)


def test_accept_zero_service_level():
    result = calculate_reorder_point(
        [20, 22, 24],
        7,
        service_level_z=0
    )

    assert result["safety_stock"] == 0
    assert result["reorder_point"] == 154

def test_accept_decimal_demand():
    result = calculate_reorder_point(
        daily_demand=[10.5, 12.5, 14.5, 16.5],
        lead_time_days=4
    )

    assert result["average_daily_demand"] == 13.5
    assert result["lead_time_days"] == 4
    assert isinstance(result["average_daily_demand"], float)
    assert isinstance(result["demand_std"], float)
