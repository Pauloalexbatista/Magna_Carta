---
name: Magna Carta Atelier
colors:
  surface: '#131314'
  surface-dim: '#131314'
  surface-bright: '#39393a'
  surface-container-lowest: '#0e0e0f'
  surface-container-low: '#1c1b1c'
  surface-container: '#201f20'
  surface-container-high: '#2a2a2b'
  surface-container-highest: '#353436'
  on-surface: '#e5e2e3'
  on-surface-variant: '#cfc5bb'
  inverse-surface: '#e5e2e3'
  inverse-on-surface: '#313031'
  outline: '#988f87'
  outline-variant: '#4c463f'
  surface-tint: '#d2c4b7'
  primary: '#d2c4b7'
  on-primary: '#372f26'
  primary-container: '#9e9286'
  on-primary-container: '#332b22'
  inverse-primary: '#675d52'
  secondary: '#cdc5c1'
  on-secondary: '#34302d'
  secondary-container: '#4d4845'
  on-secondary-container: '#beb7b3'
  tertiary: '#ccc5bf'
  on-tertiary: '#34302c'
  tertiary-container: '#99938e'
  on-tertiary-container: '#302c28'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#efe0d2'
  primary-fixed-dim: '#d2c4b7'
  on-primary-fixed: '#211a12'
  on-primary-fixed-variant: '#4e453b'
  secondary-fixed: '#e9e1dc'
  secondary-fixed-dim: '#cdc5c1'
  on-secondary-fixed: '#1e1b18'
  on-secondary-fixed-variant: '#4a4643'
  tertiary-fixed: '#e9e1db'
  tertiary-fixed-dim: '#ccc5bf'
  on-tertiary-fixed: '#1e1b18'
  on-tertiary-fixed-variant: '#4a4642'
  background: '#131314'
  on-background: '#e5e2e3'
  surface-variant: '#353436'
typography:
  display-xl:
    fontFamily: Bodoni Moda
    fontSize: 4.5rem
    fontWeight: '400'
    lineHeight: '1.05'
    letterSpacing: -0.02em
  display-xl-mobile:
    fontFamily: Bodoni Moda
    fontSize: 2.75rem
    fontWeight: '400'
    lineHeight: '1.1'
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Bodoni Moda
    fontSize: 3rem
    fontWeight: '400'
    lineHeight: '1.15'
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Bodoni Moda
    fontSize: 2rem
    fontWeight: '400'
    lineHeight: '1.2'
    letterSpacing: 0em
  headline-md:
    fontFamily: Bodoni Moda
    fontSize: 2rem
    fontWeight: '500'
    lineHeight: '1.25'
    letterSpacing: 0.01em
  headline-sm:
    fontFamily: Bodoni Moda
    fontSize: 1.5rem
    fontWeight: '500'
    lineHeight: '1.3'
    letterSpacing: 0.02em
  title-editorial:
    fontFamily: Bodoni Moda
    fontSize: 1.125rem
    fontWeight: '400'
    lineHeight: '1.4'
    letterSpacing: 0.15em
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 1.125rem
    fontWeight: '300'
    lineHeight: '1.65'
    letterSpacing: 0.01em
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: 0.01em
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: '1.5'
    letterSpacing: 0.015em
  label-caps:
    fontFamily: Hanken Grotesk
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.2em
  label-data:
    fontFamily: Hanken Grotesk
    fontSize: 0.875rem
    fontWeight: '500'
    lineHeight: '1.2'
    letterSpacing: 0.04em
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.75rem
  space-xl: 3rem
---

## Brand & Style

This design system embodies the dark, moody gravitas of a high-end, fine-art tattoo atelier. Merging historical blackletter authority with modern editorial couture, it commands reverence, intimacy, and permanence. The aesthetic treats tattoo artistry not as casual body modification, but as commissioned museum-grade art.

The visual direction embraces an austere, architectural dark minimalism layered with warm mineral undertones. It replaces sterile digital tech interfaces with tactile parchment nuances, deep charcoal canvas depths, razor-sharp geometric framing, and high-fashion editorial tension. The target audience comprises discerning collectors, high-net-worth patrons, and tattoo connoisseurs who value master craftsmanship, strict privacy, and deliberate curation.

