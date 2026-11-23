#!/usr/bin/env python3
"""Read a bounded client excerpt by a freshly searched literal anchor (stdlib only)."""
import argparse
import json
import sys
from pathlib import Path

INDEX = Path(__file__).with_name('client_sections.json')


def find_hits(path, needle, limit=20):
    """Count matching lines, retaining only a bounded list of line numbers."""
    count, hits = 0, []
    with Path(path).open(encoding='utf-8') as source:
        for number, line in enumerate(source, 1):
            if needle in line:
                count += 1
                if len(hits) < limit:
                    hits.append(number)
    return count, hits


def find_occurrence(path, needle, occurrence):
    count = 0
    with Path(path).open(encoding='utf-8') as source:
        for number, line in enumerate(source, 1):
            if needle in line:
                count += 1
                if count == occurrence:
                    return number
    return None


def excerpt(path, start, end, width):
    with Path(path).open(encoding='utf-8') as source:
        for number, line in enumerate(source, 1):
            if number > end:
                break
            if number >= start:
                text = line.rstrip('\r\n')
                yield f'{number}: {text[:width]}' + (' … [truncated]' if len(text) > width else '')


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', nargs='?', help='path to the raw client snapshot')
    actions = parser.add_mutually_exclusive_group(required=True)
    actions.add_argument('--list', action='store_true', help='list section IDs and literal anchors')
    actions.add_argument('--section', help='section ID from --list; reads around its anchor, not entire section')
    actions.add_argument('--find', help='literal, case-sensitive, single-line anchor (not regex)')
    parser.add_argument('--occurrence', type=int, help='explicitly select a matching line if ambiguous (1-based)')
    parser.add_argument('--before', type=int, default=3)
    parser.add_argument('--after', type=int, default=20)
    parser.add_argument('--width', type=int, default=400, help='max source characters per displayed line')
    args = parser.parse_args(argv)
    if args.before < 0 or args.after < 0 or args.before + args.after > 199:
        parser.error('context must be nonnegative and total output must not exceed 200 source lines')
    if not 40 <= args.width <= 2000:
        parser.error('--width must be in 40..2000')
    if args.occurrence is not None and args.occurrence < 1:
        parser.error('--occurrence must be >= 1')
    sections = json.loads(INDEX.read_text(encoding='utf-8'))['sections']
    if args.list:
        for section in sections:
            print(f"{section['id']:18}  {section['anchor']}")
        return 0
    if not args.file:
        parser.error('a snapshot file is required')
    section = None
    if args.section:
        section = next((s for s in sections if s['id'] == args.section), None)
        if section is None:
            parser.error('unknown section; use --list')
        needle = section['anchor']
    else:
        needle = args.find
    if not needle or '\n' in needle or '\r' in needle:
        parser.error('anchor must be a nonempty single-line literal')
    count, hits = find_hits(args.file, needle)
    if count == 0:
        print('Anchor not found. No numeric-line fallback; search a new anchor/update the index.', file=sys.stderr)
        return 1
    if args.occurrence is None and count != 1:
        print(f'Ambiguous anchor: {count} matching lines; first {len(hits)}: {hits}. '
              'Use a more specific anchor or explicit --occurrence N.', file=sys.stderr)
        return 2
    if args.occurrence is not None:
        anchor_line = find_occurrence(args.file, needle, args.occurrence)
        if anchor_line is None:
            print(f'Only {count} matching lines; requested occurrence does not exist.', file=sys.stderr)
            return 2
    else:
        anchor_line = hits[0]
    print(f'# {args.file}:{anchor_line} — literal anchor: {needle}')
    if section:
        print(f"# section: {section['id']}; anchor context only, not inferred module boundaries")
        if section['note']:
            print(f"# {section['note']}")
    print('\n'.join(excerpt(args.file, max(1, anchor_line-args.before),
                            anchor_line+args.after, args.width)))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError) as error:
        print(f'Error: {error}', file=sys.stderr)
        sys.exit(1)
