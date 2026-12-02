import asyncio
import pytest
from mimi.benchmark_budget import BenchmarkBudget, BudgetedProvider
from mimi.config import Settings
from mimi.providers import Completion, ProviderUnavailable


def test_budget_reserves_before_network_and_persists_failures_across_restart(tmp_path):
    path = tmp_path / 'budget.json'
    budget = BenchmarkBudget(path, cap=0.01)
    with pytest.raises(ProviderUnavailable, match='BENCHMARK_BUDGET_LIMIT'):
        budget.reserve('deepseek-v4-pro', [], [], 'too-large-even-empty')
    budget = BenchmarkBudget(path, cap=0.90)
    row = budget.reserve('deepseek-flash', [], [], 'first')
    assert budget.spent > 0
    restarted = BenchmarkBudget(path)
    assert restarted.spent == budget.spent
    restarted.finish(restarted.rows[0], error='network-timeout')
    assert restarted.spent == row['reservedUsd']


def test_usage_refunds_only_a_proven_lower_bound_and_models_share_one_cap(tmp_path):
    budget = BenchmarkBudget(tmp_path / 'budget.json')
    row = budget.reserve('deepseek-flash', [], [], 'flash')
    budget.finish(row, Completion('ok', [], 'actual-version', {'prompt_tokens':100, 'completion_tokens':10}))
    assert budget.spent == pytest.approx(0.000042)
    pro = budget.reserve('deepseek-v4-pro', [], [], 'pro')
    assert budget.spent == pytest.approx(0.000042 + pro['reservedUsd'])
    budget.finish(pro, Completion('ok', [], 'actual-version', {}))
    assert pro['chargedUpperUsd'] == pro['reservedUsd']


def test_budget_denies_network_before_first_request_when_not_enough_credit(tmp_path):
    calls = []
    class Provider:
        def __init__(self, settings): pass
        async def complete(self, *args):
            calls.append(True)
    async def scenario():
        budget = BenchmarkBudget(tmp_path / 'budget.json', cap=0.001)
        provider = BudgetedProvider(Settings(), budget, Provider)
        provider.case = 'qa'
        with pytest.raises(ProviderUnavailable, match='BENCHMARK_BUDGET_LIMIT'):
            await provider.complete([], [], None)
    asyncio.run(scenario())
    assert calls == []
