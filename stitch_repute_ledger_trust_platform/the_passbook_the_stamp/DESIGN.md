---
name: The Passbook & The Stamp
colors:
  surface: '#fff9ef'
  surface-dim: '#e3d9c1'
  surface-bright: '#fff9ef'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fdf3d9'
  surface-container: '#f7edd4'
  surface-container-high: '#f1e8ce'
  surface-container-highest: '#ece2c9'
  on-surface: '#201b0c'
  on-surface-variant: '#45464e'
  inverse-surface: '#35301f'
  inverse-on-surface: '#faf0d6'
  outline: '#75777f'
  outline-variant: '#c5c6cf'
  surface-tint: '#4f5e81'
  primary: '#041534'
  on-primary: '#ffffff'
  primary-container: '#1b2a4a'
  on-primary-container: '#8392b7'
  inverse-primary: '#b7c6ee'
  secondary: '#a33c2f'
  on-secondary: '#ffffff'
  secondary-container: '#ff816e'
  on-secondary-container: '#741910'
  tertiary: '#001b0e'
  on-tertiary: '#ffffff'
  tertiary-container: '#00321d'
  on-tertiary-container: '#5f9f7b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d9e2ff'
  primary-fixed-dim: '#b7c6ee'
  on-primary-fixed: '#0a1a3a'
  on-primary-fixed-variant: '#384668'
  secondary-fixed: '#ffdad4'
  secondary-fixed-dim: '#ffb4a8'
  on-secondary-fixed: '#410000'
  on-secondary-fixed-variant: '#83251a'
  tertiary-fixed: '#aef1c9'
  tertiary-fixed-dim: '#93d5ae'
  on-tertiary-fixed: '#002112'
  on-tertiary-fixed-variant: '#095134'
  background: '#fff9ef'
  on-background: '#201b0c'
  surface-variant: '#ece2c9'
typography:
  headline-lg:
    fontFamily: IBM Plex Mono
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: IBM Plex Mono
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  body-lg:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.5'
  body-md:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  data-table:
    fontFamily: IBM Plex Mono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.4'
  label-caps:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 48px
---

## Brand & Style
The design system is built on the visual language of trust and official record-keeping in India—specifically the physical bank passbook and the notary stamp. It evokes a sense of permanence, accountability, and bureaucratic reliability for gig workers and institutions.

The aesthetic blends **Modern Brutalism** with **Tactile Skeuomorphism**. It avoids digital-native flourishes like blurs or shadows, favoring the structural honesty of hairlines, mono-spaced data, and ink-on-paper textures. The interface should feel like a digital ledger: functional, no-nonsense, and authoritative.

**Key Brand Motifs:**
- **The Ledger:** 1px hairline borders and columnar layouts.
- **The Stamp:** Scalloped circular motifs used for high-level verification and status.
- **The Watermark:** Large, diagonal, low-opacity text overlays for transient or sensitive states.

## Colors
The palette is divided into two distinct functional modes. 

**Worker Mode (Light)** utilizes an aged ledger-paper background with "ballpoint-ink" navy text to simulate a physical passbook. A subtle paper-grain noise should be applied to the `#ECE6D6` background.

**Institution Mode (Dark)** shifts to a formal, near-black environment for high-density administrative work, maintaining the warmth of the paper-based system through the use of `#ECE6D6` as the primary text color.

**Accents** are inspired by physical ink. Use **Stamp Red** for errors, critical alerts, and official verification stamps. Use **Verified Green** for approved status and **Warning Amber** for pending discrepancies or data needing review.

## Typography
Typography is the primary vehicle for the "official" tone. 

- **Headlines** use **IBM Plex Mono** to mimic a typewriter or computer-generated receipt header. Tighten the tracking slightly to make it feel more "stamped."
- **Body Text** uses **IBM Plex Sans** for maximum legibility in longer descriptions or worker profiles. 
- **Data & Labels** return to **IBM Plex Mono**. This is used for all "evidence" items—ID numbers, transaction dates, and ratings—to create a receipt-like aesthetic.

Always use **sentence case** for titles and labels to maintain a plain-spoken, professional clarity.

## Layout & Spacing
This design system employs a strict **8px grid**. Layouts should be structured like a ledger, using columns and vertical lines to separate data points.

**Grid Philosophy:**
- **Fluid Grid:** Use a 12-column system for desktop and a 4-column system for mobile.
- **Hairlines:** Instead of using whitespace alone, use 1px hairlines (`#C9C0A8` in Light Mode) to define sections, mimicking the ruled lines of a passbook.
- **Alignment:** Data should be left-aligned for readability, with monospaced values right-aligned in tables to facilitate quick scanning of numeric evidence.

## Elevation & Depth
In this design system, depth is achieved through **layering and outlines**, never shadows.

- **Flatness:** The UI is intentionally two-dimensional. 
- **The Surface Hierarchy:**
  - **Level 0 (Background):** The base paper texture.
  - **Level 1 (Cards):** Slightly lighter/darker surfaces defined by 1px solid borders. No rounded corners beyond 2px.
- **Watermarking:** For "Synthetic" or "Draft" states, apply a 45-degree diagonal text overlay using `Stamp Red` at 12% opacity. The watermark should sit behind the primary text but above the background surface.

## Shapes
The shape language is industrial and precise. 
- **Corners:** Use a global border-radius of **2px**. This provides a subtle "cut paper" look while appearing sharp and official.
- **The Stamp Motif:** The only exception to the rectangular rule is the **Scalloped Circle**. This shape is reserved for verification badges, profile avatars, and status "stamps." It should look like the edge of a jagged physical stamp.
- **Dividers:** Horizontal and vertical lines must be 1px solid. Dotted or dashed lines may be used for "tear-off" sections or secondary partitions.

## Components

### Buttons
- **Primary:** Solid `Ink Navy` (Worker) or `Paper Cream` (Institution) background. Square 2px corners. Labels in `Mono Bold`.
- **Secondary:** 1px hairline border with no background.
- **Status Buttons:** Use `Stamp Red` or `Verified Green` for destructive or affirmative actions respectively.

### Cards
- Cards do not have shadows. They are defined by a `#C9C0A8` border.
- Headers within cards should be separated by a horizontal hairline.

### Input Fields
- Underlined style (like a form line) or a fully enclosed box with a 1px border.
- Labels sit above the input in `Label-Caps` style.
- Use `IBM Plex Mono` for input text to make it look like a typewritten entry.

### Chips & Badges
- **The Verification Stamp:** A small scalloped circular badge with a "V" or checkmark, applied in `Verified Green` ink.
- **Data Chips:** Rectangular, 2px radius, light gray background, monospaced text.

### Lists
- Columnar "Passbook" style lists. Every row is separated by a 1px hairline. 
- Left column: Date/Label. Right column: Value/Evidence.

### Checkboxes & Radios
- Sharp 2px squares for checkboxes. 
- Use a "cross" (X) instead of a checkmark for an authentic "filled form" feel.