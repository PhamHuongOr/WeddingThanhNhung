# WEDDING INVITATION WEBSITE

## Overview

The wedding website of **Thanh & Nhung**. The hero announces **Lễ Thành Hôn**, **03/01/2027 at 11:00**, at **Tư gia nhà trai**. The reception invitation and countdown use the same date and time. The separate ceremony invitation remains on **20/11/2026**.

Verified lunar dates: [20/11/2026 corresponds to 12/10, Bính Ngọ](https://amlich.vn/xem-ngay-tot-xau-20-11-2026); [03/01/2027 corresponds to 26/11/2026, Bính Ngọ](https://xskt.com.vn/lich-am-van-nien/ngay/3-1-2027). The early-January event is still in the previous lunar year; both invitation cards and the hero use the explicit lunar year name.

It is a single static page (`index.html`), ready to deploy on Vercel or serve with nginx in Docker. Wedding photos are optimized local assets in `wp-content/photos/`, sourced from the originals in `image/`. Only the background song is still hosted on S3 (`s3.ap-southeast-1.amazonaws.com/tynab.wedding/audio/ido.mp3`).

---

## Sections

1. **Welcome gate**: *Start* (with music) or *Enter without music*. It is shown once per browser tab.
2. **Hero**: calligraphic names, date and venue, without duplicate action icons.
3. **About us**: the bride and the groom. Text links “Liên hệ” open individual phone popups with call/copy actions; “Mừng cưới” links open their gift details.
4. **Wedding countdown and invitation cards**: days, hours, minutes and seconds until 03/01/2027 at 11:00 (Vietnam time, UTC+7), stopping at zero when the date arrives, then one card per ceremony with address, date and lunar date.
5. **Family addresses**: separate groom/bride family cards with names, addresses and Google Maps directions. Map buttons appear here rather than being repeated in the hero and invitation cards. Update the addresses here and in the invitation cards if the owners supply new locations.
6. **Dress code / schedule** for the day.
7. **Wedding Album**: 24 selected photos from the supplied wedding shoot, with portrait thumbnails and full-aspect-ratio lightbox images.
8. **Gift popups (About us)**: individual gift popups with demo QR codes, sample bank/account details and copy-account buttons. The bride's sample account is `0123456789` / `NHUNG`; the groom's is `0987654321` / `THANH`. Both popups explicitly label these as sample data. The QR codes encode plain demo text, not payment instructions. Replace the sample bank, account number, holder, copy-button value and corresponding `wp-content/pic/qr-demo-*.svg` image with confirmed details before accepting transfers.
9. **Wishes**: Vietnamese name/message form and a newest-first guestbook showing the sender, message and Vietnam-local timestamp. The local demo stores wishes only in the current browser's `localStorage` (`thanh-nhung-wishes-v1`) and syncs across its tabs. This is not a shared guestbook; a backend/database is needed for guests on different devices to see the same wishes. Required fields and lengths are validated; messages are rendered as plain text.
   The preview includes 10 fictional wishes, each marked “Lời chúc mẫu”. These are not written to localStorage. The letter-style form sits beside four greeting cards per page (one column on phones), with Previous/Next navigation instead of an inner scrollbar. Actual submissions appear first on page one and retain their timestamps; reloading does not duplicate the examples or replace saved messages.
10. **Thank You**.
11. **Background music** (`ido.mp3`) with a floating on/off button. It stays off once a guest turns it off.

---

## Project layout

```
index.html                  the page (markup + a small inline script)
wp-content/
  themes/css, assets/       site styles (UIkit, theme, wedding, style.css)
  photos/                   optimized hero/portraits/backgrounds, 24 gallery photos + thumbnails, social preview
  themes/assets/wedding-theme.css  shared ivory/rose palette, Cormorant Garamond headings, Quicksand body text, WindSong names, card/button spacing and responsive layouts
  themes/js/                UIkit, AOS and main-wedding8a54.js (sliders, lightbox, animations)
  themes/font/              SVN-Gilroy
  pic/                      favicon and dress-code icons
  vendor/                   pinned copies of Swiper, Fancybox, lazysizes, Remix Icon (see VERSIONS.md)
nginx.conf                  gzip, cache headers, no dotfiles
Dockerfile.nginx, .dockerignore   image with only the site files
Jenkinsfile                 build, smoke test, push, deploy, Telegram notifications
tools/                      qr_code.py (QR for the printed cards), cwebp-jpg.bat (bulk JPG -> full-size WebP)
```

## Technologies

- **UIkit**: grid, scrollspy (the counter reuses its countdown number/label styles).
- **Swiper**: coverflow albums.
- **Fancybox**: lightbox for the albums and the gift QR.
- **AOS**: scroll animations (once, and off for visitors who prefer reduced motion).
- **lazysizes**: lazy loading of images, backgrounds and video posters.
- **Remix Icon**: icons.
- **Falling petals**: lightweight CSS petals across the page (20 on desktop, 12 on mobile), with no image downloads or interaction blocking. The effect pauses in background tabs, hides while viewing popups/photos, and respects the visitor's reduced-motion preference, including changes made while the page is open.

---

## Run locally

With Node.js 22 (no third-party packages or environment variables required):

```bash
npm ci
npm run dev
# open http://localhost:3000 or http://localhost:3000/wedding-card
```

Build and preview the exact static files deployed to Vercel:

```bash
npm run build
npm run preview
# open http://localhost:3000
```

The build copies only `index.html` and `wp-content/` into `dist/`. It fails if an asset is still a Git LFS pointer; run `git lfs pull` to download the actual files before rebuilding.

Alternatively, with Python:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Or the same way it runs in production:

```bash
docker build -f Dockerfile.nginx -t wedding .
docker run --rm -p 8080:80 wedding
# open http://localhost:8080
```

## Deploy

### Vercel

From the repository root:

```bash
npx vercel login
npx vercel --prod
```

Choose the intended Vercel account/team and create or link the `yami-buzzy` project. `vercel.json` sets the framework to **Other**, the build command to `npm run build`, and the output directory to `dist`. No environment variables are needed. Local project/account settings in `.vercel/` are ignored by Git.

For automatic deployments, push these files to GitHub and import the repository at https://vercel.com/new (or connect it under the Vercel project's Git settings). Use repository root `./`, the **Other** preset, and the build/output settings above. Select `main` as the production branch. In Vercel's Git settings, enable **Git Large File Storage (LFS)** so images and fonts are downloaded when cloning the repository.

Both `/` and `/wedding-card` serve the invitation. Trailing slashes redirect to the path without a slash so relative asset URLs resolve correctly. Missing files return 404. The output excludes source scripts, tools and deployment files. Images/fonts have a 30-day browser cache; HTML/CSS/JS revalidate on each visit.

To keep existing printed QR codes working, route `www.yamiannephilim.com/wedding-card` to this deployment through the current host, or add the domain in Vercel **Settings > Domains** and apply the DNS records Vercel provides. Deploying to a new `.vercel.app` URL alone does not move the existing domain. The page's `og:url` still points to that original domain; update it in `index.html` if the permanent public URL changes.

Configuration reference: https://vercel.com/docs/project-configuration/vercel-json

### Existing Docker / Jenkins deployment

Pushing to `develop` triggers the Jenkins job:

1. **Build**: fails if any site file is still a Git LFS pointer, then builds `yamiannephilim/wedding:<commit>` and `:latest`.
2. **Test**: starts the new image and checks that the page and `main-wedding8a54.js` are served and `/.git` is not.
3. **Push**: pushes both tags to Docker Hub.
4. **Clean / Run**: replaces the `wedding` container on the `yan` network with the new commit's image.

Every step is reported to Telegram.

### Roll back

Deploys are tagged with their short commit hash (from the first build of this pipeline on). Make sure the tag exists before removing the running container:

```bash
docker image inspect yamiannephilim/wedding:<previous-commit> >/dev/null || docker pull yamiannephilim/wedding:<previous-commit>
docker rm -f wedding
docker run -d --name wedding --network yan --restart=unless-stopped yamiannephilim/wedding:<previous-commit>
```

Builds from the old pipeline only ever had `:latest`, so they have no commit tag. To go back to one of those, revert the commits and push; the pipeline rebuilds that version and tags it.

The printed QR code (`tools/qr_code.py`) points to `https://www.yamiannephilim.com/wedding-card`. That route has to keep reaching this container.

---

## Local wedding photos

All sample wedding photographs have been replaced with supplied photos. The original 243 JPG files (about 2.6 GB) stay untouched in the local `image/` folder. Originals are ignored by Git and the Vercel uploader; the generated assets under `wp-content/photos/` are the files to commit and deploy. Docker and Vercel builds already include this directory through the existing site allowlist.

`scripts/site-images.json` records every source filename, role, crop and gallery selection. To change a selection or regenerate the assets:

```bash
python -m pip install Pillow
python scripts/prepare-images.py
npm run build
```

The manual conversion script corrects EXIF orientation, converts non-sRGB color profiles, removes metadata, resizes the photos and writes WebP assets. Vercel builds do not need Python or the high-resolution originals. The generated site images total about 8.2 MB, including:

- Separate landscape/portrait hero images selected through a responsive `picture` element.
- Cropped portraits for Nhung and Thanh, ceremony/reception images, a ring-exchange countdown background, and a black-and-white thank-you background.
- 24 lightbox images (up to 2400 px) and 24 separate 640 x 800 thumbnails.
- A matching favicon and 1200 x 630 JPEG social preview. Set the Open Graph image to an absolute URL on the final production domain when that domain is confirmed.

Portraits, album thumbnails and backgrounds load lazily; the hero has high fetch priority. The old sequential preloader was removed so visiting the first screen no longer downloads the whole album. Existing decorative schedule icons and sample payment QR codes retain their separate purposes. No wedding photograph is fetched from the original S3 bucket.

---

## Credits

- **Icons**: Remix Icon.
- **Libraries**: Swiper, Fancybox, lazysizes and Remix Icon are pinned copies; their versions and licenses are in `wp-content/vendor/VERSIONS.md`. UIkit and AOS (both MIT) ship with the theme in `wp-content/themes/`.
- **Inspiration**: special thanks to the creativity of **[nguyenminhdat](https://github.com/nguyenminhdat)**.
