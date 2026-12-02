"""Isolated v4 uses the audited shared recorder; deterministic recovery setup only."""
import json
from .benchmark_v3 import EvaluationProvider as Recorder
from .providers import Completion


class EvaluationProvider(Recorder):
    preparing = False
    prepare_round = 0

    async def complete(self, messages, tools, emit):
        if self.preparing:
            self.prepare_round += 1
            if self.prepare_round == 1:
                return Completion('', [{'id':'fixed_prepare','type':'function','function':{
                    'name':'update_ui','arguments':json.dumps({'service':'cinema','contextView':'seats','partySize':2})}}],
                    'declared-deterministic-preparation', {})
            return Completion('Mình đã hiện ba phương án ghế liền nhau cho hai người.', [], 'declared-deterministic-preparation', {})
        injecting = self.inject is not None
        result = await super().complete(messages, tools, emit)
        if injecting:
            result.calls[0]['id'] = 'fixed_fault'
        return result
