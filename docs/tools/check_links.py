"""Check local Markdown links/anchors in the new documentation layer; no network."""
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
FENCE = re.compile(r'^\s*(`{3,}|~{3,}).*?^\s*\1\s*$', re.M | re.S)
LINK = re.compile(r'!?\[[^\]\n]*\]\(([^)\n]+)\)')
HTML_LINK = re.compile(r'\b(?:href|src)\s*=\s*[\"\']([^\"\']+)[\"\']', re.I)

def headings(path):
    text = FENCE.sub('', path.read_text(encoding='utf-8-sig'))
    counts, anchors = {}, set()
    for raw in re.findall(r'^#{1,6}\s+(.+?)\s*#*$', text, re.M):
        raw = re.sub(r'\[([^]]+)\]\([^)]+\)', r'\1', raw)
        raw = re.sub(r'<[^>]*>', '', raw).lower()
        raw = re.sub(r'[^\w\-\s]', '', raw)
        slug = re.sub(r'\s', '-', raw)
        count = counts.get(slug, 0)
        counts[slug] = count+1
        anchors.add(slug+(f'-{count}' if count else ''))
    return anchors

def exact_case(path):
    rel = path.relative_to(ROOT)
    current = ROOT
    for part in rel.parts:
        if part not in {entry.name for entry in current.iterdir()}:
            return False
        current = current/part
    return True

def main():
    files = [ROOT/'README.md', ROOT/'THIRD_PARTY_NOTICES.md', *sorted((ROOT/'docs').rglob('*.md'))]
    errors, checked = [], 0
    cache = {}
    for file in files:
        text = FENCE.sub('', file.read_text(encoding='utf-8-sig'))
        for match in [*LINK.finditer(text), *HTML_LINK.finditer(text)]:
            href = match.group(1).strip()
            if href.startswith('<') and href.endswith('>'):
                href = href[1:-1]
            url = urlsplit(href)
            if url.scheme or url.netloc:
                continue
            checked += 1
            target = (file.parent/unquote(url.path)).resolve() if url.path else file
            try:
                target.relative_to(ROOT)
            except ValueError:
                errors.append((file, href, 'outside repository'))
                continue
            if not target.exists():
                errors.append((file, href, 'missing target'))
            elif not exact_case(target):
                errors.append((file, href, 'incorrect path case'))
            elif url.fragment and target.is_file() and target.suffix == '.md':
                if target not in cache:
                    cache[target] = headings(target)
                if unquote(url.fragment) not in cache[target]:
                    errors.append((file, href, 'missing anchor'))
    for file, href, reason in errors:
        print(f'{file.relative_to(ROOT)}: {href}: {reason}')
    print(f'{len(files)} Markdown files; {checked} local links; {len(errors)} errors. No network calls.')
    return 1 if errors else 0

if __name__ == '__main__':
    sys.exit(main())
