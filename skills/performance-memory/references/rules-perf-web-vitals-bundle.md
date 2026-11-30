# perf-web-vitals-bundle: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRF-WEB-001 LCP element prioritized
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Improve Largest Contentful Paint.
Checks:
  - Check the LCP image or text is preloaded or prioritized and not lazy-loaded.
Mode: runtime. Look in: HTML templates and layouts (index.html, layout.tsx, _document, App.vue, app component templates) | Largest above-the-fold media (img, picture, video poster, background-image in hero CSS, next/image with priority, Image component with loading or fetchpriority) | Preload hints (link rel="preload", fetchpriority="high")
FAIL when:
  - Hero image has loading="lazy"
  - Hero image URL is set only after an API call completes
  - Background hero image not preloaded and discovered late in CSS
PASS/ACCEPT when:
  - LCP element in initial HTML with high fetch priority or preload
  - LCP resource requested early in the waterfall
  - Page with no meaningful large element above the fold (exception)
  - LCP element that is text with fonts already preloaded
Runtime check: Run Lighthouse or a DevTools performance trace on the landing page. Confirm the LCP element is the expected one and its request starts early without lazy loading or a late JavaScript-only discovery.
Exceptions:
  - Pages without a meaningful LCP image.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-001`

## PRF-WEB-002 Layout shift prevented with reserved dimensions
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Keep Cumulative Layout Shift low.
Checks:
  - Check images, embeds and ads have width, height or aspect ratio.
Mode: ai-assisted. Look in: img, video, iframe, object and embed elements without width and height attributes or aspect-ratio CSS | Ad or embed slots (ins.adsbygoogle, iframe containers), banners or cookie bars inserted above content (insertBefore, prepend, top-level fixed elements), skeleton placeholders
FAIL when:
  - img without width, height or aspect-ratio in an above-the-fold section
  - Banner inserted at the top of the page after content renders
  - Ad container with no reserved height
PASS/ACCEPT when:
  - Every media element has dimensions or an aspect ratio
  - Late-inserted content goes into reserved space
  - Fixed-size layout that never reflows
  - Element that is inserted below the fold or into a reserved slot
  - Framework image component that derives size from the source
Exceptions:
  - Fully fixed-size layouts.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-002`

## PRF-WEB-003 Interaction latency controlled
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Keep Interaction to Next Paint good.
Checks:
  - Check long tasks on input handlers are split, deferred or moved to workers.
Mode: runtime. Look in: Input and click handlers (onInput, onChange, onClick, onKeyDown, addEventListener('input'|'click'|'keydown'|'pointerdown'), v-on, (click)=) | Heavy work inside them (large loops, sort, JSON.parse of big strings, synchronous localStorage, DOM reads and writes in loops, layout reads after writes) | Mitigations (startTransition, useDeferredValue, scheduler.yield, requestIdleCallback, setTimeout chunking, Web Worker, postMessage)
FAIL when:
  - Keystroke handler filters or sorts a large dataset synchronously on every input
  - Click handler parses a large JSON payload before returning
PASS/ACCEPT when:
  - Handlers return quickly; heavy work deferred or in a worker
  - Interaction latency measured under 200 ms
  - Heavy work placed behind an explicit progress indicator
  - Handler that only updates state and lets the framework batch rendering
Runtime check: Interact with the control (type, click) while recording with DevTools or the web-vitals library. Expect INP at or below 200 ms on a mid-range device profile.
Exceptions:
  - Heavy work behind explicit progress UI.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-003`

## PRF-WEB-004 Images use modern formats and responsive sizes
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Cut image bytes.
Checks:
  - Check images use srcset or sizes and efficient formats such as WebP or AVIF.
Mode: ai-assisted. Look in: img src and srcset, picture source elements, sizes attributes, next/image or Image components with width and quality, image CDN URL parameters (w=, width=, fm=webp, format=auto, f=auto), build image plugins (vite-imagetools, sharp, imagemin) | Source image dimensions in the repository (public/, assets/, static/)
FAIL when:
  - Image of several thousand pixels displayed at a few hundred pixels with no srcset or resize
  - JPEG or PNG served for large photos with no modern format source
PASS/ACCEPT when:
  - Responsive srcset or sizes in place
  - WebP or AVIF served with fallback
  - Vector assets (SVG) that are not raster
  - Framework image optimization configured and used for all images
  - Single small image already close to display size in an efficient format
Exceptions:
  - Vector assets.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-004`

## PRF-WEB-005 Below-fold images lazy-loaded
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Save initial bandwidth.
Checks:
  - Check offscreen images use lazy loading.
Mode: ai-assisted. Look in: img tags with loading="lazy" or missing it inside long pages, next/image (lazy by default), Image components, IntersectionObserver-based lazy loaders, loading="eager" attributes, fetchpriority
FAIL when:
  - Long gallery or article with all images eager and no lazy attribute
  - Hero image marked lazy
