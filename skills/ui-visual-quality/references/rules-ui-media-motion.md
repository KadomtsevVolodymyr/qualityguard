# ui-media-motion: rule instructions

Generated from the rule registry. Do not edit by hand.

## UI-MED-001 Image load failure state
medium | conditional | fix risk low | autofix none | requires: none
Intent: Show a placeholder or fallback when images fail.
Checks:
  - Inspect image widgets for error handling
  - Block images
Mode: ai-assisted. Look in: Flutter: Image.network errorBuilder, CachedNetworkImage errorWidget, FadeInImage in lib/**/*.dart | SwiftUI: AsyncImage phase switch, failure case in **/*.swift | Compose: AsyncImage error parameter, Coil or Glide error placeholders in **/*.kt | Web: img onerror, next/image fallback, picture element in **/*.tsx, **/*.html
FAIL when:
  - A remote image has no error handling, so a failed load shows a blank or broken element
  - Failed image collapses the containing row or card to zero height
PASS/ACCEPT when:
  - Each remote image has a fallback for the error state that keeps its dimensions
  - Image library with a configured error placeholder used at the call site
  - Decorative remote images listed as an exception, where a missing image has no meaning
  - Shared image wrapper that applies the fallback
Exceptions:
  - Decorative images
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-001`

## UI-MED-002 Image placeholders while loading
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Reserve space and signal loading.
Checks:
  - Check placeholder and size reservation
  - Throttle network
Mode: ai-assisted. Look in: Flutter: Image.network loadingBuilder, placeholder:, CachedNetworkImage placeholder, width and height on images in lib/**/*.dart | SwiftUI: AsyncImage phase .empty, frame modifiers on images in **/*.swift | Compose: AsyncImage placeholder, Modifier.aspectRatio in **/*.kt | Web: img width and height attributes, aspect-ratio CSS, loading=lazy in **/*.tsx, **/*.css
FAIL when:
  - A remote image has no placeholder and no reserved size, so the layout jumps when it loads
  - Loading state shows nothing where the image will appear
PASS/ACCEPT when:
  - Placeholder or skeleton shows at the final image dimensions while the image loads
  - Placeholder with a fixed aspect ratio or explicit width and height
  - Library placeholder configured at the call site
  - Cached or bundled assets listed as an exception
Exceptions:
  - Cached assets
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-002`

## UI-MED-003 Reduced motion is respected
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Honor system reduce-motion setting.
Checks:
  - Check reduce-motion checks
  - Enable setting
Mode: ai-assisted. Look in: iOS: UIAccessibility.isReduceMotionEnabled, accessibilityReduceMotion environment in **/*.swift | Android: Settings.Global ANIMATOR_DURATION_SCALE, AccessibilityManager, removeAnimations in **/*.kt, **/*.java | Flutter: MediaQuery.disableAnimationsOf, disableAnimations in lib/**/*.dart | Web: prefers-reduced-motion in **/*.css, matchMedia('(prefers-reduced-motion') in **/*.ts, **/*.tsx | Animation code: AnimationController, Animation, withAnimation, transition, animate(, @keyframes
FAIL when:
  - Large movement or looping motion has no reduce-motion branch and no framework handling
  - Reduce-motion is checked but the essential feedback is also removed
PASS/ACCEPT when:
  - Large motion is disabled or replaced when the system setting is on
  - Essential state feedback remains visible with reduce-motion on
  - Reduce-motion check that replaces movement with a fade or no animation
  - Platform default transitions that already respect the system setting
  - Minimal animation apps listed as an exception, when no large motion is present
Runtime check: Enable Reduce Motion (iOS) or remove animations (Android) or prefers-reduced-motion (web), then open each screen with large motion and confirm the movement is replaced or removed while state changes stay visible.
Exceptions:
  - Minimal animation apps
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-003`

## UI-MED-004 Autoplay media is controllable
medium | conditional | fix risk low | autofix none | requires: none
Intent: Provide pause for moving or sounding content.
Checks:
  - Find autoplay
  - Check controls
Mode: ai-assisted. Look in: Video and audio: autoplay, autoPlay, loop, muted, setAutoPlay, play() called in initState, onAppear, viewDidAppear, LaunchedEffect in **/*.dart, **/*.swift, **/*.kt, **/*.tsx | Players: VideoPlayerController, AVPlayer, ExoPlayer, <video autoplay>, <audio autoplay> | Carousels and marquee: setInterval, Timer.periodic, auto-advance, marquee in **/*.tsx, **/*.dart
FAIL when:
  - Moving or looping content runs longer than five seconds with no pause, stop or hide control
  - Audio starts automatically with no user action and no mute or stop control
PASS/ACCEPT when:
  - Moving content has a pause, stop or hide control and does not start audio on its own
  - Autoplay content that is under five seconds or essential to the activity
  - Muted autoplay with a visible pause or stop control
  - User-initiated playback
Exceptions:
  - Short loops under five seconds
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-004`

## UI-MED-005 Animation does not block interaction
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Keep taps responsive during transitions.
Checks:
  - Check blocking animations
  - Test taps
Mode: runtime. Look in: Transitions: PageRouteBuilder, Hero, AnimatedSwitcher, Navigator push transitions in lib/**/*.dart | SwiftUI: withAnimation, matchedGeometryEffect, transitions in **/*.swift | Android: AnimatorSet, ViewPropertyAnimator, ObjectAnimator with setListener, Compose AnimatedVisibility in **/*.kt | Web: transitionend listeners, animation-fill-mode, pointer-events:none on animating containers in **/*.css, **/*.tsx
FAIL when:
  - Taps are ignored for the full length of a transition with no visible reason
  - An input lock is not released when an animation is cancelled or errors
