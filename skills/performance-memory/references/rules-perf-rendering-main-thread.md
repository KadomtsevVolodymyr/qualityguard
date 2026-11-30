# perf-rendering-main-thread: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRF-RND-001 Heavy work kept off the main thread
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Prevent jank and ANRs.
Checks:
  - Check JSON parsing of large payloads, image decoding, crypto and file IO run off the UI thread.
Mode: runtime. Look in: JSON decoding of large payloads (jsonDecode, JSONDecoder, Gson, Moshi, JSON.parse on large bodies), image decoding (BitmapFactory.decode, UIImage(data:), decodeImageFromList), crypto (encrypt, decrypt, hash, pbkdf2) and file IO called from build, onClick, onPressed, click handlers or main-thread callbacks | Thread helpers (compute, Isolate.run, Dispatchers.IO, withContext, DispatchQueue.global, Task.detached, Worker, runOnUiThread)
FAIL when:
  - jsonDecode of a multi-hundred-KB response inside a widget or main-thread callback
  - Image decoding on the main thread for large images
  - Crypto operation executed synchronously in onClick
PASS/ACCEPT when:
  - Heavy parsing and decoding happen off the UI thread
  - Main thread receives only the final small model
  - Work offloaded to compute, Isolate.run, Dispatchers.Default, DispatchQueue.global or a Web Worker
  - Small payloads parsed inline where the cost is negligible
Runtime check: Open the screen that loads the heavy payload with a frame profiler (Flutter DevTools, Android Studio Profiler, Instruments Time Profiler). Confirm no frame exceeds the frame budget for the parse or decode step.
Exceptions:
  - Work under a few milliseconds.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-001`

## PRF-RND-002 Synchronous disk or network IO on UI thread
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Prevent ANRs and frozen frames.
Checks:
  - Check no blocking IO is performed in UI callbacks or build methods.
Mode: runtime. Look in: Blocking calls in UI code: File.readAsStringSync, readAllBytes, SharedPreferences getters used synchronously, Context.getSharedPreferences().getString in onCreate, NSData(contentsOf:), UserDefaults synchronize, sqlite synchronous queries on main thread, synchronous XMLHttpRequest, localStorage reads in render loops | UI callbacks and build or render methods that contain these calls
FAIL when:
  - Synchronous file read inside a build method
  - Synchronous XMLHttpRequest on the UI thread
  - Database query on main thread in a click handler
PASS/ACCEPT when:
  - IO uses async APIs off the UI thread
  - Reads cached in memory and loaded asynchronously before use
  - Tiny in-memory reads
  - Async API used with await or a callback on a background dispatcher
  - Read performed once at startup before the first frame by design and documented
Runtime check: Trace the screen open and button taps with a main-thread profiler. Expect no synchronous file, database or network waits on the main thread.
Exceptions:
  - Tiny reads of in-memory data.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-002`

## PRF-RND-003 Large lists are virtualized
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid building every row at once.
Checks:
  - Check long lists use lazy builders or recycling views.
