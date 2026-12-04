# ttyhawk website: design note

Art direction: a retro terminal. The site is a computer that boots, probes
its own screen and then hands you the keyboard. Dark mode is a CRT monitor
with phosphor glow, in amber or green. Light mode is the same session
printed by a teletype on continuous greenbar paper.

## Type
- Display: VT323, a bitmap terminal face, used big for headlines and the
  boot screen.
- Text: Martian Mono on the screen, Courier Prime on paper (light mode
  swaps the text face, like moving from a monitor to a printer).
- Japanese falls back to the system monospace faces.

## Palette
- Amber phosphor (dark default): #ffb52e on #0b0803, dim #c88f2c.
- Green phosphor (dark option): #4dff8a on #040a06, dim #39c46b.
- Greenbar paper (light): ink #1f2430 on #fbf9f1, bands #e4f0dc,
  red ribbon #b3261e for emphasis, sprocket holes along the margins.
- Everything is one color, as a real monochrome screen would be. Color
  only appears where the library is about color: the playground output and
  the color depth drawing.

## Grid
- 80 column feel: content sits in a centered column of about 80 characters,
  wider panes are text mode windows with double rule borders and a title
  cut into the top border.
- Sections are numbered 1 to 8, and those numbers are the hotkeys.

## Hero concept
A boot sequence. A short self test (size, dependencies), then ttyhawk probes
the terminal and prints each capability with an [ OK ], then the hawk is
drawn in characters and the menu appears. It types itself once per visit,
can be skipped with any key, and is static under reduced motion. Every line
is in the HTML from the start, so nothing shifts and search engines read it.

## Illustrations
- The hawk is one 24 by 26 pixel bitmap, drawn as ANSI style character art
  on the boot screen and as pixel SVG for the logo, social card, banners
  and the 404 page.
- Spot drawings are single stroke vector lines in currentColor, like a
  vector display, so they glow on the CRT and print in ink on paper.

## Motion
Scanline drift, a faint phosphor flicker, the blinking block cursor, the
typed boot sequence, benchmark bars that fill in character steps, sections
that power on (a short brightness sweep) as they scroll in. All of it stops
under prefers-reduced-motion.

## Signature interactions
1. Boot sequence hero with a skip key and a remembered "already booted".
2. Keyboard first: number hotkeys 1 to 8 jump to sections, / opens a
   command line (help, play, api, bench, theme, phosphor, lang), and the
   hotkeys can be turned off from the status line.
3. Phosphor switch: amber or green on the CRT, while the theme toggle turns
   the monitor into a paper printout.
4. A two pane feature browser in the style of a file manager: move through
   the list with the arrow keys and the right pane previews each feature.