PASS/ACCEPT when:
  - Below-the-fold images lazy and first-view images eager
  - Framework lazy default in use
  - Short page where all images are in the first view
  - Images critical to the first view, eager by design
Exceptions:
  - Images critical to first view.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-005`

## PRF-WEB-006 JavaScript bundle split by route
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Reduce initial JS.
Checks:
  - Check route-level code splitting and dynamic imports for heavy modules.
Mode: runtime. Look in: Dynamic imports (import(, React.lazy, next/dynamic, loadable, defineAsyncComponent, () => import, Angular loadChildren and loadComponent, routes arrays) | Static top-level imports of heavy modules (chart, editor, map, pdf, syntax highlighter libraries) in layout or entry files | Build config (vite.config manualChunks, webpack splitChunks, next.config)
FAIL when:
  - All routes imported statically into the entry bundle
  - Charting or editor library imported at the top of the layout for a page that rarely uses it
PASS/ACCEPT when:
  - Routes loaded on demand
  - Heavy libraries loaded only where used
  - Very small app with a single route
  - Route components small enough to keep in the entry bundle, measured and documented
Runtime check: Build for production, load the first route, and inspect network requests. Routes not visited should not be downloaded.
Exceptions:
  - Very small apps.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-006`

## PRF-WEB-007 Bundle size budget defined
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Detect regressions in shipped weight.
Checks:
  - Check a bundle size budget or analysis step exists in build or CI.
Mode: ai-assisted. Look in: package.json scripts and devDependencies (size-limit, bundlesize, bundlewatch, rollup-plugin-visualizer, webpack-bundle-analyzer, source-map-explorer) | Budget files (.size-limit, size-limit config in package.json, budget.json, lighthouserc.*, bundlesize config) | CI workflows that run the size or Lighthouse budget (.github/workflows, .gitlab-ci.yml)
FAIL when:
  - No budget or size analysis configured anywhere
  - Budget configured but the CI step is not run or is non-blocking without reason
PASS/ACCEPT when:
  - Size budget with numeric limits runs in CI and blocks on breach
  - Lighthouse CI performance budget that fails the build
  - Bundle analysis in CI with reviewed reports and no hard gate, documented
Exceptions:
  - Prototype projects.
  - Prototype or throwaway projects
  - Internal tools with no user-facing performance target
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-007`

## PRF-WEB-008 Render-blocking resources minimized
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Speed first paint.
Checks:
  - Check blocking CSS and scripts are inlined, deferred or async where possible.
Mode: ai-assisted. Look in: HTML head (index.html, document head in layout or _document, head components) for link rel="stylesheet", script src without async, defer or type="module", link rel="import" | CSS @import chains and blocking third-party scripts (analytics, tag managers, chat widgets, consent scripts)
FAIL when:
  - Synchronous third-party script in head with no defer or async
  - CSS @import chain that serializes downloads
  - Large unused stylesheet loaded blocking on every page
PASS/ACCEPT when:
  - Scripts deferred or async
  - Only critical CSS blocks render
  - Inlined critical CSS for first paint
  - Blocking script that must run before render (documented, such as a theme-flash prevention script)
Exceptions:
  - Critical CSS required for first paint.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-008`

## PRF-WEB-009 Fonts loaded without invisible text
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Avoid flash of invisible text and layout shift.
Checks:
  - Check web fonts use font-display and preload for critical fonts.
Mode: ai-assisted. Look in: @font-face rules and font-display descriptors in CSS and styles | Font links (fonts.googleapis.com/css2 or css with display=swap, link rel="preload" as="font" crossorigin, preconnect to font origins) | next/font, @fontsource, self-hosted font files (.woff2) in public or assets
FAIL when:
  - @font-face without font-display
  - Google Fonts URL without display=swap
  - Critical font loaded only through CSS with no preload
PASS/ACCEPT when:
  - font-display set on every face
  - Critical font preloaded
  - System font stack only
  - Framework font loader (next/font) that applies display settings
Exceptions:
  - System font stacks.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-009`

## PRF-WEB-010 Static assets cached with fingerprints
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Enable long-lived caching safely.
Checks:
  - Check hashed asset names with long Cache-Control and no-cache on HTML.
Mode: ai-assisted. Look in: Hosting header configuration (firebase.json headers, vercel.json headers, netlify.toml [[headers]], public/_headers, nginx.conf add_header Cache-Control or expires, CDN cache rules, next.config.js headers(), vite preview or server headers) | Build output file naming (content hashes: [contenthash], [hash], .[hash].js, Vite assets/ with hashed names, Next.js _next/static)
FAIL when:
  - index.html served with a long max-age
  - Unhashed JS or CSS bundles served with a long max-age that outlives deployments
  - No cache headers configured for hashed assets
PASS/ACCEPT when:
  - Hashed assets with long immutable cache and HTML with no-cache
  - Config present in the repository and applied to the deployed host
  - Platform default caching that the team has verified in response headers
  - Dev builds that are not deployed
Exceptions:
  - Dev builds.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-WEB-010`
