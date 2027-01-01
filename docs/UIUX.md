# Niyam: UI/UX Guide (Wrapped + Glassmorphism)

## Principles
1. One card, one idea, readable in 10 seconds.
2. Stage before story for rule cards: users see "Proposed" or "In force" first.
   Non-rule cards (including student alerts) show their interest label instead,
   with no stage badge.
3. There is always an end. No endless scroll.
4. Readability beats glass effect.

## Visual direction
Bold **Wrapped** recap look with glassmorphism, mobile first.
Every screen — Onboarding, Home, Story, Detail, End and Settings — uses the
wrapped electric-blue theme below. Home keeps its scoped `.wrapped-home` rules;
the other screens use the same palette through the shared tokens and primitives.

## Wrapped colours (all screens)
| Token | Value | Use |
|---|---|---|
| bg | #2B3BFF | Page background (electric blue) |
| lime | #E6FF55 | Primary pill buttons and highlighted headline word (text always #121214) |
| ink | #121214 | Floating pill navbar, info boxes, solid fallback surfaces |
| glass | rgba(18,23,43,0.65) | Glass cards (past recaps; Home front deck card is opaque, see below) |
| glass-border | rgba(255,255,255,0.18) | Glass card edge |
| mint | #5EF2C8 | Accent (completed, reading-time icon) |
| amber | #FFC857 | Accent (notifications hint, warnings) |
| text | #FFFFFF | Main text; also small text placed directly on #2B3BFF |
| text-soft | #C9CEF0 | Secondary text on dark surfaces only (ink, glass, #121214) |

### Contrast rules
- Do **not** use `#C9CEF0` for small text directly on `#2B3BFF`; use `#FFFFFF`
  (6.6:1). `#C9CEF0` stays on dark surfaces (ink, glass).
- Primary lime buttons: `#121214` on `#E6FF55`.
- Glass and ink cards: `#FFFFFF` main text, `#C9CEF0` secondary text.
- Status badges always show a text word as well as colour; badge text is
  `#121214` on a light badge fill.
- Stage badges are only for rule cards (`interest = rules`). Non-rule cards
  (reports, achievements, sales figures, event coverage and other news) show
  only their interest label and never get a lifecycle stage badge or rule track.
  Student alerts (`interest = alerts`) use the highlighted "Alerts" label badge
  (`#FFC857` text/border on dark) with no stage badge, and are auto-shown only
  to users with `profile = student`.

### Stage badges (text #121214, always with a word)
| Stage | Fill |
|---|---|
| Reported | #C9CEF0 |
| Announced | #FFC857 |
| Proposed | #5EF2C8 |
| Passed | #E6FF55 |
| Notified | #C9CEF0 |
| In force | #E6FF55 |
| Changed | #FFC857 |
| Withdrawn | #FFFFFF |

## Glass style
```css
.wrapped-glass {
  background: rgba(18, 23, 43, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 24px;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .wrapped-glass { background: #121214; }
}
```
Keep at most two blurred layers on screen. On Home only the past-recaps list
uses blur; the front deck card is an opaque glass-look gradient
(`linear-gradient(155deg, #27346f, #1a2244, #121214)`) so the fanned back cards
cannot show through, and must not use `backdrop-filter`. Back fan cards,
navbar, info boxes and buttons are solid (no blur).

## Home (Wrapped) components
- **Persistent liquid-glass pill navbar**: brand pill (lime mark + Niyam
  wordmark) beside the Nimbus Liquid Navbar
  (`components/ui/liquid-glass-navbar.tsx`) with Home, Recap and Settings,
  mounted once in `AppNavbar` so it stays fixed across Home, Story/Recap, End
  and Settings and the liquid active drop animates between tabs instead of
  remounting. The active drop is drawn with a small WebGL water shader and
  falls back to a CSS drop; it pauses off-screen and respects reduced motion.
  The pill stays solid ink `#121214` with no `backdrop-filter` on every screen
  so only past recaps uses blur on Home. Items are links with 44px+ targets,
  white focus rings and `aria-current`; labels collapse to icon-only with
  `aria-label` under 520px, and Left/Right arrow keys move between tabs.
  The current recap stays available all day until a new recap is generated:
  when today's recap is ready it is used, otherwise the latest saved recap
  (newest date with published cards) is shown on Home and in Recap. Finishing
  it does not remove access, and tapping Recap while already in the recap flow
  (Story, a later card, or End) restarts the current recap from the first card.
- **Huge bold headline**: one word in lime.
  - EN: "Your day, **wrapped.**"
  - KN: "ನಿಮ್ಮ ದಿನ, **ಸಂಕ್ಷಿಪ್ತವಾಗಿ.**"
- **Fanned stack of 3 story cards**: built from the first 3 cards in the
  current recap (today's, or the latest saved recap until a new one is
  generated). Front card uses the opaque glass-look gradient; two solid tinted
  cards fan out behind, and nothing from the back cards shows through the
  front. Handles 1 or 2 cards without fake cards. The whole stack is a link
  (keyboard accessible) that opens the current recap, same as the main button.
  Each card shows
  an interest label; only rule cards also show a stage badge with text. The
  front card shows the publication name (`sources[].name`, not the article
  headline / item title) from the API, and shows "Affects you" only when the API
  returns `affects_you = "yes"` with a non-empty reason.
