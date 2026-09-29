---
name: Magna Carta Atelier
colors:
  surface: '#fcf9f3'
  surface-dim: '#dcdad4'
  surface-bright: '#fcf9f3'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3ed'
  surface-container: '#f0eee8'
  surface-container-high: '#ebe8e2'
  surface-container-highest: '#e5e2dc'
  on-surface: '#1c1c18'
  on-surface-variant: '#4c463f'
  inverse-surface: '#31312d'
  inverse-on-surface: '#f3f0ea'
  outline: '#7e766e'
  outline-variant: '#cfc5bb'
  surface-tint: '#675d52'
  primary: '#675d52'
  on-primary: '#ffffff'
  primary-container: '#9e9286'
  on-primary-container: '#332b22'
  inverse-primary: '#d2c4b7'
  secondary: '#5f5e60'
  on-secondary: '#ffffff'
  secondary-container: '#e5e1e4'
  on-secondary-container: '#656466'
  tertiary: '#5b5f64'
  on-tertiary: '#ffffff'
  tertiary-container: '#91949a'
  on-tertiary-container: '#292d32'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#efe0d2'
  primary-fixed-dim: '#d2c4b7'
  on-primary-fixed: '#211a12'
  on-primary-fixed-variant: '#4e453b'
  secondary-fixed: '#e5e1e4'
  secondary-fixed-dim: '#c8c6c8'
  on-secondary-fixed: '#1b1b1d'
  on-secondary-fixed-variant: '#474649'
  tertiary-fixed: '#e0e2e9'
  tertiary-fixed-dim: '#c4c6cd'
  on-tertiary-fixed: '#181c20'
  on-tertiary-fixed-variant: '#43474c'
  background: '#fcf9f3'
  on-background: '#1c1c18'
  surface-variant: '#e5e2dc'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 56px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 38px
    fontWeight: '400'
    lineHeight: 46px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 34px
  headline-md:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: '500'
    lineHeight: 34px
  headline-sm:
    fontFamily: Playfair Display
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.12em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.08em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-desktop: 2.5rem
  margin: 1.25rem
  margin-desktop: 4rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
  space-2xl: 4rem
---

## Brand & Style

This design system embodies a luxury gothic editorial aesthetic tailored for an artisanal tattoo atelier. It departs from modern tattoo clichés by referencing classical manuscripts, high fashion monographs, and archival paper ephemera. The interface prioritizes calm authority, reverence for craft, and physical tactile permanence.

The visual style is characterized by:
- **Classical Editorial Composition:** Asymmetrical column structures, generous margin frames, and fine architectural lines inspired by antique parchment book arts.
- **Understated Gothic Refinement:** Restraint over ornamentation. High-contrast typography paired with hushed stone neutrals creates gravitas without gothic kitsch.
- **Materiality & Patina:** Surface relationships rely on tonal variations of limestone, unbleached linen, and raw iron ink rather than bright synthetic highlights.

## Colors

The color palette translates traditional atelier mediums—aged vellum, mineral slate, taupe gilding, and carbon ink—into a calibrated light mode palette.

- **Primary (`#9E9286`):** Muted stone taupe. Used for refined accents, active hairline borders, subtle hover highlights, and secondary decorative details.
- **Secondary (`#121214`):** Iron gall black. Reserved for primary editorial headings, key CTA fills, and deep contrast elements demanding immediate clarity.
- **Neutral Surface Palette:**
  - Base Canvas (`#F3F0EA`): Warm antique vellum serving as the primary viewport backdrop.
  - Surface Raised (`#EAE6DF`): Mineral linen for card components, panels, and floating drawers.
  - Surface Subdued (`#DFDBD3`): Muted plaster stone used for nested sections, table headers, and sunken inputs.
  - Surface Outline (`#CBC5BA`): Delicate dry stone line work for structural division.
- **Text & Hierarchy:**
  - Dominant text operates at `#121214` (primary) and `#262423` (secondary prose).
  - De-emphasized metadata and label text settle into `#6B655D`.

Pure digital white (`#FFFFFF`) is strictly avoided; UI components retain the tactile warmth of unbleached parchment.

## Typography

The typographic hierarchy juxtaposes the dramatic stroke contrast of Playfair Display with the functional clarity of Inter. 

