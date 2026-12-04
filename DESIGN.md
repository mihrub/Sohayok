---
name: Shohayok
description: A verified, fairly paid home-care marketplace for Dhaka, set as a warm storybook spread in colour bands, Bangla first.
colors:
  teal: "#194c48"
  teal-deep: "#103b38"
  teal-raised: "#22605a"
  paper: "#f3dfb6"
  paper-light: "#fbf0d7"
  paper-white: "#fffaee"
  paper-deep: "#f3e4c2"
  rule: "#e0cb9f"
  peach: "#f4a776"
  peach-hover: "#ffc199"
  peach-edge: "#c9784a"
  lime: "#d2dc91"
  lime-deep: "#bfcb72"
  rust: "#a3482e"
  rust-deep: "#873b1f"
  mist: "#d5dfc3"
  ink: "#203d36"
  ink-muted: "#4a6458"
  green-700: "#285e57"
  sky: "#8cc0b3"
  sky-700: "#2f6a73"
  ok: "#2b7649"
  alert: "#c23b2b"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.9rem, 5.7vw, 5.75rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  display-bn:
    fontFamily: "Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 4.5vw, 4.4rem)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 4.35vw, 4.35rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  headline-small:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 2.8vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.375
  lede:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.33vw, 20px)"
    fontWeight: 400
    lineHeight: 1.53
  body:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  reading:
    fontFamily: "Alegreya Variable, Tiro Bangla, Georgia, serif"
    fontSize: "clamp(14px, 1.3vw, 19px)"
    fontWeight: 400
    lineHeight: 1.38
  note-title:
    fontFamily: "Alegreya Variable, Tiro Bangla, Georgia, serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.05
  label:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  source:
    fontFamily: "Bricolage Grotesque Variable, Anek Bangla Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.375
rounded:
  mark: "3px"
  photo: "6px"
  segment: "9px"
  field: "10px"
  control: "12px"
  card: "16px"
  panel: "22px"
  pill: "9999px"
spacing:
  gutter-sm: "20px"
  gutter-md: "32px"
  gutter-lg: "48px"
  container: "1440px"
  band-sm: "80px"
  band-md: "112px"
  band-lg: "128px"
  row: "20px"
  tap: "44px"
components:
  button-primary:
    backgroundColor: "{colors.peach}"
    textColor: "{colors.teal-deep}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "58px"
  button-primary-hover:
    backgroundColor: "{colors.peach-hover}"
    textColor: "{colors.teal-deep}"
  button-primary-small:
    backgroundColor: "{colors.peach}"
    textColor: "{colors.teal-deep}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  button-ink:
    backgroundColor: "{colors.teal-deep}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "58px"
  button-ink-hover:
    backgroundColor: "{colors.teal}"
  button-outline-on-teal:
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  button-outline-on-teal-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.teal}"
  button-secondary:
    backgroundColor: "{colors.green-700}"
    textColor: "{colors.paper-light}"
    rounded: "{rounded.pill}"
    padding: "8px 20px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.alert}"
    textColor: "{colors.paper-light}"
    rounded: "{rounded.pill}"
    padding: "8px 20px"
    height: "44px"
  input:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 14px"
    height: "44px"
  card:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  panel-teal:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.paper-light}"
    rounded: "{rounded.panel}"
    padding: "40px"
  sticky-note:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.teal-deep}"
    padding: "22px 24px 24px"
  language-toggle-active:
    backgroundColor: "{colors.peach}"
    textColor: "{colors.teal-deep}"
    rounded: "{rounded.pill}"
    height: "40px"
---

# Design System: Shohayok

## Overview

**Creative North Star: "The Storybook Spread"**

Shohayok reads like a grown-up picture book laid open on a table: deep teal pages, warm paper pages, one peach page that says the promise out loud, and a lime highlighter and sticky note that define the words a reader might not trust yet. The scroll is a stack of full-bleed colour bands, each owning its ground, its text colour, its accent and its hairline. Proof is the product itself: a tilted tablet showing a real match screen, sourced numbers set large, and the real app UI, never a stock photo of a smiling nurse on a white page.

The density is calm and editorial on the public site (large two-tone headlines, one paragraph, one pill, generous band padding) and practical in the app (16px body, 44px tap targets, cards on paper). Bangla is the first language, not a translation: every type role has a Bangla size and leading of its own, and Bangla display text gets open leading and no negative tracking.