- **Large lime pill CTA** with a soft bottom shadow, min-height 56px. The label
  is "Play today's recap" for today's recap, "Play latest recap" when showing
  an earlier saved recap, and "Play again" after completion.
- **Ink info box** `#121214`: reading time + Change pill; amber notification
  hint with a settings link when push is off.
- **Important news**: solid ink list (no blur) directly below the recap CTA and
  above reading time, with a horizontal category tab bar under the heading
  (default tab "All"). The All tab shows up to 5 extra published cards not in
  today's recap, newest first, personalised to saved interests; Home also hides
  any card already in a displayed earlier recap. Each category tab
  (Politics, Entertainment, Sports, Tech, World, Karnataka, Bengaluru, AI)
  shows up to 5 newest published cards in that category regardless of saved
  interests, excluding today's recap; alerts are excluded from category tabs.
  Rule rows show the stage badge; every row shows its interest
  label (alerts use the amber label), headline and source name; each row is a
  44px+ link to the Detail screen. Tabs use `role="tab"`/`aria-selected` with
  arrow-key navigation and per-tab empty states. Tabs sit on the ink surface,
  keeping Home within the blur budget.
- **Past recaps**: glass list, 64px rows, mint check for completed recaps.
- **States**: loading skeleton, no-news, error + lime retry, completed chip and
  offline banner all use the wrapped theme.

## Other screens (wrapped rollout)
Onboarding, Story, Detail, End and Settings now use the same wrapped palette:

- **Page background**: `.app-bg` is solid electric blue `#2B3BFF` with white
  headings and white small text placed directly on the blue.
- **Cards and surfaces**: `.glass` shares the wrapped glass fill/border;
  `.surface` is ink `#121214`; `.surface-soft` is dark ink glass. Secondary text
  inside these dark surfaces uses `#C9CEF0`.
- **Controls**: `.btn-primary` is a lime `#E6FF55` pill with ink `#121214` text
  and the Home-style bottom shadow; `.btn-secondary` is a white-translucent pill
  with lime text; `.btn-danger` is `#FFB4A8` with ink text; `.field` is ink with
  a lime focus ring; selected chips use a lime border/tint. All touch targets
  stay at least 44px, and 44px/48px minimums are unchanged.
- **Brand mark**: lime circle with an ink `N`, matching the Home navbar mark.
- **Interest gradients**: rules `#2B3BFF→#121214`, general `#2A3AD0→#121214`,
  politics `#3B2FC4→#121214`, sports `#0F7A63→#121214`, tech
  `#1E44E6→#121214`, entertainment `#6A2FC4→#121214`, alerts
  `#A86A0A→#121214`. Only `rules`, `general`, `politics`, `sports`, `tech` and
  `entertainment` are selectable user interests; `alerts` is server-assigned.
- **Stage badges**: shared `StageBadge` and `WrappedStageBadge` use the stage
  fills in the table above with ink `#121214` text.
- **Liquid Glass**: Story, Detail and End use `LiquidGlass.jsx` with the wrapped
  ink/navy tint, white edge and lime/mint specular highlight. It still keeps a
  single backdrop-blurred layer and a solid `#121214` no-blur fallback.
- **Offline/theme metadata**: `manifest.json`, `index.html` theme-color, the
  service worker offline page and loading wrappers all use `#2B3BFF`/white.
- **Unused corridor component**: `ImageStreamHero.jsx` is not mounted on any
  screen; its local `/stream/*.svg` tiles use the wrapped palette if reused.

## Type
- Headlines: Anek Latin / Anek Kannada, 700
- Body: Noto Sans / Noto Sans Kannada, 400
- Sizes: 14, 16, 20, 28, 40 px (wrapped home headline is fluid)
- Give Kannada text line-height 1.6 and let cards grow.

## Signature element: rule track
A thin line on each rule card showing **Reported > Announced > Proposed > Passed > Notified > In force**, with the current step lit. Changed or withdrawn rules show a badge instead.

## Screens
| Screen | Content |
|---|---|
| Onboarding | Language, interests (chips), profile, time; one step per screen |
| Home | Wrapped headline, fanned 3-card deck (tappable, source name and conditional "Affects you" on front), recap pill, important news list, reading time, past recaps |
| Story | Progress bars, stage badge (rule cards only), headline, "affects you" line, source |
| Detail | Summary, what to do, rule track (rule cards only), sources, report a mistake |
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
- Home fan rotation/lift and button press transforms are removed under
  "reduce motion"; only the front card shows flat.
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
- Text contrast 4.5:1 or better; check it on every gradient and blue surface.
- Touch targets 44 px or more.
- Color never carries meaning alone.
- Screen reader labels in the selected language.
- The fanned deck is a single focusable link with a descriptive label; the
  decorative back cards are `aria-hidden`.
