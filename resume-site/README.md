# Ben Tan — personal resume site

Static, editorial one-page site. No build step. Built on the taste-skill kit
(system CSS/JS, layout, motion and the `pinned-chapters` scroll moment) with a
quiet teal palette and Newsreader/Hanken Grotesk type.

## Structure
- `index.html` — the whole page (nav, hero, experience, skills, education, footer).
- `assets/` — the kit (`system.*`, `ui/`, `motion/`, `backgrounds/`, `layout/`,
  `icons/icon.css`, `moments/`) plus `media/` (the rendered logo tiles, the tool
  wall and the education marks).

## Sections
- **Experience** — a scroll-pinned, three-chapter moment (Beyondsoft, GovTech,
  ST Engineering). Falls back to a static stack under reduced motion or narrow screens.
- **Skills & tools** — grouped stack list beside a tool-mark wall.
- **Education** — distinctions and certifications beside an institution-marks strip.

## Run locally
```bash
npx serve resume-site
```
The ES modules need to be served over HTTP (not opened as `file://`).

## Deploy to Vercel
Import the repo, set **Root Directory** to `resume-site`, framework preset
**Other**, no build command.