Mode: ai-assisted. Look in: Flutter: ListView(children:, Column with map(...).toList() inside SingleChildScrollView, ListView.builder, SliverList.builder | Android: LinearLayout or ScrollView with addView in a loop, RecyclerView, LazyColumn, LazyRow | iOS: UIStackView with addArrangedSubview in a loop, UITableView, UICollectionView, List, ForEach | Web: map() of many items into DOM without virtualization (react-window, react-virtualized, cdk-virtual-scroll, vue-virtual-scroller)
FAIL when:
  - Unbounded collection mapped to a non-lazy child list or column
  - Recycler or lazy list replaced with an eager container for dynamic data
PASS/ACCEPT when:
  - Lazy builder, RecyclerView, LazyColumn or virtualized list used for dynamic data
  - List with a fixed small number of rows (documented)
  - Lazy builder or recycler that builds visible rows only
  - Data layer that caps list length to a page size
Exceptions:
  - Lists with a handful of fixed rows.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-003`

## PRF-RND-004 Shrink-wrapped nested scrollables avoided
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Avoid layouts that defeat virtualization.
Checks:
  - Check lists are not nested in shrink-wrapped scroll views of unbounded size.
Mode: ai-assisted. Look in: Flutter: shrinkWrap: true on ListView, GridView, CustomScrollView inside another scrollable | Android: NestedScrollView, nested RecyclerView inside ScrollView or NestedScrollView without fixed height, verticalScroll inside LazyColumn | iOS: UITableView inside UIScrollView with automatic height, nested UICollectionView in a stack view
FAIL when:
  - Shrink-wrapped inner list of unbounded length inside a scroll view
  - Inner RecyclerView measured to full height in a ScrollView
PASS/ACCEPT when:
  - Inner list has a bounded height or uses the parent as the only scroller
  - Nested content is small and fixed
  - Inner scroll with a bounded height and a lazy builder
  - Small fixed content (a few rows) inside a scroll view
Exceptions:
  - Small bounded content.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-004`

## PRF-RND-005 Expensive work not in build or render path
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Avoid recomputation on every rebuild.
Checks:
  - Check sorting, filtering, regex and parsing are not performed inside build or render functions.
Mode: ai-assisted. Look in: Build and render methods (Flutter build(), Compose @Composable functions, SwiftUI body, React render and JSX, Vue template expressions and computed, Angular template expressions) | Expensive calls inside them (sort, filter, map with heavy work, RegExp construction, jsonDecode, DateFormat creation, toList on large sets)
FAIL when:
  - Sorting a large list inside build on every rebuild
  - RegExp or formatter constructed inside render on every frame
  - Filter over the full dataset in a template expression
PASS/ACCEPT when:
  - Result memoized or computed in a view model or store
  - Formatter and regex constants created once
  - Memoized computation with dependency checks
  - Trivial computation on fixed small input
Exceptions:
  - Trivial computation.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-005`

## PRF-RND-006 Rebuild scope minimized
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Prevent whole-screen rebuilds for small state changes.
Checks:
  - Check state listeners are scoped to the widgets or components that use them.
Mode: ai-assisted. Look in: Global state listeners (Flutter setState at screen root, Provider context.watch at top, ChangeNotifier listeners, Compose state hoisted to screen root, SwiftUI @ObservedObject on large root views, React context providers with frequent updates, Redux useSelector with whole-state selectors)
FAIL when:
  - setState on the screen root for a single text field or toggle
  - Watch on the root of a large tree for a single counter
  - Selector returns the whole state object
PASS/ACCEPT when:
  - State listeners scoped to the affected subtree
  - Selectors read specific fields
  - Small screen where a full rebuild is cheap
  - Whole-screen update that is required by the change
Exceptions:
  - Small screens.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-006`

## PRF-RND-007 Stable keys and identities for list items
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Preserve state and animation correctness while reordering.
Checks:
  - Check list items have stable keys or identifiers.
Mode: ai-assisted. Look in: Flutter: ListView.builder itemBuilder with no key, ValueKey, ObjectKey, UniqueKey created in build, key: UniqueKey() | React: map(...) rendering elements without key or with key={index} on reorderable lists | Android: DiffUtil.ItemCallback, stableIds, setHasStableIds, LazyColumn items without key | iOS: ForEach with id: \.self on mutable items, UITableViewDiffableDataSource identifiers | Vue: v-for without :key, Angular: *ngFor without trackBy
FAIL when:
  - Key is the list index on a list that can be reordered or filtered
  - UniqueKey or random key created in build
  - Keys missing on a list with per-item state such as text fields or animations
PASS/ACCEPT when:
  - Keys derived from stable item ids
  - DiffUtil or diffable data source uses ids
  - Static list that never changes order
  - Index keys on a list that only appends and has no item state
Exceptions:
  - Static lists.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-007`

## PRF-RND-008 Animations avoid layout thrash
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Keep animations on the compositor.
Checks:
  - Check animations avoid animating layout-affecting properties when cheaper alternatives exist.
Mode: ai-assisted. Look in: Animation code (AnimationController, Animated.timing, Animated.Value with layout props, TweenAnimationBuilder, animate(), ValueAnimator, ObjectAnimator, UIViewPropertyAnimator, CSS transition, animation, keyframes, requestAnimationFrame) | Properties animated (width, height, top, left, margin, padding, frame, constraints)
FAIL when:
  - Width or height animated per frame on a large subtree
  - Top or left animated with CSS instead of transform
PASS/ACCEPT when:
  - Transform and opacity used for motion
  - Layout animation limited to small subtrees
  - Short animation on a simple layout
  - Layout animation that the framework optimizes (Android LayoutTransition, SwiftUI layout animation) and profiling confirms acceptable
Runtime check: Record the animation with a frame profiler on a mid-range device. Expect the frame rate to hold near the target refresh rate without long layout passes.
Exceptions:
  - Animations of short duration on simple layouts.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-008`

## PRF-RND-009 Startup path deferred initialization
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Reduce time to first frame.
Checks:
  - Check non-essential SDKs and data loads are deferred after first render.
Mode: ai-assisted. Look in: App entry and startup code (main(), main.dart runApp, Application.onCreate, AppDelegate didFinishLaunching, index.tsx, App init, splash screen code) | Awaited initializations before the first screen (await Firebase.initializeApp, await SDK init, await remote config, await database open, initialize() calls)
FAIL when:
  - Analytics, ads or prefetch awaited before runApp or the first screen
  - Multiple network calls awaited sequentially at startup
PASS/ACCEPT when:
  - Only essential setup is awaited before first frame
  - Non-essential SDKs initialized after the first screen or in parallel
  - Initialization required before the first screen such as auth state, routing or required config
  - SDK initialization that must complete before the SDK is used, performed lazily
Exceptions:
  - Initialization required before first screen, such as auth state.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-009`

## PRF-RND-010 Over-draw and unnecessary repaint avoided
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Reduce GPU cost.
Checks:
  - Check offscreen or opacity layers and repaint boundaries are used deliberately.
Mode: ai-assisted. Look in: Flutter: Opacity widgets with large children, saveLayer effects (ClipRRect, ShaderMask, BackdropFilter), RepaintBoundary usage | Android: alpha on large ViewGroups, clipPath, setLayerType(LAYER_TYPE_HARDWARE), overdraw of stacked full-screen backgrounds | iOS: alpha on UIView with subviews, shadows without shadowPath, cornerRadius with masksToBounds on large views | Web: box-shadow and filter on large elements, will-change, transform layers
FAIL when:
  - Opacity wrapper around a large animated subtree
  - Shadows without shapePath on large views
  - Full-screen stacked backgrounds that are always drawn
PASS/ACCEPT when:
  - Opacity applied to leaf widgets or colors instead of subtrees
  - Repaint boundaries around frequently changing regions
  - Static simple screens
  - Effects applied to small elements
  - Boundaries and cached layers placed deliberately
Runtime check: Enable the overdraw or repaint debugging overlay on the screen (Flutter repaint rainbow, Android Show GPU overdraw, Xcode Core Animation debug). Expect no full-screen layers repainting while static.
Exceptions:
  - Static simple screens.
Full procedure and acceptance criteria: `qualityguard rules explain PRF-RND-010`
