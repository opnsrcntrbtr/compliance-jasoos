# UI loop log

## Phase 0 (30 Nov 2026), before pass 1
- Branch `feat/ui-polish` from `main` at 5312beb. Tests 190/190, build passes.
- Lighthouse 12, home page, local build, production API blocked, median of 3:
  mobile performance 96, accessibility 100, best practices 100, SEO 100, LCP 2.73 s, CLS 0.000;
  desktop 100 / 100 / 100 / 100, LCP 0.63 s, CLS 0.000. One saved run confirmed the real home screen rendered (280 elements, city map).
- Screenshots: `baseline/` (not committed). Taken with reduced motion and no on-device AI. The share slides in baseline `debrief-full` shots are blank only because they load lazily.
- Added dev dependency `playwright-core` 1.56.1 (drives the installed Chrome).
- Not checked: screen reader, real phone, live on-device AI.

## Pass 1: tokens
- Added DESIGN.md tokens to `:root`. Nine control rules (ghost button, witness tabs, chips, inputs, selects, share text, choice cards) now use `--line-strong` (3.38:1 on raised, calculated). Decorative dividers unchanged. Other new tokens are defined for later passes; existing rules not yet moved onto them.
- Tests 190/190, build passes. Lighthouse unchanged: mobile 96 / a11y 100 / LCP 2.73 s; desktop 100 / 100.
- Screenshots: `shots/pass-01/` (case-chat 1280 reviewed). Overflow/page-error check: only the known league heading issue (item 19).
