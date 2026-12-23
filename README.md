# Orfo Teknik UI — Anime.js & Three.js Camera Equipment Storefront

An editorial, hardware-inspired UI redesign of [Orfo Teknik](https://www.orfoteknik.com/) (Ankara's photography, optical imaging, analog film, drone, and studio equipment retailer since 2004), powered by **Anime.js v5**, **Three.js**, and **`@animatorkit/editor`**.

Designed with strict optical craftsmanship — matte anodized magnesium surfaces, studio white product sweeps, calibrated monospace telemetry, crisp 1px architectural hairlines, and Orfo's authentic crimson (`#cf1e2f`) accent — deliberately avoiding generic AI templates, neon glows, and cluttered effects.

---

## Key Features

### 1. Scroll-Driven 3D Camera Lens Stage (Index Page)
- **Procedural 3D 50mm f/1.4 Camera Lens** built in Three.js (`src/components/CameraLens3DStage.tsx`): machined filter bezel, spectral coating gauge ring, convex multi-coated front glass, **9 animated iris diaphragm blades**, knurled focus and aperture barrels, internal cemented doublet & rear optical groups, and stainless bayonet mount with gold contact pins.
- **Anime.js v5 Three.js Adapter Choreography** (`animejs/adapters/three`): scroll-synchronized 4-stage reveal (`01 Optical Hero` -> `02 Profile & Wireframe Blueprint` -> `03 Full Exploded 3D Optical Assembly` -> `04 Re-assembly & Store Entry`) driven through an editable `createTimeline` (`Camera lens scroll`).
- **Interactive Inspection HUD**: switch live between `Kaydırmalı` (scroll-linked), `Gövde` (assembled), `Plan` (CAD wireframe blueprint), and `Patlatılmış` (exploded 3D), or skip directly to the storefront (`#magaza`).
- **Visual Timeline Editing in Dev Mode**: integrated with [`@animatorkit/editor`](https://animejs.com/animatorkit) (`@animatorkit/editor/vite`) with stable literal animation IDs and named Three.js `Object3D` hierarchies. Production builds strip the editor automatically.

### 2. Optical Autofocus Target Cursor
- Custom 4-corner viewfinder reticle (`src/components/AutofocusCursor.tsx`) modeled after a DSLR/mirrorless continuous autofocus (`AF-C`) lock frame.
- Smoothly orbits while roaming and locks its 4 crimson brackets onto hovered product cards, campaign frames, and interactive controls (`[data-af-target]`), with tactile shutter-click pulse feedback.
- Automatically pauses over text inputs, disables on coarse/touch pointers, and honors `prefers-reduced-motion`.

### 3. Original-Inspired Storefront & Navigation
- **Full-Width 13-Department Category Bar & Mega Menu** (`Fotoğraf Makinesi`, `Lens`, `Işık`, `Kamera`, `Drone`, `Gimbal`, `Baskı`, `Film`, `Albüm`, `Hafıza Kartı`, `Çanta`, `Tripod`, `Mikrofon`) with hover/focus panels listing all 55 subcategories and featured equipment.
- **Visual Categories Showcase**: 13 department cards featuring real product photography and live counts.
- **Uncropped Widescreen Campaign Slider**: preserves the native 1920x618 aspect ratio of all 13 campaign banners with Anime.js progress and frame transitions.
- **Calibrated Focal-Length Department Deck**: interactive `24mm–105mm` optical ruler with animated vernier indicator showcasing curated items per shooting discipline.

### 4. Redesigned Product Detail & Catalog Inner Pages
- **Instant Product Detail Page (`ProductPage`)**: renders immediately from the pre-cached catalog and O(1) detail index with zero 30-second blocking spinners.
- **Smart Description Formatter (`src/productDescription.ts`)**: parses raw vendor copy into concise summary leads, auto-extracted quick-spec chips (`Sensör`, `Çözünürlük`, `Video`, `Diyafram`, `Odak`, `Depolama`, `Garanti`), scannable feature highlights, technical details, and box contents.
- **Gallery & Lightbox**: vertical thumbnail rail, keyboard arrow navigation, and fullscreen zoom modal.
- **Tabbed Editorial Deck**: `Öne çıkanlar & açıklama`, `Teknik özellikler & kutu içeriği`, and `Kargo, garanti & iade`.
- **WhatsApp Order & Quote List Drawer**: persistent client-side order list that formats an itemized message with estimated TRY totals directly for Orfo Teknik's official WhatsApp order line.
- **Category, Brand, Search & Corporate Pages**: unified dark anodized studio header bands, Grid/List view toggle, live brand & price sorting, 77-brand directory (`/markalar`), full catalog search (`/arama`), and authentic in-app corporate & policy pages (`/hakkimizda`, `/kurumsal-satis`, `/iletisim`, `/sayfa/*`).

### 5. Pre-Cached Full Catalog & Fast Performance
- Complete local catalog cache covering **821 products** (100% with title, price, details, and imagery), **4,312 product image URLs**, **85 category pages**, **77 brands**, and **7 corporate/policy pages** served in `<100ms` by the Express API.
- Code-split Vite production bundle (`React.lazy` on `CameraLens3DStage` + separate `vendor-three` and `vendor-anime` chunks) so inner catalog pages never download Three.js.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Motion & Timeline** | [Anime.js v5](https://animejs.com/) (`animejs`, `animejs/adapters/three`) |
| **Visual Animation Editor** | `@animatorkit/editor` (Vite dev plugin, excluded from production) |
| **3D Optics** | [Three.js](https://threejs.org/) (`WebGLRenderer`, procedural geometry & PBR materials) |
| **Frontend** | React 18, TypeScript 5, React Router 7, Lucide React |
| **Build Tool** | Vite 6 (ESM, chunk splitting, lazy-loaded routes & 3D stage) |
| **Backend & Cache API** | Node.js 22+, Express 4, Compression, `node-html-parser` |
| **Verification** | Playwright headless visual & interaction checks |

---

## Project Structure

```text
.
├── public/
│   ├── fonts/                 # Self-hosted Montserrat WOFF2 fonts
│   └── images/                # Brand logo, hero sliders, launch banners, optimized product WebPs
├── server/
│   ├── index.ts               # Express API + production SPA server with inline initial state
│   ├── catalog.ts             # O(1) RAM catalog, static pages, and product detail cache loader
│   ├── scraper.ts             # Polite on-demand fallback parser with graceful catalog fallback
│   └── data/                  # Pre-cached home, catalog, categories, product details, static pages
├── src/
│   ├── components/
│   │   ├── CameraLens3DStage.tsx   # Three.js + Anime.js 3D scroll-driven camera lens intro
│   │   ├── AutofocusCursor.tsx     # Optical 4-corner AF target cursor
│   │   ├── CampaignSlider.tsx      # Widescreen campaign showcase
│   │   ├── FocalDepartmentDeck.tsx # 24mm–105mm focal equipment switcher
│   │   ├── Header.tsx              # Search, 13-department mega menu, WhatsApp order drawer
│   │   ├── ProductCard.tsx         # Studio product card with hover secondary angle
│   │   └── Footer.tsx              # Corporate links & Ankara/Adana contact details
│   ├── pages/
│   │   ├── HomePage.tsx            # 3D Lens Stage + Storefront
│   │   ├── CategoryPage.tsx        # Subcategories, brand filters, Grid/List toggle, pagination
│   │   ├── ProductPage.tsx         # Sticky buy card, lightbox gallery, tabbed details
│   │   ├── BrandsPage.tsx          # 77-brand filterable directory
│   │   ├── SearchPage.tsx          # Full catalog search & sorting
│   │   └── CorporatePage.tsx       # About, B2B Corporate Sales, Contact & Legal pages
│   ├── productDescription.ts       # Smart vendor description & spec-chip parser
│   ├── homeMotion.ts               # Anime.js reveal & stagger helpers
│   ├── orderList.tsx               # Persistent WhatsApp order list context
│   └── styles.css                  # 4px baseline studio design system
├── vite.config.ts
└── package.json
```

---

## Getting Started

### Prerequisites
- **Node.js** `22+`
- **npm** `10+`

### 1. Install dependencies
```bash
npm install
```

### 2. Development mode (with Anime.js Visual Editor)
Starts both the Express API (`http://localhost:3001`) and Vite dev server (`http://localhost:5173`) with `@animatorkit/editor` active:
```bash
npm run dev
```

### 3. Production build & start
Builds the optimized, code-split frontend (without the dev editor) and serves the full application at `http://localhost:3001`:
```bash
npm run build
npm start
```

---

## Attribution & Disclaimer

This repository is an independent UI/UX engineering redesign concept built around publicly accessible catalog metadata and brand identity belonging to **Orfo Teknik Bilişim Sanayi ve Ticaret Limited Şirketi** (`https://www.orfoteknik.com/`). All product names, trademarks, logos, and product photography belong to their respective owners.