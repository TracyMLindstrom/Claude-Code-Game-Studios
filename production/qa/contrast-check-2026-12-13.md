# Contrast check, 2026-12-13

Asked by Tracy ("check for accessibility contrast"). Standard: WCAG 2.2 AA text contrast (4.5:1 body, 3:1 large).

Method: axe-core 4 `color-contrast` rule, plus a script measuring every visible text element against its nearest solid background (catches text axe marks "needs review"). Screens: setup, board, Grease Bucket, Bank, University, Love.exe, Kwick-Buy, Thrifty Mart, Rent Office, Job Center (employers, roles), week summary, weekend card. Viewport 1536x730.

## Found and fixed
| Where | Was | Fix | Now |
|---|---|---|---|
| Price tags ($ cost) | #c76a4f on #e7e1f6, 2.94:1 | #872d4f | passes AA |
| Locked degrees | #9790a4 on #e7e1f6, 2.41:1 | #4e4859 | passes AA |
| Greyed-out actions | #9790a4 at 0.6 opacity, about 2:1 | full-opacity #4e4859 on a striped background | passes AA |
| Store banners | peach on light banners (Thrifty Mart 1.67:1, Kwick-Buy 2.39:1) | text color picked per banner (peach, light or ink) for 4.5:1 | passes AA |
| Building signs (canvas art) | some letters close to their sign color after the palette snap (Thrifty Mart) | letters switch to light or ink when under 3:1 | 3:1 or better |

## Result
0 text elements under AA on the screens above after the fixes. Not covered: color-only meaning (stats use words too), focus outlines, and screen-reader labels; those need their own pass.
