# Ben — personal resume site

Static site (HTML + CSS + vanilla JS + one hand-written WebGL shader). No build step.

## Edit content
Everything editable lives in `js/content.js`: careers (roles, bullets, highlights, initiatives, media), education, skills, certifications and connect links. Logos live in `assets/logos/`.

Media per company (first item = large featured slot, the rest = gallery):
```js
{ type: "image",   src: "assets/careers/st-engineering/photo1.jpg", caption: "..." }
{ type: "video",   src: "assets/careers/st-engineering/demo.mp4",  caption: "..." }
{ type: "youtube", src: "https://www.youtube.com/embed/VIDEO_ID",  caption: "..." }
```
Empty `src` shows a placeholder box. Optional `logo: "assets/careers/<folder>/logo.png"` per company.

## Run locally
```bash
npx serve .
```

## Deploy to Vercel
Import the repo in Vercel, set **Root Directory** to `resume-site`, framework preset **Other**. No build command.
