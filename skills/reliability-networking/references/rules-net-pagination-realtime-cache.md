# net-pagination-realtime-cache: rule instructions

Generated from the rule registry. Do not edit by hand.

## NET-PAG-001 Large lists are paginated
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid downloading unbounded collections.
Checks:
  - Check list endpoints are requested with page size or cursor.
Mode: ai-assisted. Look in: Screens, view models and repositories that fetch lists (identifiers: fetchAll, getAll, list(, findAll, loadMore, hasNext, nextPage, limit:, per_page, pageSize, page=) | Loops that accumulate pages (while, do-while, for await, reduce, Future.wait over pages)
FAIL when:
  - List GET has no limit or cursor and the screen renders all items
  - Loop fetches every page before the first render on an unbounded collection
PASS/ACCEPT when:
  - List requests carry page size and load more on scroll or user action
  - Bounded reference data fetched once and cached
  - Server-enforced default page size documented in the API
  - Small bounded reference lists such as countries or enum values
  - Explicit full export or sync job that runs in the background
Exceptions:
  - Small bounded reference data.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-001`

## NET-PAG-002 Cursor tokens preferred for mutable feeds
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid duplicates and gaps when data changes during paging.
Checks:
  - Check feeds that change frequently use cursor or keyset pagination.
Mode: ai-assisted. Look in: Feed and timeline repositories (identifiers: feed, timeline, activity, messages, notifications, posts, offset, page=, cursor, after, next_token, keyset)
FAIL when:
  - Mutable feed paged with page number or offset while the API offers cursor or next token
  - Client builds offsets itself from item count on a live feed
PASS/ACCEPT when:
  - Feed paged with server cursor, next token or keyset parameter
  - Offset paging used only on static data
  - Static catalogs or archives that do not change while paging
  - Server exposes only offset paging for the feed
Exceptions:
  - Static datasets.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-002`

## NET-PAG-003 Pagination end state handled
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Stop requesting after the last page.
Checks:
  - Check the client detects the last page and stops fetching.
Mode: ai-assisted. Look in: Pagination controllers and repositories (identifiers: hasMore, hasNext, nextCursor, next_cursor, next_page, total, totalPages, last_page, isLastPage, endOfList, isLoading)
FAIL when:
  - Next page requested after hasMore is false or cursor is null
  - Fetch continues after empty page with no stop condition
  - Same cursor requested repeatedly
PASS/ACCEPT when:
  - Next page request gated on end-of-list state
  - Stop after empty page or repeated cursor
  - API without total markers where an empty page ends the list and the client stops after one empty response
  - Gating in a shared paginator that the call site uses
Exceptions:
  - APIs without total markers, using empty page detection.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-003`

## NET-PAG-004 Pagination errors recoverable
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Allow retry of a failed next page without losing loaded items.
Checks:
  - Check a failed page load keeps existing items and offers retry.
Mode: ai-assisted. Look in: Load-more handlers (identifiers: onEndReached, loadMore, onLoadMore, infiniteScroll, IntersectionObserver, ScrollController, PagingController, LazyColumn, paging3, UICollectionView prefetch) | Error states of list view models (identifiers: error, failure, hasError, retry, loadError)
FAIL when:
  - Error from next page replaces the whole list with an error screen
  - No retry path after a failed next page
PASS/ACCEPT when:
  - Loaded items remain visible and an inline retry reloads the failed page
  - Append error is a separate state from initial load error
  - Paging library that keeps loaded items and exposes a separate append-error state with retry (Paging 3 LoadState, PagingDataAdapter retry)
  - Inline footer error with retry button
Runtime check: Make the second page request fail (proxy returns 500 or airplane mode after the first page). Loaded rows stay on screen and a retry control loads the next page.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-004`

## NET-PAG-005 Duplicate page items de-duplicated
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Prevent repeated rows when pages overlap.
Checks:
  - Check merging pages de-duplicates by stable identifier.
Mode: ai-assisted. Look in: Code that merges page results into list state (identifiers: addAll, append, concat, push(...), spread into array, insertAll, merge, distinct, Set, Map by id)
FAIL when:
  - New page appended with no id check while pages can overlap
  - Duplicate ids present in list state after two pages load
PASS/ACCEPT when:
  - Merge keyed by id or uses an upsert
  - Duplicates removed before render
  - Server guarantees non-overlapping pages with keyset cursors
  - Merge keyed by stable id in a store or database upsert
Exceptions:
  - Lists where duplicates are meaningful.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-005`

## NET-PAG-006 Pull-to-refresh resets pagination state
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid stale cursors after refresh.
Checks:
  - Check refresh resets cursor and merges or replaces items consistently.
Mode: ai-assisted. Look in: Pull-to-refresh handlers (identifiers: RefreshIndicator, onRefresh, SwipeRefreshLayout, refreshable, UIRefreshControl, pullToRefresh, refetch, invalidateQueries)
FAIL when:
  - Refresh requests page one but keeps the old cursor for the next load
  - Refreshed first page merged with old items, producing duplicates or stale rows
PASS/ACCEPT when:
  - Cursor reset then list replaced on refresh
  - Refresh invalidates the paging cache
  - Refresh that invalidates a paging cache and reloads from the first page
  - Append-only logs where refresh only prepends new items
Exceptions:
  - Append-only logs.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-006`

## NET-PAG-007 WebSocket reconnect with backoff
high | conditional | fix risk moderate | autofix none | requires: websockets
Intent: Recover realtime connections without storms.
Checks:
  - Check socket reconnect uses exponential backoff with jitter and a cap.
Mode: runtime. Look in: Socket client code (identifiers: WebSocket, socket.io, io(, web_socket_channel, WebSocketChannel, URLSessionWebSocketTask, OkHttp WebSocket, EventSource, onClose, onDone, onError, reconnect)
FAIL when:
  - Reconnect fires immediately or on a fixed short interval in a loop
  - No maximum delay or attempt limit
  - Intentional close triggers reconnect
PASS/ACCEPT when:
  - Exponential delay with jitter and cap
  - Reconnect stops on logout or dispose
  - Library reconnection with exponential backoff, jitter and maximum delay configured
  - Short-lived socket that is not meant to reconnect
Runtime check: Stop the socket server repeatedly and log reconnect timestamps. Intervals should grow with jitter up to a cap. After logout or screen dispose, no reconnect should occur.
Exceptions:
  - Short-lived sockets not meant to reconnect.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-007`

## NET-PAG-008 WebSocket heartbeat and dead-link detection
medium | recommendation | fix risk low | autofix none | requires: websockets
Intent: Detect half-open connections.
Checks:
  - Check ping or application heartbeat with timeout triggers reconnect.
Mode: runtime. Look in: Socket setup (identifiers: pingInterval, pingTimeout, heartbeat, keepAlive, ping, pong, PING, setPingInterval, idleTimeout, lastMessageAt)
FAIL when:
  - No ping, no pong check and no inactivity timeout
  - Dead connection stays open with no detection path
PASS/ACCEPT when:
  - Heartbeat with timeout that forces reconnect
  - Inactivity timer reset on each received message
  - Library-level keepalive with ping interval and timeout configured
  - Server sends traffic on a guaranteed schedule and the client has a timeout on silence
Runtime check: Drop network traffic to the socket without closing TCP (proxy or firewall rule). The client should detect the dead link within the configured timeout and reconnect.
Exceptions:
  - Servers sending guaranteed frequent traffic.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-008`

## NET-PAG-009 Resubscribe and resync after reconnect
medium | recommendation | fix risk low | autofix none | requires: websockets
Intent: Avoid missed events during disconnects.
Checks:
  - Check subscriptions are restored and missed state fetched via last event ID or refetch.
Mode: ai-assisted. Look in: Socket open or reconnect handlers (identifiers: onOpen, onConnect, onReconnect, subscribe, resubscribe, lastEventId, last_id, since, sequence, version) | Data refetch calls made after connect
FAIL when:
  - Subscriptions are not restored after reconnect
  - Missed updates are never fetched and the UI stays stale
PASS/ACCEPT when:
  - Subscriptions re-sent on connect
  - Replay from last id or refetch after reconnect
  - Library that restores rooms or subscriptions on reconnect and the app refetches on connect
  - Presence-only ephemeral events where missed events are acceptable
Runtime check: Disconnect the client, change server data, reconnect. The UI should show the changed data and receive subsequent events.
Exceptions:
  - Ephemeral presence-only events.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-009`

## NET-PAG-010 Cache has expiry or revalidation
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Prevent indefinitely stale data.
Checks:
  - Check cached responses use TTL, ETag or revalidation.
Mode: ai-assisted. Look in: HTTP cache and data cache setup (identifiers: Cache-Control, max-age, ETag, If-None-Match, Last-Modified, URLCache, CacheInterceptor, dio_cache, OkHttp Cache, staleTime, cacheTime, SWR, fetchPolicy, cache-first, stale) | Local cache stores with timestamps (Hive, Room, Core Data, IndexedDB)
FAIL when:
  - Cached responses stored with no expiry and never invalidated
  - Cache-first policy with no staleness limit on mutable data
PASS/ACCEPT when:
  - TTL or staleTime defined per resource
  - ETag or Last-Modified revalidation on use
  - Content-addressed or versioned URLs that never change (immutable assets)
  - Explicit offline snapshot that shows a sync status to the user
Exceptions:
  - Immutable content-addressed assets.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-010`

## NET-PAG-011 Stale data indicated or refreshed on resume
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid showing outdated data after backgrounding.
Checks:
  - Check data is revalidated or marked stale after app resume past a threshold.
Mode: ai-assisted. Look in: App lifecycle hooks (identifiers: AppLifecycleState.resumed, didChangeAppLifecycleState, didBecomeActive, applicationWillEnterForeground, onResume, ProcessLifecycleOwner, AppState.addEventListener, visibilitychange, refetchOnWindowFocus, focus)
FAIL when:
  - Data screens show long-lived cache with no resume or focus revalidation
  - Background-to-foreground transition keeps old values with no indicator
PASS/ACCEPT when:
  - Resume or focus triggers refetch or staleness marking
  - Sync status displayed when data is served from cache
  - Realtime channel that resyncs on resume
  - Offline-first app that shows an explicit sync status indicator
Exceptions:
  - Offline-first apps showing sync status.
Full procedure and acceptance criteria: `qualityguard rules explain NET-PAG-011`

## CST-POL-001 Foreground polling pauses when the screen or app is not visible
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Polling that continues while the screen is hidden or the tab is in the background wastes battery, data and server capacity.
Checks:
  - Find timers, intervals and recursive timeouts that call the network on a schedule
  - Check each is cancelled on screen dispose, route change or visibility hidden
  - Check the interval is not shorter than the data needs and backs off on repeated empty results
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,jsx,vue}" | Identifiers: Timer.periodic, setInterval, Timer.scheduleRepeating, Timer(, refetchInterval, Observable.interval, visibilitychange, AppLifecycleState
FAIL when:
  - Dashboard polls every 2 seconds and keeps polling after the user navigates away
  - Background tab keeps calling an endpoint every 5 seconds through setInterval with no visibility check
PASS/ACCEPT when:
  - Polling runs only while visible at an interval matched to the data
  - Interval cancelled on dispose
  - Realtime subscription instead of polling
Exceptions:
  - Polling required for live data with a documented interval and a visibility guard
Full procedure and acceptance criteria: `qualityguard rules explain CST-POL-001`

## CST-REQ-001 Screen data is not refetched on every rebuild or focus change
low | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Triggering a network request from a build method or an unstable effect repeats the same call dozens of times per minute.
Checks:
  - Find network calls placed in build, render, initState-equivalents that rerun, or effects without stable dependencies
  - Check the same request is not repeated on each rebuild with identical parameters
  - Check focus or resume handlers do not refetch unchanged data without a freshness rule
Mode: ai-assisted. Look in: "**/*.{dart,tsx,jsx,vue,svelte,swift,kt}" | Identifiers: FutureBuilder(future: fetch, useEffect without deps, watch(, onResume, didChangeDependencies, ObserveAsState, LaunchedEffect
FAIL when:
  - FutureBuilder is created inside build, so every parent rebuild re-sends the same profile request
  - useEffect without dependencies calls the list endpoint on every render
PASS/ACCEPT when:
  - Requests run once per key and freshness window
  - Request stored in state keyed by id
  - Cache with freshness rule
Exceptions:
  - Requests that intentionally refresh on each visit with a documented reason
Full procedure and acceptance criteria: `qualityguard rules explain CST-REQ-001`