PASS/ACCEPT when:
  - Users can tap and interact during transitions, and no input is dropped
  - Short platform-default transitions that do not block input
  - Input locks that are released on completion, cancellation and error
  - Transitions shorter than about 300 ms
Runtime check: Trigger each long transition, tap a button in the destination and in the origin during the animation, and confirm the tap is handled. Also cancel a transition mid-way where possible and confirm input is released.
Exceptions:
  - Short transitions
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-005`

## UI-MED-006 No flashing content
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid seizure risk from rapid flashes.
Checks:
  - Inspect animations
  - Check flash frequency
Mode: ai-assisted. Look in: Flashing or strobe effects: repeat animations with alternating colours, AnimationController repeat(reverse: true) on colour or opacity in **/*.dart, **/*.swift, **/*.kt | Web: @keyframes with colour or opacity alternation and animation-iteration-count:infinite in **/*.css | Video content: user-supplied video (cannot be verified statically)
FAIL when:
  - Code alternates a large area between high-contrast or saturated red and another state faster than three times per second
  - Infinite repeating flash with no way to stop it
PASS/ACCEPT when:
  - No animation in the reviewed code alternates a large area more than three times per second or uses saturated red flashes
  - Slow fades or pulses of at most three cycles per second
  - Animations that change position or size but not brightness or saturated red
  - Content with no flashing elements, as listed in the exception
Exceptions:
  - Content with no flashing elements
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-006`

## UI-MED-008 Video has captions where speech exists
medium | conditional | fix risk high | autofix none | requires: none
Intent: Provide captions or transcript.
Checks:
  - Check caption tracks
  - Check toggle
Mode: ai-assisted. Look in: Web: <video> with <track kind="captions"> or kind="subtitles" in **/*.tsx, **/*.html, **/*.vue | Flutter: video_player, chewie subtitle options in lib/**/*.dart | iOS: AVPlayerViewController, AVMediaSelectionGroup legible tracks in **/*.swift | Android: ExoPlayer text tracks, subtitle view, MediaController in **/*.kt
FAIL when:
  - A video with speech has no caption track, subtitle file or transcript
  - Captions exist but no control exposes them
PASS/ACCEPT when:
  - Each speech video has captions or a transcript and a reachable toggle
  - Caption tracks delivered with the video and toggled by the player controls
  - Visible transcript that covers the speech
  - Muted videos with no speech, listed as an exception
Exceptions:
  - Muted videos
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-008`

## UI-MED-009 Large images are scaled for display
low | recommendation | fix risk low | autofix conditional | requires: none
Intent: Avoid heavy decoding that stalls UI.
Checks:
  - Check cache width
  - Profile scrolling
Mode: ai-assisted. Look in: Flutter: Image.network cacheWidth, cacheHeight, ResizeImage, CachedNetworkImage memCacheWidth in lib/**/*.dart | SwiftUI: AsyncImage with downscaling, thumbnail generation in **/*.swift | Compose: Coil size(), Glide override(width, height) in **/*.kt | Web: img sizes and srcset, next/image width and height in **/*.tsx
FAIL when:
  - Full-resolution originals are decoded for small thumbnails in a scrolling list
  - No size limit or resize is configured for large remote images in a list
PASS/ACCEPT when:
  - Images are decoded or requested near their display size
  - Library resizing configured with the display size
  - Server-side thumbnails in the requested size
  - Zoomable viewers that intentionally load full resolution (listed exception)
Exceptions:
  - Zoomable viewers
Full procedure and acceptance criteria: `qualityguard rules explain UI-MED-009`

## CST-IMG-001 Images are resized or compressed before upload
low | recommendation | fix risk low | autofix none | requires: fileUpload
Intent: Uploading full-resolution camera images wastes mobile data, upload time and storage, and slows the user's flow.
Checks:
  - Find image picker and camera upload calls
  - Check the picker requests a maximum dimension or quality, or the code resizes before upload
  - Check uploads over a size threshold are rejected or compressed with a message
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: ImagePicker, pickImage, imageQuality, maxWidth, PHPickerViewController, ActivityResultContracts.GetContent, compressFormat, input type=file, capture=
FAIL when:
  - Profile photo picker uploads 12 MP originals of several megabytes with no maximum dimension
  - Upload of a 50 MB file is attempted with no size check and fails after the full transfer
PASS/ACCEPT when:
  - Uploads are bounded in size and oversized files are handled clearly
  - Picker quality limit
  - Server-side resize with client size check
Exceptions:
  - Apps that must upload originals, such as document scanners, with a documented reason and a size warning
Full procedure and acceptance criteria: `qualityguard rules explain CST-IMG-001`