Key visual attributes:
- **Atmospheric Chiaroscuro:** Deep carbon foundations layered over rich mineral taupe to evoke subterranean studio salons and gallery spotlighting.
- **Editorial Sharpness:** Absolute corner severity (`roundedness: 0`), fine hairlines, and strict monumental spacing.
- **High-Contrast Typography:** High-contrast dramatic serif titles contrasted against quiet, disciplined sans-serif details.

## Colors

The palette is derived from aged manuscripts, slate pigment, and warm bronze metals, set against a backdrop of deep obsidian ink.

### Palette Architecture
- **Primary (`#9e9286` - Raw Bronze / Taupe Accent):** The core signature tone. Used for active key indicators, deliberate focal points, focal borders, and editorial accents.
- **Secondary (`#36322f` - Warm Mineral Basework):** Medium-dark mineral taupe used for surface structural containers, subtle dividers, active hover states, and card surfaces.
- **Tertiary (`#8e8883` - Muted Stone):** Midtone neutral for secondary labels, metadata, de-emphasized iconography, and unselected states.
- **Neutral Canvas (`#111112` - Deep Obsidian Charcoal):** The foundational viewport floor. It is deeply saturated and carbon-biased rather than pure digital black, creating an authentic physical atmosphere.

### Surface System
- `surface-canvas`: `#111112` — Base screen ground.
- `surface-elevated`: `#18181b` — Deep charcoal container tier for modular panels and structural sections.
- `surface-container`: `#252321` — Dark taupe mineral for nested cards, interactive lists, and modal drawers.
- `surface-highlight`: `#36322f` — Active tactile hover and focus surfaces.

### Text & Ink Gradients
- `text-primary`: `#f4f1ea` — Warm antique ivory parchment. Highest contrast for headlines, prices, and artist names.
- `text-secondary`: `#e2ded5` — Softened linen for body copy and editorial reading.
- `text-muted`: `#8e8883` — Weathered stone for micro-labels, disclaimers, and timestamps.
- `border-subtle`: `rgba(158, 146, 134, 0.18)` — Ghost bronze wireframe lines.
- `border-strong`: `rgba(158, 146, 134, 0.45)` — Active keylines and focal boundaries.

## Typography

The typographic tension relies on the interplay between the theatrical, high-fashion stroke contrast of Bodoni Moda and the modernist discipline of Hanken Grotesk.

### Typographic Hierarchy Rules
- **Editorial Serifs (`Bodoni Moda`):** Reserved strictly for display moments, major page titles, guest artist announcements, and quotes. Large serifs are letterspaced slightly tighter for an intimate editorial feel, while small serifs (`title-editorial`) use generous tracking to mimic gallery exhibition markers.
- **Utilitarian Modernism (`Hanken Grotesk`):** Delivers clean readability for critical interaction points, appointment schedules, booking instructions, and pricing tiers. Its geometric clarity balances the dramatic flourishes of the serif headers.
- **All-Caps Micro-Typography:** Sub-headers, status tags, form identifiers, and navigation links should use `label-caps` styled in uppercase with `0.2em` letter spacing to reinforce high-end horology and art catalog standards.

## Layout & Spacing

The layout is informed by architectural blueprints and Swiss art journals. It avoids cluttered cards, instead prioritizing generous breathing room, crisp perimeter margins, and structural lines.

### Grid & Structure
- **Desktop (1024px+):** 12-column grid anchored by a maximum content bounding box of `1440px`. Gutters measure `1.5rem`, with generous outer canvas margins of `3rem` to create an art gallery frame around all interactive items.
- **Tablet (768px - 1023px):** 8-column grid with `1.5rem` gutters and `2rem` outer margins.
- **Mobile (Below 768px):** 4-column fluid flow with `1rem` gutters and `1.25rem` outer canvas padding to preserve reading focus on high-detail tattoo imagery.

### Rhythmic Rules
- **Exhibition Flow:** Spacing scales dynamically. Pair close typographic groups (title + category) using `space-xs` and `space-sm`, while enforcing deliberate whitespace gaps between visual portfolio items using `space-xl` or larger.
- **Dividers as Structural Beams:** Content sections are separated by razor-thin `1px` lines rather than thick colored bands, preserving an open, museum-like cadence.

## Elevation & Depth

This design system deliberately rejects heavy, diffused digital drop shadows in favor of **Tonal Layers** and **Low-Contrast Hairlines**. Depth is physical and planar, like sheets of heavy fine-art cotton paper stacked upon a dark slate workbench.