- **Display & Headlines:** Playfair Display delivers an authoritative editorial tone reminiscent of classical title pages and inscribed stone tablets. Headings should lean into lighter weights (`400` to `500`) to let letterform anatomy breathe.
- **Body & Captions:** Inter is deployed with generous leading (`line-height: 1.6`) to provide effortless reading across portfolio descriptions, consultations, and artist profiles.
- **Labels & Overlines:** Labels, navigational items, and status indicators are set in uppercase Inter with wide tracking (`0.08em` to `0.12em`), creating architectural precision beneath prominent titles.

## Layout & Spacing

Layouts follow an editorial, broadsheet-inspired grid system that privileges negative space over compressed density.

- **Grid Model:** A 12-column layout on desktop screens with asymmetric spanning capabilities (e.g., 5-column artwork showcases balanced by 7-column narrative blocks). Gutters adapt from `1.5rem` on mobile to `2.5rem` on wide monitors.
- **Canvas Framing:** Content maintains wide external margins (`margin-desktop: 4rem`) creating a gallery-mat effect framing digital canvases.
- **Rhythm & Cadence:** Micro-spacing inside interactive components relies on consistent increments of `space-sm` (`0.5rem`) and `space-md` (`1rem`), while vertical section pacing expands decisively to `space-2xl` (`4rem`) to mirror printed artist monographs.

## Elevation & Depth

Visual hierarchy does not rely on synthetic drop shadows. Depth is achieved entirely through physical material cues: tonal layering, overlapping surfaces, and fine ruling lines.

- **Low-Contrast Hairlines:** Elements separate through crisp 1px borders rendered in stone (`#CBC5BA`). Heavy strokes and colored dividers are prohibited.
- **Tonal Tiers:** Floating sheets, modals, and raised cards sit on `#EAE6DF` against the `#F3F0EA` parchment floor. 
- **Subtle Ambient Grounding:** For high-priority overlays (such as consultation booking drawers or expanded artwork lightboxes), use a singular featherweight shadow: `0 16px 36px -12px rgba(18, 18, 20, 0.08)`. Shadows must never look fuzzy, gray, or artificial.

## Shapes

The design system maintains a crisp, architectural form factor. Roundedness level `1` applies subtle corner easing (`0.25rem` / `4px`), ensuring interactive boundaries preserve precision without appearing severe or industrial.

- Buttons, inputs, and chip components carry a standard `0.25rem` radius.
- Cards, modal viewports, and framed artwork presentations employ `rounded-lg` (`0.5rem`).
- Circular geometry is strictly reserved for user avatars or circular monogram stamps.

## Components

### Buttons
- **Primary:** Background of solid `#121214` with `#F3F0EA` text. 1px hairline border in `#121214`. Corner radius `0.25rem`. Padding: `0.75rem 1.5rem`. Text styled with `label-md`. Hover transitions smoothly to `#262423`.
- **Secondary / Outlined:** Transparent surface with 1px border in `#CBC5BA`, text in `#121214`. Hover applies background `#DFDBD3` with border `#9E9286`.
- **Text Action:** Unbordered, `#121214` label with a bottom underline positioned 4px below text baseline.

### Input Fields & Selects
- Constructed with a surface fill of `#EAE6DF` and a 1px border of `#CBC5BA`. 
- Padding: `0.75rem 1rem`. Typography uses `body-md` in `#121214`.
- Focus state replaces the border with `#9E9286` without glowing rings. Placeholder text rests at `#6B655D`.

### Cards & Artwork Frames
- Background set to `#EAE6DF` with a perimeter 1px border in `#CBC5BA`. 
- Inner padding scales from `space-lg` to `space-xl`.
- Imagery inside cards retains the `0.25rem` corner radius and incorporates a 1px inset border (`rgba(18, 18, 20, 0.06)`) to anchor ink contrasts against pale paper surfaces.

### Chips & Badges
- Compact indicators rendered in `#DFDBD3` background with a subtle `#CBC5BA` border. 
- Text set in `label-sm` using `#262423`.
- Selected or active states shift to `#9E9286` background with `#F3F0EA` text.

### Checkboxes & Radio Controls
- Square checkbox (`0.25rem` radius) or circular radio, sized at 18px.
- Border: 1px in `#CBC5BA`. 
- Selected state fills with `#121214` displaying a crisp parchment `#F3F0EA` glyph.

### Atelier Specifics (Artwork Ledger & Consultation Drawer)
- **Artwork Ledger:** Striped editorial lists alternating between transparent and `#EAE6DF` fills with single-pixel horizontal dividers (`#CBC5BA`).
- **Folio Drawer:** Slides from viewport edge on `#F3F0EA` with a left border of 1px `#CBC5BA` and minimal ambient grounding blur.