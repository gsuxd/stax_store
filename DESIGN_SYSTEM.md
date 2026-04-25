# Stax Store Design System Guide

This document is now aligned to the original reference styles in `/Users/gsu/dev/work/sara/page/css` and should be treated as canonical for storefront visuals.

## 1. Source of Truth

- `global.css`: core tokens, nav, buttons, shared controls, footer
- `home.css`: hero, promo strip, category grid, home banners, home product grid
- `listing.css`: sidebar filters, result controls, listing cards, pagination
- `product.css`: gallery, product info, options, reviews, related products
- `cart.css`: cart item cards, summary panel, checkout actions, cross-sell blocks

Any visual adjustment must keep parity with those files first.

## 2. Core Tokens

### Colors

| Token | Value | Purpose |
| --- | --- | --- |
| `--background` | `#F4F4F4` | Global page background |
| `--foreground` | `#1C1C1C` | Primary text |
| `--bg-soft` | `#E8E8E8` | Soft neutral surfaces |
| `--primary` | `#0047AB` | Main brand/action color |
| `--primary-dark` | `#191970` | Primary hover/active depth |
| `--primary-light` | `#87CEEB` | Soft primary highlight |
| `--primary-mid` | `#5BA3D0` | Secondary blue tone |
| `--success` | `#27AE60` | Positive status |
| `--warn` | `#F39C12` | Warning status |
| `--text-2` | `#4A4A4A` | Secondary text |
| `--text-3` | `#8A8A8A` | Muted text |
| `--border` | `#D3D3D3` | Default border |

### Radius and Elevation

| Token | Value |
| --- | --- |
| `--radius-xs` | `6px` |
| `--radius-sm` | `10px` |
| `--radius-md` | `16px` |
| `--radius-lg` | `24px` |
| `--shadow-sm` | `0 1px 4px rgba(0,0,0,.07)` |
| `--shadow-md` | `0 4px 16px rgba(0,0,0,.1)` |
| `--shadow-lg` | `0 12px 40px rgba(0,0,0,.13)` |
| `--shadow-primary` | `0 6px 24px rgba(0,71,171,.28)` |

### Layout Metrics

| Token | Value | Usage |
| --- | --- | --- |
| `--nav-h` | `64px` | Top navbar height |
| `--nav-sub-h` | `44px` | Subnav height |
| Container max width | `1280px` | Main storefront wrapper |

## 3. Typography

- Display font: `Space Grotesk`
- Body font: `Manrope`
- Base body color: `var(--foreground)`
- Secondary paragraphs and metadata: `var(--text-2)` / `var(--text-3)`

### Heading Guidance

- Hero title: heavy display weight (`font-extrabold`/`font-black`), compressed tracking, large scale.
- Section title: display style with strong contrast and compact leading.
- Card title: medium-bold body font with clear line-height.

## 4. Component Primitives

The app now includes reusable primitives in `src/app/globals.css` under `@layer components`:

- `.stx-container`: standard page container (`max-w-7xl` + horizontal padding)
- `.stx-surface`: white card surface with shared border + radius
- `.stx-btn`: base interactive button shell
- `.stx-btn-primary`: primary CTA (`--primary` + `--shadow-primary`)
- `.stx-btn-secondary`: neutral CTA (white + subtle border + blue hover)
- `.stx-input`: shared input surface and focus treatment

Use these before introducing one-off utility stacks.

## 5. Mapping Legacy CSS to Tailwind

### Buttons

- Primary action: `bg-[var(--primary)] text-white border-[var(--primary)]`
- Primary hover: `bg-[var(--primary-dark)] border-[var(--primary-dark)]`
- Secondary action: `bg-white border-[var(--border)] text-[var(--text-2)]`
- Secondary hover: blue text/border with light-blue background tint

### Cards and Panels

- Default card: white background, `var(--border)` border, medium radius (`16px`), soft shadow
- Interactive card hover: slightly stronger elevation and border contrast

### Inputs

- Fill: light neutral (`#f8fafc`)
- Border: `var(--border)`
- Focus: white fill + `var(--primary)` border + soft focus ring

## 6. Page-Level Style Targets

### Home

- Hero must preserve strong blue gradient, white foreground, badge/dots treatment.
- Promo strip must keep WhatsApp emphasis and compact rounded card style.
- Category cards must retain icon-first hierarchy with subtle hover lift.

### Listing

- Desktop sidebar remains card-like with segmented filter blocks.
- Mobile filter pills preserve dense compact style.
- Result toolbar + product grid must keep spacing rhythm from `listing.css`.

### Product

- Gallery and thumbs keep card-style framing and quick visual scan.
- Product meta stack preserves brand/SKU/rating/price hierarchy.
- Option selectors (size/color) keep clear selected-state contrast.

### Cart

- Cart items remain split into product info and pricing/qty column.
- Summary panel remains sticky-style visual block on desktop.
- Coupon + checkout CTA hierarchy must match cart reference behavior.

## 7. Rules for Future Changes

1. Start from existing tokens; do not introduce arbitrary new brand colors.
2. Keep radius and shadow families consistent with token set.
3. Prioritize reusable primitives (`.stx-*`) over repeated long class strings.
4. Validate desktop and mobile parity against reference CSS behavior before merging.

If a new token is truly required, update `src/app/globals.css` and this document in the same change.