# Some Tools for TETR.IO

## Rank Studio & Toy Studio

Download either HTML file and open it in a browser. Both tools work offline without installation.

- [Rank Studio](./Rank-Studio.html) — Create rank icons from presets or custom text. Adjust the font, layout, colors, and effects.
- [Toy Studio](./Toy-Studio.html) — Choose a toy preset or draw your own. Press `1`–`9` to select a tool and right-drag to erase. Uncheck **Card** to export just the toy.

Choose a size (64–2048 px), then click **Copy** or **Export** for a transparent PNG.

## Game Resources

Game itself loads resources from these links:

```shell
# js file
curl -o tetrio.js https://tetr.io/js/tetrio.js

# css file
curl -o tetrio.css https://tetr.io/css/tetrio.css

# sfx pack
curl -o tetrio.opus.rsd https://tetr.io/sfx/tetrio.opus.rsd

# image(s)
curl -o ???.png https://tetr.io/res/FIND/PATHS/YOURSELF
```

## RSD Extractor

[Official Documentation](https://github.com/tetrio/tetrio-format-specs/blob/master/RSD.md)

> .lua script, need Lua to run  
> ffmpeg is optional, needed to extract audio files

1. Download `tetrio.opus.rsd` file from the links above and put it aside the `rsd_extractor.lua`
2. run `lua rsd_extractor.lua` to parse & extract the RSD file

## Resource Fetcher

> .lua script, need Lua to run
> curl is needed to download resources

1. Find resource paths yourself and paste them into the `list` variable at beginning
2. Run `lua fetch_res.lua` to fetch resources

## Version Tracker

> .sh script, need Bash to run

This script will track the version of `tetrio.js` file and create backup for each version.

**Manual Mode** - Just run it from time to time and see the output (files)

**Server Mode** - Run `version_tracker.sh --server` in the background

## Diff with line length

> .lua script, need Lua to run

1. Get 2 versions of **formatted** `tetrio.js` files and put them aside the `diff_line_length.lua`
2. run `lua diff_line_length.lua file1 file2` to get approximate result (stop automatically with stop sequence `.init(),`)
3. run `lua diff_line_length.lua file1 file2 start_offset1(0) start_offset2(0) line_count(inf)` to parse any area you want

## Anti-variable-name-confusion

> .lua script, need Lua to run

1. Get 2 versions of **formatted** `tetrio.js` files and put them aside the `anti_variable_name_confusion.lua`
2. Run `lua anti-confusion.lua in1 [out1]`, `out1` default to `fin1` (`f`+`in1`)
3. Run `lua anti-confusion.lua in2 [out2]`, `out2` default to `fin2` (`f`+`in2`)
4. Compare the `out1` and `out2` with tools like `diff` (it should be also faster than before due to less differences). If anti-confusion mixed some variables, just read the input file at same line number.
