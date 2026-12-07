# jaspercottar.com design system

The site behaves like an exhibition catalogue printed on white paper, edged with Jasper's own reaction-diffusion pattern. The paintings do the talking; the page stays quiet. Values below live as CSS variables in `public/style.css`.

Direction source: the existing site and Jasper's title-page artwork. Not compared against other sites (no reference library connected).

## Color

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | #ffffff | #0c0c0b | Page paper |
| `--ink` | #141414 | #efece6 | Text, primary buttons (filled ink pill) |
| `--mute` | #5c5c58 | #a8a49c | Secondary text, captions, inactive nav |
| `--line` | #e4e2dc | #2a2926 | Rules, borders, image placeholders |
| `--gold` | #8a6a1f | #d4b062 | The one accent: hover, focus, links on hover. Taken from the gold line work |
| `--red` | #b3261e | #e5594d | Sold dot only. Never used for anything else |
| `--book-cover` | #3b2216 to #1a0f0a | same | Collection of Works cover: dark tooled leather with the pattern in gold and a dashed gold stitch |
| `--book-page` | #3a2a1f to #22170f | same | Book pages: dark grained leather with a fine gold rule; titles gold (#d4b062), text cream (#efe3c8), meta #b9a37e. The book is a physical object, so it does not change in dark mode |

Pattern bands are black on transparent and inverted in dark mode. Contrast: ink and mute on bg pass 4.5:1 in both themes.

## Typography

- **Tenor Sans** (display): the name, headings, artwork titles. Weight 400 only. The name is letter-spaced (.22em hero, .32em nav mark).
- **Hanken Grotesk** (text): body, captions, buttons. Weights 400, 500, 600.

| Use | Size | Line height |
|---|---|---|
| Hero name | clamp(38px, 7.4vw, 92px) | 1.05 |
| Artwork page title | clamp(32px, 4vw, 48px) | 1.06 |
| Section heading | clamp(28px, 3.4vw, 40px) | 1.1 |
| Card title | 19px (15px on phones) | 1.25 |
| Lede | 18px | 1.6 |
| Body | 17px | 1.6 |
| Caption, meta | 14–15px (12.5px minimum on phone cards) | 1.5 |

Body lines stay under about 62 characters.

## Spacing

- Content width 1240px, side padding max(5vw, 16px).
- Section padding clamp(28px, 5vw, 64px) top and bottom; sections are separated by a 1px `--line` rule, not by background boxes.
- Gallery gaps clamp(18px, 2.4vw, 34px); 12px on phones.

## Shape and depth

- Artwork is never rounded. Buttons are full pills (999px). Book pages have a 4–6px outer corner.
- One shadow for artwork on a mat: `0 10px 30px -16px rgba(0,0,0,.45)`. The book carries a single drop shadow. Nothing else casts shadows.

## Components

- **Primary button**: filled ink pill, 48px tall, WhatsApp icon, bg turns gold on hover and focus.
- **Secondary button**: 1px `--line` outline pill, text turns gold on hover.
- **Nav**: spaced name on the left, text links on the right; centered and wrapping on phones. Current page in ink, others muted.
- **Work card**: image, then title (Tenor) and status (muted, or red dot + "Sold") on one baseline over a hairline rule. Masonry columns: 3 on desktop, 2 on phones.
- **Collection of Works book**: tilted back in 3D (rotateX 30°, a slight twist) and deliberately imperfect: pages wobble a fraction of a degree and stack with visible edges. Dark leather cover with the pattern tooled in gold and a dashed stitch; artwork printed onto the leather (muted, grain over it) and lifted off the page into full colour when tapped; artwork on the left page, words on the right; pages turn right to left. One page at a time on phones.
- **Focus**: 2px gold outline, 8px offset on large blocks.

## Imagery and motion

- Artwork shown whole, never cropped. Thumbnails 800px, page images 2000px, HD up to 6000px loaded only when asked for.
- No icon set beyond the WhatsApp mark and plain arrows.
- Motion is slow and physical (page turns, gentle image lift on hover). Everything is switched off under prefers-reduced-motion.