### Elevation Tiers
1. **Floor (Level 0):** `surface-canvas` (`#111112`). Pure background ground. Flat, dark, absorbent.
2. **Plinth (Level 1):** `surface-elevated` (`#18181b`). Structural full-width sections, sticky navigation banners, and persistent toolbars. Separated from Level 0 solely by subtle hairline borders (`border-subtle`).
3. **Parchment Stack (Level 2):** `surface-container` (`#252321`). Interactive cards, artist portfolios, and booking slot panels. Outlined with `border-subtle`. On hover, the border transitions smoothly to `border-strong`.
4. **Modal Overlay (Level 3):** Deep semi-translucent charcoal veil (`#111112` at 92% opacity) paired with a sharp centered panel backed by `#18181b` and framed by a distinct bronze border (`#9e9286`). No blurred drop shadows; depth is declared through deliberate contrast and sharp boundaries.

## Shapes

The shape system strictly uses `roundedness: 0` throughout all UI elements. 

### Geometric Rationale
- **Zero Radius:** There are no rounded corners. Buttons, cards, modals, form inputs, tooltips, and badges terminate in exact 90-degree right angles.
- **Architectural Precision:** Sharp corners evoke fine picture frames, gallery vitrines, straight razor edges, and high-fashion editorial grid blocks.
- **Aspect Ratios:** Visual elements such as portfolio imagery and artist flash art sheets favor strict classical proportions: 1:1 square tiles, 4:5 vertical portraits, or 16:9 cinematic crops.

## Components

### Buttons
- **Primary CTA:** Solid warm ivory parchment (`#f4f1ea`) background with deep obsidian charcoal text (`#111112`). Fully sharp corners (`0px`). Strict padding of `0.875rem 2rem`. Text set in `label-caps` with bold uppercase tracking. On hover: shifts background to primary bronze accent (`#9e9286`) with smooth color transition.
- **Secondary / Outline:** Transparent fill framed by a crisp `1px` border in `#9e9286`. Text in `#f4f1ea`. On hover: surface fills with `#252321` and border tightens to high-contrast white-bronze.
- **Text Action:** Unbordered link in `#9e9286` with an animated `1px` underline pinned directly below the baseline, extending on hover.

### Inputs & Form Fields
- **Text Inputs:** Structural underline style or dark-tinted fill (`#18181b`) with a `1px` solid border (`#36322f`). Text in `#f4f1ea`. Focus states elevate the border to `#9e9286` with absolute zero halo glow or ambient blur.
- **Labels:** Positioned strictly above fields in `label-caps`, using `#8e8883`. Error states trigger a stark crimson hairline border (`#8a2e2b`) and small mono-spaced error feedback.

### Cards & Gallery Frames
- **Artist & Booking Cards:** Rendered on `#18181b` with a sharp `1px` perimeter border in `rgba(158, 146, 134, 0.18)`. Imagery fills flush to top and horizontal edges with no internal inset radius. 
- **Card Content Pad:** Text and metadata reside in a dedicated bottom panel padded by `space-lg`, utilizing Bodoni Moda for headlines and Hanken Grotesk for session pricing and date ranges.

### Chips & Filter Tags
- **Selection Chips:** Sharp rectangular boxes. Default state features a `#18181b` fill with a `#36322f` outline and `#8e8883` text. Active/selected state switches fill to `#252321`, text to `#f4f1ea`, and border to `#9e9286`.

### Lists & Consultations Rows
- **List Dividers:** Hairline borders (`1px solid rgba(158, 146, 134, 0.15)`) dividing each artist slot, terms section, or pricing tier.
- **Row Hover:** Smooth transition from `#111112` to subtle background `#18181b`, with interactive disclosure icons shifting horizontally by `4px` to signal selection.

### Checkboxes & Radios
- **Checkboxes:** Sharp `16px x 16px` squares with a `1px` border (`#8e8883`). Checked state displays a solid `#9e9286` fill with an ivory cross or checkmark.
- **Radio Buttons:** Sharp diamond or inner-square indicator (avoiding round circles to preserve the strict angular identity), filling on selection.

### Bespoke Domain Components
- **Artist Guest Spot Banner:** Editorial split-screen component showcasing monochromatic high-contrast photography alongside a dramatic Bodoni Moda header flanked by fine horizontal rule accents and dot dividers (referencing atelier catalog notation: `• TITLE •`).
- **Consent & Consultation Gate:** High-formality legal signature panel with muted dark taupe backing, parchment-toned typography, and sharp action buttons honoring the historical gravity of the Magna Carta seal.