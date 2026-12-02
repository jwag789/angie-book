# Angie, A to Z

A little alphabet book for Angie, built to be read on her phone.

- `npm run dev` to work on it, `npm run build` to produce the static site in `dist/`.
- All words, songs, the letter and backgrounds live in `src/content.ts`.
- Photos and clips go in `public/media/` and are referenced as `media/name.jpg`.
- Songs (S) and the show (T) play from YouTube, which sometimes runs an ad first. Put your own files in `public/media/` and name them in `file:` in `src/content.ts` and they play from the book instead, with no ads.
- Pages never scroll: each one fits itself to the phone, with the picture giving up height first on small screens.
- `DRAFT = true` in `src/content.ts` shows dashed reminders on pages still missing words. It is off.
- On her phone: open the link, then Share > Add to Home Screen to keep it as an app.
