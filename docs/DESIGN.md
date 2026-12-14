# Frontend design notes

**Landing page** (`/`): one audience (restaurant managers), one action (create a manager account).
Layout: hero, problem, tagline, benefits, three steps, FAQ, final button.

**Rules used in the UI**
- One typeface (Geist), named text styles in `frontend/src/index.css` (`heading-1`, `body-3`, ...)
- Flat backgrounds; the only gradient is on the hero heading
- Icons from Phosphor
- Motion uses one easing curve and respects reduced motion
- No invented statistics, prices or testimonials

**SEO:** the landing page is indexable, with a title, description and share tags.
After deploying, change `og:image` in `frontend/index.html` to the full live URL.

**Update the hero image** (`frontend/public/kitchen.png`) when the kitchen screen changes.
