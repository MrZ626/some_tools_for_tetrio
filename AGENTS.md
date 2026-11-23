# Repository Guide

## Purpose and Files

This repository contains tools for fetching and comparing TETR.IO client scripts and extracting game resources. The main workflow is static analysis of version differences and verification of community rule documentation, not modifying or running the game client.

- `version_tracker.sh` fetches scripts, records hashes, and backs up versions. Do not run it merely to inspect code: it accesses the network and may update snapshots.
- Numerically named files are usually formatted raw snapshots; the corresponding `f<number>` files contain normalized short names. Files may be replaced or deleted. Check the directory contents and file sizes first; do not assume fixed filenames, version ordering, or line numbers.
- `anti-confusion.lua` normalizes short names to `z`/`zz` according to length while preserving line numbers. It is not a JS parser and also changes property names, strings, and keywords. Use it only to locate differences, then check semantics in the raw source. Identical normalized text does not guarantee identical behavior.
- See `readme.md` for resource tools and usage. Version backups are in `backup_versions/`.

## Reading and Comparison Workflow

- Client scripts are large. **Do not read or print entire files**, and do not dump a complete diff.
- [CLIENT_MAP.md](CLIENT_MAP.md) records functional sections, relative ordering, and search anchors without binding them to a particular snapshot or line number. Search for method names/configuration keys first, then read a few dozen surrounding lines. Truncate unusually long lines when displaying them.
- `client_slice.py` searches for anchors afresh and prints only a small excerpt. Missing or ambiguous anchors produce an explicit error; it does not guess line numbers. The index is in `client_sections.json` and can be updated as the code structure changes.
- Compare normalized files in sections to reduce noise, then consult the corresponding raw files. Put temporary results in `/tmp`; do not overwrite snapshots.
- Do not assume large obfuscated or heavily changed regions are irrelevant noise. Important gameplay logic, mode initialization, and visual effects may be adjacent.
- Distinguish option defaults, mode overrides, server-provided values, execution logic, and display-side prediction. UI code or historical reference snippets cannot establish current gameplay rules on their own.
- Do not execute the complete client. Arithmetic simulations can verify local reasoning, but identify them as simulations rather than live-game tests.

Common navigation commands (replace `FILE` with the target path):

```sh
python3 client_slice.py --list
python3 client_slice.py FILE --section zenith --after 40
python3 client_slice.py FILE --find 'GetSpeedModifier() {' --before 2 --after 18
rg -n 'AwardLines|GetSpeedModifier|zenithFatigue' FILE | cut -c1-500
```

If the locator's test suite is present, run `python3 -B -m unittest discover -s tests -v`. It uses small synthetic files and does not require client snapshots.
