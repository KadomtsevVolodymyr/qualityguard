# mem-disposal-leaks: rule instructions

Generated from the rule registry. Do not edit by hand.

## MEM-LCY-001 Controllers disposed with owner
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Prevent leaked controllers.
Checks:
  - Check text, animation, scroll and tab controllers are disposed in the owner dispose or teardown method.
Mode: ai-assisted. Look in: Flutter: **/*.dart classes with TextEditingController, AnimationController, ScrollController, TabController, PageController, FocusNode, StreamController and dispose() | Android: Kotlin/Java fields of View, Animator, RecyclerView adapters cleared in onDestroyView or onDestroy | iOS: Swift properties of Timer, CADisplayLink, UIViewPropertyAnimator and deinit or viewDidDisappear | Web: useEffect cleanup, ngOnDestroy, onUnmounted, componentWillUnmount
FAIL when:
  - Controller created in initState or onCreate with no dispose call in the matching teardown
  - dispose() present but omits one controller that is created in the same class
PASS/ACCEPT when:
  - Every created controller is disposed in the owner's teardown
  - Controllers disposed in the same order they were created or in a single cleanup list
  - Controller created and owned by a framework wrapper that disposes it
  - Controller stored in an app-lifetime singleton that is intentionally never disposed
Exceptions:
  - Controllers owned by a framework wrapper.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-001`

## MEM-LCY-002 Stream subscriptions cancelled
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Prevent callbacks on dead owners and leaks.
Checks:
  - Check stream and observer subscriptions are cancelled on teardown.
Mode: ai-assisted. Look in: Flutter: StreamSubscription fields from .listen(, cancel() in dispose | Android: Flow collection without lifecycle scope, Disposable and CompositeDisposable, LiveData observers in Fragment | iOS: AnyCancellable, sink, NotificationCenter.addObserver(forName:), KVO observe tokens | Web: subscribe( and unsubscribe, addEventListener paired with cleanup, WebSocket or observable subscriptions in components
FAIL when:
  - .listen() result not stored or not cancelled in dispose
  - Observer registered in onStart with no removal in onStop
  - Subscription created in a component with no cleanup return value
PASS/ACCEPT when:
  - Subscription cancelled in dispose or cleanup
  - Lifecycle-scoped collection that cancels with the owner
  - Subscription tied to a lifecycle-aware scope that cancels automatically (lifecycleScope, viewModelScope, takeUntil, DisposeBag)
  - Subscription on an app-lifetime singleton
Exceptions:
  - App-lifetime singletons.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-002`

## MEM-LCY-003 Timers cancelled on teardown
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Prevent timers firing after screen exit.
Checks:
  - Check periodic timers and delayed callbacks are cancelled on dispose.
Mode: ai-assisted. Look in: Timer.periodic, Timer(, Future.delayed in stateful code | Handler.postDelayed, Timer.scheduledTimer, CountDownTimer, setInterval, setTimeout, requestAnimationFrame, DispatchQueue.asyncAfter used with a stored timer reference
FAIL when:
  - Timer.periodic or setInterval started with no stored handle to cancel
  - Delayed callback calls setState or updates UI after the screen is gone
PASS/ACCEPT when:
  - Timer handle cancelled in dispose or cleanup
  - Delayed work guarded by a mounted or alive check
  - Timer scoped to a lifecycle-aware coroutine or task that is cancelled with the owner
  - Timer stored and cancelled in deinit or cleanup
Exceptions:
  - App-lifetime scheduler.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-003`

## MEM-LCY-004 Event listeners removed
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Prevent web and native listener leaks.
Checks:
  - Check addEventListener, observers and notification registrations have matching removal.
Mode: ai-assisted. Look in: Web: addEventListener, window.on, document.addEventListener, ResizeObserver, IntersectionObserver, MutationObserver | Android: registerReceiver, addOnLayoutChangeListener, addObserver on lifecycle, SensorManager.registerListener | iOS: NotificationCenter addObserver with selector, addTarget on controls, CADisplayLink | Flutter: WidgetsBinding.instance.addObserver, ChangeNotifier.addListener
FAIL when:
  - addEventListener with an inline arrow function and no removal
  - registerReceiver in onResume without unregisterReceiver in onPause or onDestroy
  - ResizeObserver or MutationObserver created and never disconnected
PASS/ACCEPT when:
  - Removal or disconnect in the teardown using the same reference
  - Listener scoped to the component lifetime by the framework
  - Listener registered on the app-lifetime document or application object by design
  - Observer removed automatically by a lifecycle-aware API
Exceptions:
  - Listeners on the document intended for app lifetime.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-004`

## MEM-LCY-005 No state update after dispose
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Prevent crashes from late async completion.
Checks:
  - Check async continuations guard against disposed or unmounted owners.
Mode: ai-assisted. Look in: Async completion in component or view model code (await, then, Future, async, Task, Promise, DispatchQueue.main.async, lifecycleScope, setState, notifyListeners, mutableState assignments) | Guards (mounted, isDisposed, isAlive, cancelled, weak self, [weak self], isFinishing, ViewModel cleared)
FAIL when:
  - setState or notifyListeners called after await with no mounted check
  - Closure captures a view or controller strongly and writes to it after the screen is closed
  - Background callback updates UI without a liveness check
PASS/ACCEPT when:
  - Mounted or alive check before each post-await state write
  - Owner cancels its work on dispose
  - Framework scope that drops completions after disposal
  - Update to a global store that is alive for the app session
Exceptions:
  - Global state holders.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-005`

## MEM-LCY-006 Context or activity not retained statically
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Avoid leaking whole screens.
Checks:
  - Check static fields, singletons and caches do not hold Activity, View or BuildContext references.
Mode: ai-assisted. Look in: Android: static or companion object fields, object singletons, Application subclass fields holding Activity, Context, View or Fragment (identifiers: companion object, static Context, static Activity, lateinit var context) | Flutter: top-level or static fields holding BuildContext, State or Widget | iOS: static or singleton properties holding UIViewController, UIView or self | Web: module-level variables holding DOM nodes or component instances
FAIL when:
  - Static field assigned from an activity or fragment context
  - Singleton holding a BuildContext or view controller
  - Cache map keyed by a view or screen object
PASS/ACCEPT when:
  - Statics hold only application context or plain data
  - UI references are weak or cleared on teardown
  - Application context or application instance in a static field
  - Weak reference to a view that is cleared when the screen exits
Exceptions:
  - Application context holders.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-006`

## MEM-LCY-007 Closures avoid retain cycles
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Prevent iOS and JS retain cycles.
Checks:
  - Check closures capturing self use weak references where owner retains the closure.
Mode: ai-assisted. Look in: Swift closures with self capture in properties (identifiers: { [weak self], { self., sink {, .sink(receiveValue:), Timer with block, URLSession completion handlers stored as properties) | JavaScript closures stored on object fields or in global registries that reference the component
FAIL when:
  - Property stores a closure that uses self without [weak self] while self stores the closure
  - Subscription or timer block captures self strongly and is never cancelled
PASS/ACCEPT when:
  - Stored closures capture weak or unowned references
  - Cycle broken by cancel or nil assignment in teardown
  - Closure captures self weakly or unowned where the owner outlives the closure
  - Closure not stored by the owner
Exceptions:
  - Short-lived closures that complete.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-007`

## MEM-LCY-008 Caches are bounded
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Avoid unbounded memory growth.
Checks:
  - Check in-memory caches have size limits or eviction.
Mode: ai-assisted. Look in: In-memory caches (identifiers: cache, Cache, memo, Map(, HashMap, LinkedHashMap, lru, LruCache, NSCache, memoize, Map<String, Image>, imageCache, ImageCache)
FAIL when:
  - Map or list used as a cache with no size bound or eviction
  - Cache entries added for every request or every item with no removal
PASS/ACCEPT when:
  - Size limit or LRU eviction configured
  - Cache cleared on logout or memory pressure
  - Fixed small map of constants
  - Platform cache with size limit set (NSCache countLimit, LruCache maxSize)
  - Cache cleared on memory warning or logout
Exceptions:
  - Fixed small constant maps.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-008`

## MEM-LCY-009 Large images decoded at display size
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Avoid out-of-memory from oversized bitmaps.
Checks:
  - Check images are downsampled or cache-sized to target dimensions.
Mode: ai-assisted. Look in: Image loading and display (identifiers: Image.network, Image.asset without cacheWidth, cacheHeight, NetworkImage, CachedNetworkImage, Glide, Coil, AsyncImage, SDWebImage, Kingfisher, UIImage(contentsOfFile:), BitmapFactory.decodeFile, <img src, background-image) | Resizing options (cacheWidth, cacheHeight, resize, downsample, inSampleSize, sizeThatFits, preferredMaxLayerWidth, srcset, sizes)
FAIL when:
  - Large camera or server image shown in a small view with no decode size
  - Full-resolution asset decoded for a list thumbnail
PASS/ACCEPT when:
  - Decode size set to display dimensions
  - Server returns sized variants used by the view
  - Full-resolution viewer screen where the full image is needed
  - Server-resized URLs matching the display size
  - Vector or SVG assets
Exceptions:
  - Full-resolution viewers.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-009`

## MEM-LCY-010 Native resources closed
medium | recommendation | fix risk low | autofix conditional | requires: none
Intent: Prevent file, socket and database handle leaks.
Checks:
  - Check files, cursors, sockets and database handles are closed in finally or use blocks.
Mode: ai-assisted. Look in: File and stream opens (identifiers: File(, FileInputStream, FileOutputStream, openRead, openWrite, BufferedReader, use {, .use(, try-with-resources, FileHandle, NSFileHandle, Sqlite, sqflite.open, Database(, Cursor, fs.open, createReadStream, WebSocket, Socket, HttpClient.close)
FAIL when:
  - Cursor or stream opened and not closed on the error path
  - Socket or file handle stored in a field and never closed in teardown
PASS/ACCEPT when:
  - Close in finally, defer, use or try-with-resources
  - Handles closed in teardown when stored
  - Resource opened in a block that closes it automatically
  - Shared database connection that lives for the app session by design
Exceptions:
  - Handles with managed lifetime.
Full procedure and acceptance criteria: `qualityguard rules explain MEM-LCY-010`
