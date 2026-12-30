# Niyam: UI/UX Guide (Glassmorphism)

## Principles
1. One card, one idea, readable in 10 seconds.
2. Stage before story: users see "Proposed" or "In force" first.
3. There is always an end. No endless scroll.
4. Readability beats glass effect.

## Colors (Claude dark UI + Spectrum gradient)
The UI uses the **Claude** dark theme (21st.dev/@serafimcloud/themes/claude), blended with these glassmorphism rules, over the **Spectrum** app-background gradient `linear-gradient(to right, #f8f8ff, #ffa500, #8a2be2)` with `#8a2be2` fallback. Navy blue (`#0B1030`) is retired.

The gradient is always paired with a warm-charcoal veil (`rgba(27,27,25)` at 0.86 top → 0.78 at 42% → 0.86 bottom) so cream and soft text keep 4.5:1+ contrast over the bright `#f8f8ff` and `#ffa500` stops while the spectrum stays visible around cards.

| Token | Value | Use |
|---|---|---|
| bg | #262624 | Base page, no-blur fallback, veil base |
| app-gradient | linear-gradient(to right, #f8f8ff, #ffa500, #8a2be2); fallback #8a2be2 | `.app-bg` background under the veil |
| veil | rgba(27,27,25,0.86 → 0.78 → 0.86) | Readability layer over app-gradient |
| ink | #1B1B19 | Text/icons on coral and stage badges; deep overlay |
| surface | #30302E | Non-blurred rows, chips, inputs, dialogs |
| border | #3E3E38 | Hairlines and dividers |
| glass | rgba(27,27,25,0.62) | Card fill |
| glass-border | rgba(250,249,245,0.16) | Card edge |
| text | #FAF9F5 | Main text (Claude cream) |
| text-soft | #C3C0B6 | Secondary text (Claude foreground) |
| accent | #D97757 | Primary buttons, focus, active progress (Claude coral) |
| accent-soft | #F0A58C | Small highlight text/icons on dark |
| success | #9FCB9A | Confirmation, in-force |
| danger | #F2A28A | Errors, destructive fills |
| amber | #E7B36A | Warnings, streak flame |

### Interest gradients (warm, dark, behind the glass)
| Interest | From | To |
|---|---|---|
| Rules | #8A3B24 | #3B1E16 |
| Politics | #6B4A2E | #2E2620 |
| Sports | #4A5B38 | #1F2A1D |
| Tech | #5A3A5E | #2A1E2E |
| Entertainment | #8A3A52 | #3A1C28 |

### Stage badges (text #1B1B19, always with a word)
| Stage | Color |
|---|---|
| Reported | #C7C1B4 |
| Announced, Proposed, Passed | #E7B36A |
| Notified | #A9C7D9 |
| In force | #9FCB9A |
| Changed, Withdrawn | #F2A28A |

Note: primary buttons use dark ink (#1B1B19) on Claude coral (#D97757) so text contrast is 5.5:1; white on #D97757 is only 3.1:1.

## Glass style
```css
.glass {
  background: rgba(27, 27, 25, 0.62);
  border: 1px solid rgba(250, 249, 245, 0.16);
  border-radius: 24px;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: #262624; }
}
```
Use at most two blurred layers on screen.

## Components (21st.dev adaptations)
- `frontend/src/components/ui/LiquidGlass.jsx`: adapted from `@suraj-xd`'s Liquid Glass. Used on the Home recap hero, Story card, Detail header and End card (one backdrop-blurred layer each; never nested with `.glass`).
- `frontend/src/components/ui/ImageStreamHero.jsx`: adapted from `@ruixen.ui`'s Image Stream Hero. Used as the ambient backdrop of the Home recap hero with local `/stream/*.svg` tiles (Claude-toned, offline-cached, no remote stock photos). It is decorative (`aria-hidden`) and pauses under reduced motion.
- Both components are JSX + Tailwind (this repo is not TypeScript/shadcn), add no dependencies, and use `src/components/ui/` as the component path.

## Type
- Headlines: Anek Latin / Anek Kannada, 700
- Body: Noto Sans / Noto Sans Kannada, 400
- Sizes: 14, 16, 20, 28, 40 px
- Give Kannada text line-height 1.6 and let cards grow.

## Signature element: rule track
A thin line on each rule card showing **Reported > Announced > Proposed > Passed > Notified > In force**, with the current step lit in Claude coral. Changed or withdrawn rules show a badge instead.

## Screens
| Screen | Content |
|---|---|
| Onboarding | Language, interests (chips), profile, time; one step per screen |
| Home | "Play today's recap" button, past recaps |
| Story | Progress bars, stage badge, headline, "affects you" line, source |
| Detail | Summary, what to do, rule track, sources, report a mistake |
| End | "You're updated", streak, share |
| Settings | Time, interests, language, delete data |

## Story card layout
```
| ▬▬▬ ▬▬▬ ─── ─── ───        ✕ |
| [Proposed]                    |
| Licence penalty points        |
| proposed                      |
| Affects you: you ride a bike  |
| ──●──●──●──○──○──○            |
| [Read more]          [Share]  |
```

## Gestures and motion
- Tap right: next. Tap left: back. Hold: pause. Swipe down: close.
- No auto-advance by default.
- Transitions 200 to 300 ms. With "reduce motion", use a simple fade.
- Every gesture also has a visible button and keyboard key.

## States
| State | Message |
|---|---|
| Loading | Card outline placeholders |
| No news | "No new updates today." |
| Offline | "You're offline. Showing your last recap." |
| Error | "Couldn't load the recap. Try again." |
| Push blocked | "Turn on notifications in settings to get your recap." |

## Accessibility
- Text contrast 4.5:1 or better; check it on every gradient.
- Touch targets 44 px or more.
- Color never carries meaning alone.
- Screen reader labels in the selected language.
