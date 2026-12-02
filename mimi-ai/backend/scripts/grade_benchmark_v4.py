"""Grade new v4 evidence offline; refuse to overwrite any existing output."""
import argparse
import json
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.benchmark_v4 import grade_turn

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('input', type=Path, help='JSON with rows, frozen oracles, optional reviews by case ID')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding='utf-8'))
    result = [{'id': row['id'], 'grade': grade_turn(row, data['oracles'][row['id']],
               data.get('reviews', {}).get(row['id']))} for row in data['rows']]
    with args.output.open('x', encoding='utf-8') as file:
        json.dump({'version': 4, 'results': result}, file, ensure_ascii=False, indent=2)
