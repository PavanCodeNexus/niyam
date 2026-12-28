# Niyam: UI/UX Guide (Glassmorphism)

## Principles
1. One card, one idea, readable in 10 seconds.
2. Stage before story: users see "Proposed" or "In force" first.
3. There is always an end. No endless scroll.
4. Readability beats glass effect.

## Colors
| Token | Value | Use |
|---|---|---|
| bg | #0B1030 | App background |
| glass | rgba(20,26,60,0.62) | Card fill |
| glass-border | rgba(255,255,255,0.18) | Card edge |
| text | #FFFFFF | Main text |
| text-soft | #C9CEF0 | Secondary text |
| accent | #FFC857 | Buttons, focus ring |

### Interest gradients (dark, behind the glass)
| Interest | From | To |
|---|---|---|
| Rules | #2B1E7A | #0E5E6F |
| Politics | #3B2259 | #1C2F63 |
| Sports | #0F5C3A | #0B3050 |
| Tech | #123A8C | #3A1670 |
| Entertainment | #7A1E5C | #2C1558 |

### Stage badges (text #0B1030, always with a word)
| Stage | Color |
|---|---|
| Reported | #D5D8E8 |
| Announced, Proposed, Passed | #FFC857 |
| Notified | #8FD3FF |
| In force | #7EE2A8 |
| Changed, Withdrawn | #FFA3A3 |

## Glass style
```css
.glass {
  background: rgba(20, 26, 60, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 24px;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: #171D44; }
}
```
Use at most two blurred layers on screen.

## Type
- Headlines: Anek Latin / Anek Kannada, 700
- Body: Noto Sans / Noto Sans Kannada, 400
- Sizes: 14, 16, 20, 28, 40 px
- Give Kannada text line-height 1.6 and let cards grow.

## Signature element: rule track
A thin line on each rule card showing **Reported > Announced > Proposed > Passed > Notified > In force**, with the current step lit. Changed or withdrawn rules show a badge instead.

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