This world replaced an earlier "rickshaw panel" look (painted double rules, licence-plate badges, script display faces, marigold and pink). That look is retired. Its token names (`green-*`, `marigold*`, `tin*`, `pink*`, `sky*`) survive in `src/app/globals.css` only as aliases repainted in this world, so older app screens inherit it. New code uses the world's own names.

**Key Characteristics:**
- Full-bleed colour bands (teal, deep teal, paper, paper-light, peach) carry the page; no white page, no boxed sections.
- Two-tone display headlines: the ground's text colour plus one accent run per headline.
- One button shape: the full pill, peach for the action, with a small arrow that steps on hover.
- Hairline rows with a line icon, a bold line and one sentence, instead of grids of bordered cards.
- Lime is the storybook's highlighter: underlined terms, sticky notes with paper tape, the trust note.
- The real product, tilted like it was set down on a table, is the hero image.

## Colors

A closed palette (Tailwind's default colours are cleared): deep teal grounds, warm paper grounds, one peach action colour, a lime highlighter and rust accent words, with teal-tinted ink instead of grey.

### Primary
- **Storybook Teal** (#194c48, `teal`): the page ground for the hero, nav and inner-page openings; also the browser theme colour. Text on it is paper, secondary text is mist, the focus ring turns peach.
- **Closing Teal** (#103b38, `teal-deep`): the final band and footer, the ink on peach and lime, and the dark pill. It is the tint every shadow is mixed from.
- **Raised Teal** (#22605a, `teal-raised`): what rises on teal: hover fills, toggles, the soft glow pooled behind the hero device.

### Secondary
- **Pill Peach** (#f4a776, `peach`): the action colour. Primary pills, the active language toggle, text selection, the full peach statement band, and the accent run of a headline on teal.
- **Peach Hover** (#ffc199, `peach-hover`) and **Peach Edge** (#c9784a, `peach-edge`): its hover state and its darker edge.

### Tertiary
- **Highlighter Lime** (#d2dc91, `lime`): sticky notes, the trust note, the highlighter stroke under a tappable word, line icons on teal, and the headline accent on deep teal. **Lime Deep** (#bfcb72, `lime-deep`) is its pressed shade.
- **Rust** (#a3482e, `rust`) and **Rust Deep** (#873b1f, `rust-deep`): accent words in headlines on paper grounds (rust on paper-light, rust-deep on paper and peach), and big sourced figures. Rust on peach is display-size only.

### Neutral
- **Paper** (#f3dfb6, `paper`): the warm band ground and the text colour on teal.
- **Paper Light** (#fbf0d7, `paper-light`): the reading surface and the app ground.
- **Paper White** (#fffaee, `paper-white`): what is raised on paper: cards, sheets, inputs, toasts.
- **Paper Deep** (#f3e4c2, `paper-deep`): subtle fills, slider tracks, disabled fields, photo placeholders.
- **Paper Rule** (#e0cb9f, `rule`): hairlines and input borders on paper.
- **Ink** (#203d36, `ink`): text on light grounds (10.4:1 on paper-light) and the default focus ring.
- **Ink Muted** (#4a6458, `ink-muted`): secondary text on paper (5.7:1).
- **Mist** (#d5dfc3, `mist`): secondary text on teal (7:1).

### Supporting (app and state)
- **Accent Teal Ink** (#285e57, `green-700`): a legacy name with its own value. Secondary buttons, line icons and accent text on paper (5.7:1), input focus border, form accent and caret colour.
- **Sea Glass** (#8cc0b3, `sky`) and **Info Teal** (#2f6a73, `sky-700`): informational fills and info text on paper (5.4:1).
- **Ok Green** (#2b7649, `ok`) and **Alert Red** (#c23b2b, `alert`): success and error states only, never decoration. Silver and bronze exist for skill-badge metal on app screens only.

### Legacy aliases
`green-900` → teal, `green-800` → teal-raised, `marigold` / `-600` / `-700` → peach / peach-hover / peach-edge, `pink` / `-700` → rust / rust-deep, `tin` / `-50` / `-200` / `-300` → paper-light / paper-white / paper-deep / rule. They exist so app, partner and admin screens inherit this world; they are not the system's vocabulary.

### Named Rules
**The Own-Ground Rule.** Every band names its tone, and the tone decides everything on it: text, muted text, accent, hairline. Teal takes paper, mist, peach accent and paper/25 hairlines; deep teal takes a lime accent; paper takes ink, ink-muted and rust-deep; paper-light takes rust; peach takes teal-deep and rust-deep. Never set a colour without asking which ground it sits on.

**The One Accent Rule.** A headline carries exactly one accent colour, chosen by its ground, applied to the marked run only. Peach is the action and the accent on teal; it is never a second accent on paper.

**The No Grey Rule.** Secondary text is tinted from its ground (mist on teal, ink-muted on paper, teal-deep at 85% on peach). There is no neutral grey in the palette.

## Typography

**Display Font:** Bricolage Grotesque Variable, optical-size axis loaded (with Anek Bangla Variable catching every Bangla glyph, then system sans)
**Body Font:** the same stack; one sans family carries display, UI and body
**Reading Font:** Alegreya Variable (with Tiro Bangla for Bangla, then Georgia)

**Character:** A friendly grotesque set tight like a picture-book title, paired with a warm book serif for anything that is read as content inside the product (a helper's name and profile, a sticky note's term). Bangla gets Anek Bangla for UI and display and Tiro Bangla for reading, each sized one step larger than Latin.

### Hierarchy
- **Display** (700, clamp(2.9rem, 5.7vw, 5.75rem) Latin / clamp(2.4rem, 4.5vw, 4.4rem) Bangla, line-height 1.02 / 1.22): the hero h1 and the closing line, two-tone, max 13-15ch. The peach statement band uses a step between display and headline.
- **Headline** (700, clamp(2.4rem, 4.35vw, 4.35rem) Latin / clamp(2rem, 3.5vw, 3.5rem) Bangla): section titles; a small step (clamp(1.9rem, 2.8vw, 2.75rem)) for sub-sections.
- **Title** (700, 17px Latin / 18px Bangla, snug): the bold line of a row, card titles.
- **Lede** (400, clamp(17px, 1.33vw, 20px), 1.53): the one paragraph under a display headline, max 30-34rem.
- **Body** (400, 16px, line-height 1.6): app and page copy; the base leading is open for Bangla matras and conjuncts. Row bodies are 15px / 16px Bangla at 1.5, max 60ch.
- **Reading** (Alegreya 400-700, clamp(14px, 1.3vw, 19px), 1.38): in-product reading text; the note title is Alegreya 700 at 28px, line-height 1.05.
- **Label** (600, 14px / 15px Bangla): nav links, field labels (15px), footer links.
- **Source** (600, 12.5px / 13.5px Bangla, ground-muted): the citation under a figure, never louder than the number.

### Named Rules
**The Tight Latin, Open Bangla Rule.** Latin display is tracked at -0.035em with leading 1.02; Bangla display is never tracked tighter than -0.005em and keeps leading of 1.22 or more. Every size in the system has an explicit Bangla value, usually one step up.

**The Two Faces Rule.** Bricolage speaks for the brand and the interface; Alegreya speaks for content a person reads inside the product. Do not set marketing headlines in the serif or product reading text in the grotesque.

**The Numbers Line Up Rule.** Every figure (wages, scores, hotline, counts) uses tabular lining numerals and renders in the current script's digits.

## Layout

The public site is one content column: max 1440px, side gutters 20px / 32px / 48px (sm / lg), and every band's edges line up with the nav. A page is a vertical stack of full-bleed bands, each padded 80px / 112px / 128px (base / md / lg). Openings split into a two-column grid from lg (copy left, the product or the page's one fact right, roughly 1.15fr / 0.85fr; the home hero flips to 0.82fr / 1.18fr so the tablet dominates). Content bands pair a headline and lede at left with a hairline list at right. Below lg everything stacks, the nav collapses to a full-width sheet, and the hero tablet sits under the copy.

Rows are a three-column grid (37px icon, flexible text, auto arrow) with 18px column gap and 20px vertical padding between hairlines. Every tappable target is at least 44px tall; pills are 58px at large size.

The app screens (`/app`, `/partner`, `/support`, `/login`) inherit tokens, type and buttons from this system, and their layout is responsive by structure (`src/components/shell/PhoneShell.tsx`, `.app-screen` in `globals.css`):

- **Under 1024px** the app is a phone app: a teal top bar, one column in reading order, and a tab bar at the bottom within thumb reach.
- **From 1024px** a teal side rail (`--app-rail`, 17rem) carries the logo, the same tabs as a vertical list, help and language. The screen gets a paper workspace up to 1180px wide, split into a wider main column and a side column (`Col` / `Col side`, optionally `sticky`). Headings and the action dock span both columns; the dock's buttons sit at the right at their natural width.
- **Wizards** (contract signing, worker verification) use `.app-single`: one centred column, 46rem wide.
- **Login** on desktop pairs the pitch and the four steps (on teal) with the form card.
- Sheets centre on the workspace through `--phone-offset` and `--phone-width`.

## Elevation & Depth

Depth is soft and warm: a small offset plus a larger blur, always tinted from teal-deep, never black. Most of the public site is flat colour; depth is reserved for things that are physically "on the table": the tilted device, the sticky notes, cards and sheets raised on paper. The sticky nav gains a shadow and drops its hairline only once the page scrolls.

### Shadow Vocabulary
- **Card** (`0 1px 2px rgb(16 59 56 / 0.06), 0 6px 16px -6px rgb(16 59 56 / 0.14)`): cards, panels and photos on paper.
- **Raised** (`0 2px 4px rgb(16 59 56 / 0.08), 0 14px 32px -10px rgb(16 59 56 / 0.3)`): toasts, the mobile menu sheet, popovers.
- **Plate** (`0 1px 1px rgb(16 59 56 / 0.12), 0 4px 10px -3px rgb(16 59 56 / 0.3)`): small raised badges and seals.
- **Device** (`19px 33px 55px rgb(5 28 27 / 0.35), 4px 9px 13px rgb(5 28 27 / 0.23)`): the tilted hero tablet only.
- **Note** (`9px 14px 22px rgb(5 28 27 / 0.23)`): sticky notes and the trust note.

### Named Rules
**The Set-Down Rule.** Only objects that are set down on the page cast a shadow (device, notes, cards). Bands, headlines, rows and pills on bands stay flat.

## Shapes

Soft-cornered objects on square-edged bands. Bands and rows have no corners at all; actions are full pills; cards and panels get generous radii; photos get a barely-there 6px corner; sticky notes are square paper with a strip of translucent paper tape (paper at 85%) and a hand-placed tilt between -3 and -9 degrees. The tablet tilts 2.5 degrees. Hairlines (1px, ground-tinted) are the only dividers; there are no card borders on the public site, no double rules and no decorative ornaments.

Radius scale: highlighter mark 3px, photo 6px, segmented control 9px, input 10px, control group 12px, card 16px, feature panel 22px, pill fully round.

## Components

### Buttons
Tactile and friendly: one pill shape that lifts on hover and presses down on tap.
- **Shape:** full pill (9999px).
- **Primary (Pill, peach):** peach ground, teal-deep text, extra-bold 16px (17px Bangla), 58px tall with 24px sides at large, 44px with 18px sides at medium, and a 17px arrow after the label.
- **Hover / Focus:** lifts 3px over 250ms (cubic-bezier(0.2, 0.8, 0.2, 1)), the ground shifts to peach-hover, the arrow steps 4px right (up-right arrows step diagonally for a jump to another part of the product). Every tappable element scales to 0.97 on press over 160ms. Focus is a 2px outline at 2px offset: ink on light grounds, peach on teal.
- **Outline:** a 1px border in the ground's text colour at 55%; on hover it fills with paper and takes teal text. It is the nav's "Get started" and the second door in the close.
- **Ink:** teal-deep ground with paper text, hovering to teal, for a pill on a light or peach ground.
- **App buttons:** the same pill in 44px / 56px sizes: primary peach, secondary accent-teal-ink with paper-light text, ghost (current colour at 8% on hover), danger alert-red. Disabled drops to 45% opacity.

### Text Link
The quiet second door beside a pill: bold 16px, an underline at 40% of the current colour that goes solid on hover, offset 0.3em, and an arrow that steps right.

### Rows
The list form of promises, services and principles: a 28px line icon (stroke 1.5; lime on teal, teal-deep on peach, accent-teal-ink on paper), a bold title, one muted sentence, and an arrow when the row links. Hairlines above and below each row in the ground's line colour; a linked row tints 4% of the current colour on hover.

### Sticky Note (signature)
A lime square with a strip of paper tape at the top, tilted by hand, carrying one term or one fact: an optional small label, an Alegreya 700 title at 28px and a 14px body, in teal-deep, with the note shadow. On the home hero, pressing a highlighted word in the tablet swaps the note's definition and nudges its tilt.

### Highlighter Word
A tappable term inside product text: a lime stroke under the lower third of the word that fills the word on press (lime from 22%) over 220ms, with a 2px teal focus ring.

### Trust Note
Trust shown as a lime note pinned to the page: the brand and district along the top, the plate ID large in Alegreya, the trust score large at the right behind a teal-deep hairline, tilted -2 degrees with paper tape.

### Seal
A small lime disc with a teal-deep hairline ring carrying the brand mark (a head held by two open arcs). It stamps a signed contract or a confirmed task in the app; it never decorates.

### Cards / Containers
- **Corner Style:** 16px for cards, 22px for the one feature panel per app screen.
- **Background:** paper-white on paper-light grounds; the feature panel is teal with a pool of raised teal behind its content.
- **Shadow Strategy:** the card shadow (see Elevation & Depth).
- **Border:** app cards carry a 1px paper-rule border; public-site content does not use bordered cards.
- **Internal Padding:** 16px for cards, 32px to 40px for the feature panel.

### Inputs / Fields
- **Style:** paper-white ground, 1px paper-rule border, 10px radius, 44px tall, 10px x 14px padding, a faint inset shadow (ink at 6%), 16px text. Label above in 15px semibold ink; hint below in 14px ink-muted.
- **Focus:** the border turns accent-teal-ink with a 2px outline of the same colour at 35%.
- **Error / Disabled:** alert border and an alert-700 message; disabled fills with paper-deep and mutes the text.

### Navigation
A sticky teal bar, 64px tall (91px from lg), sharing the content column. Logo at left (the mark in peach, সহায়ক bold and a lowercase shohayok extra-bold at -0.055em), five links at 14px semibold that turn peach with a 1px underline drawing in from the left (active links keep it), the demo hotline in lime from xl, the language toggle (a bordered pill pair, active side peach), and an outline "Get started" pill. A 1px paper/30 hairline sits under it at rest and gives way to a shadow on scroll. Below lg a round menu button opens a full-width teal sheet of 1.35rem bold links over a teal-deep scrim.

### Footer
Deep teal close: a display two-tone line with a lime accent and both doors (peach pill, outline pill), then a hairline, then the logo and tagline, a two-column site map in paper at 85% turning peach, and the hotline set large in peach, then a hairline and the fine print in mist.

## Do's and Don'ts

### Do:
- **Do** build pages as a stack of full-bleed bands, each with a named tone, and let the tone choose text, muted text, accent and hairline colours.
- **Do** give every headline exactly one accent run, coloured by its ground (peach on teal, lime on deep teal, rust-deep on paper and peach, rust on paper-light).
- **Do** use the full pill for every action, peach for the primary one, with an arrow that steps on hover.
- **Do** list promises, services and principles as hairline rows with a line icon, a bold line and one sentence.
- **Do** show proof with the real product UI and sourced public numbers, with the source line small and ground-tinted beneath the figure.
- **Do** set an explicit Bangla size and leading for every type role, one step larger than Latin, and keep Bangla display at leading 1.22 or more with near-zero tracking.
- **Do** tint every shadow from teal-deep and keep shadows to objects set down on the page.
- **Do** open each public page with one orchestrated entrance (copy rises 18px over 700ms, the device settles onto its tilt over 900ms, the note lands last over 640ms, all on cubic-bezier(0.16, 1, 0.3, 1)), and show everything at rest under reduced motion.

### Don't:
- **Don't** use a white page, a lone teal accent on white, or stock photography of a smiling nurse as the hero.
- **Don't** bring back the rickshaw-panel look: no painted double rules, licence-plate badges, script display faces, marigold-and-pink palette, or decorative ornaments. The one mark-bearing device is the small lime seal, used only where an app screen stamps something done or official.
- **Don't** put borders on cards on the public site or replace hairline rows with grids of bordered cards.
- **Don't** use the legacy alias names (`green-*`, `marigold*`, `tin*`, `pink*`) in new code; use the world's names.
- **Don't** introduce grey or any colour outside the closed palette; secondary text is tinted from its ground.
- **Don't** set rust text on peach below display size, or peach as an accent on paper.
- **Don't** track Bangla display text tight or set it at Latin leading.
