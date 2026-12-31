export type ArticleCategory = "Core Web Vitals" | "Loading" | "Main thread" | "Resources";

/** Date the articles were first published, ISO 8601 */
export const articlesPublished = "2026-12-31";

export const articleCategories: ArticleCategory[] = ["Core Web Vitals", "Loading", "Main thread", "Resources"];

export interface Thresholds {
  good: string;
  poor: string;
  /** Where the numbers come from, shown under the threshold bar */
  source: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export interface Article {
  slug: string;
  /** Abbreviation or short name, used in lists and the footer */
  short: string;
  title: string;
  category: ArticleCategory;
  /** Meta description, around 150 characters */
  description: string;
  lead: string;
  thresholds?: Thresholds;
  sections: ArticleSection[];
  related: string[];
}

/*
  Inline `code` in paragraphs and list items is rendered as <code>.
  Thresholds follow web.dev for Core Web Vitals and Lighthouse for lab metrics.
  "In PerfAnalyzer" sections describe only what the app computes today
  (see lib/web-vitals.ts, lib/performance-utils.ts and lib/diagnostics.ts).
*/
export const articles: Article[] = [
  {
    slug: "largest-contentful-paint",
    short: "LCP",
    title: "Largest Contentful Paint (LCP)",
    category: "Core Web Vitals",
    description:
      "What Largest Contentful Paint measures, the 2.5 s threshold, how to find the LCP element in a DevTools profile and how to make it faster.",
    lead: "LCP marks the moment the largest image or text block in the viewport finishes rendering. It is the Core Web Vital that answers the question users actually ask: has the main content shown up yet?",
    thresholds: { good: "2.5 s", poor: "4.0 s", source: "web.dev, 75th percentile of page loads" },
    sections: [
      {
        heading: "What counts as the largest element",
        paragraphs: [
          "The browser reports a new LCP candidate every time a larger element is painted, and stops as soon as the user scrolls, clicks or presses a key. The last candidate before that is the LCP.",
        ],
        list: [
          "`<img>` elements, including the first frame of animated images",
          "`<image>` elements inside an `<svg>`",
          "The poster image of a `<video>`, or its first frame",
          "Elements with a `background-image` loaded through `url()`",
          "Block-level elements that contain text nodes",
        ],
      },
      {
        heading: "The four parts of LCP",
        paragraphs: [
          "Breaking LCP into parts tells you where the time goes. Time to First Byte is the server and network. Resource load delay is the gap between the first byte and the moment the browser starts fetching the LCP resource. Resource load duration is the download itself. Element render delay is the time between the download finishing and the element being painted, often spent waiting on render-blocking CSS or JavaScript.",
          "On a healthy page most of the time sits in TTFB and the download. A long load delay usually means the browser discovered the image late, for example because it is injected by JavaScript or set as a CSS background.",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel with the reload button",
          "Open the Timings track and look for the `LCP` marker",
          "Click the marker to see the element it points to and the time relative to navigation start",
          "Follow the matching request in the Network track to see when the resource was discovered and downloaded",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Make the LCP image discoverable in the HTML instead of injecting it with JavaScript",
          'Add `fetchpriority="high"` to the LCP image, and never `loading="lazy"`',
          'Preload it with `<link rel="preload" as="image">` when it is only referenced from CSS',
          "Serve modern formats like AVIF or WebP at the size the layout needs",
          "Reduce TTFB with caching and a CDN, and remove render-blocking CSS and scripts",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer reads LCP from the last `largestContentfulPaint::Candidate` event in the trace and rates it against these thresholds. When the LCP element is an image, the Issues tab names the file, when its request started and how long it took to download, and the Optimize tab gives the preload tag for it. LCP carries the most weight in the score: 20 points when poor, 10 when it needs improvement.",
        ],
      },
    ],
    related: ["first-contentful-paint", "time-to-first-byte", "speed-index"],
  },
  {
    slug: "interaction-to-next-paint",
    short: "INP",
    title: "Interaction to Next Paint (INP)",
    category: "Core Web Vitals",
    description:
      "How Interaction to Next Paint measures responsiveness, why it replaced FID, the 200 ms threshold and how to fix slow interactions.",
    lead: "INP measures how long the page takes to show visual feedback after a click, tap or key press. It replaced First Input Delay as a Core Web Vital in March 2024 because it looks at every interaction, not only the first one.",
    thresholds: { good: "200 ms", poor: "500 ms", source: "web.dev, 75th percentile of page visits" },
    sections: [
      {
        heading: "What it measures",
        paragraphs: [
          "For each interaction the browser measures the time from the input to the next frame painted. INP reports one of the slowest interactions of the whole visit. On pages with many interactions, one outlier is ignored for every 50 interactions, so a single unlucky click does not define the score.",
          "Hovering and scrolling are not interactions for INP. Clicks, taps and keyboard input are.",
        ],
      },
      {
        heading: "The three phases of an interaction",
        list: [
          "Input delay: the time the event waits because the main thread is busy with something else",
          "Processing time: the time spent running your event handlers",
          "Presentation delay: the time to recalculate styles, lay out, paint and show the next frame",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Start a recording in the Performance panel without reloading, then use the page as a user would",
          "Open the Interactions track to see each interaction and its duration",
          "Select a long interaction to see its input delay, processing and presentation phases",
          "Look at the Main track under the interaction for the long tasks that caused it",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Break long tasks into smaller ones and yield to the main thread with `scheduler.yield()` or `setTimeout`",
          "Do the minimum in the event handler to update the UI, then defer the rest",
          "Avoid reading layout right after writing styles, which forces synchronous layout",
          "Keep the DOM small so style and layout work stays cheap",
          "Move heavy work such as WASM compilation and parsing off the main thread with a Web Worker",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer measures INP from the `EventTiming` events of the clicks, taps and key presses in the recording, keeps the longest event of each interaction and ignores one outlier per 50 interactions, like Chrome does. A recording without interactions shows INP as not measured, so click and type while you record. The Issues tab lists the slowest interactions, and the long tasks around them are in the Total Blocking Time finding.",
        ],
      },
    ],
    related: ["total-blocking-time", "long-tasks", "wasm-compile-time"],
  },
  {
    slug: "cumulative-layout-shift",
    short: "CLS",
    title: "Cumulative Layout Shift (CLS)",
    category: "Core Web Vitals",
    description:
      "How Cumulative Layout Shift scores unexpected movement, the 0.1 threshold, how to find layout shifts in DevTools and how to prevent them.",
    lead: "CLS measures how much visible content moves unexpectedly while the page is open. It is the metric behind the button that jumps away just as you tap it.",
    thresholds: { good: "0.1", poor: "0.25", source: "web.dev, 75th percentile of page visits" },
    sections: [
      {
        heading: "How the score is calculated",
        paragraphs: [
          "Each layout shift gets a score equal to its impact fraction, the share of the viewport affected, multiplied by its distance fraction, how far the elements moved relative to the viewport. Shifts that happen within 500 ms of a user input are expected and do not count.",
          "Shifts are grouped into session windows: a window keeps growing while shifts happen less than one second apart, up to five seconds. CLS is the score of the worst window, not the sum of the whole visit.",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel",
          "Open the Layout shifts track to see each shift and its cluster",
          "Select a shift to see its score and the elements that moved",
          "Check the Network track at the same moment for the late image, font or embed that caused it",
        ],
      },
      {
        heading: "Common causes",
        list: [
          "Images and videos without `width` and `height` attributes or `aspect-ratio`",
          "Ads, embeds and iframes inserted without reserved space",
          "Content injected above what the user is reading, like banners",
          "Web fonts that swap in with different metrics than the fallback",
          "Animations of `top`, `left`, `width` or `height` instead of `transform`",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Always set dimensions or `aspect-ratio` on media and reserve space for slots that load later",
          "Insert new content below the viewport or in response to a user action",
          "Match fallback font metrics with `size-adjust` and `ascent-override`, or preload the font",
          "Animate with `transform` and `opacity`",
          "Make pages eligible for the back/forward cache so return visits do not shift at all",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer adds up the `LayoutShift` events in the trace, skipping shifts within 500 ms of input, and groups them into session windows (gaps under 1 s, at most 5 s long). CLS is the worst window. The Issues tab lists the shifts of that window with their time and score, so you can find the element that moved in the DevTools Layout Shifts track.",
        ],
      },
    ],
    related: ["largest-contentful-paint", "first-contentful-paint", "glb-model-weight"],
  },
  {
    slug: "time-to-first-byte",
    short: "TTFB",
    title: "Time to First Byte (TTFB)",
    category: "Loading",
    description:
      "What Time to First Byte includes, from redirects to server processing, the 0.8 s guideline and how to read it in a DevTools profile.",
    lead: "TTFB is the time from the start of navigation until the first byte of the HTML response arrives. Every other loading metric waits for it, so a slow TTFB pushes FCP and LCP back by the same amount.",
    thresholds: { good: "0.8 s", poor: "1.8 s", source: "web.dev guideline" },
    sections: [
      {
        heading: "What it includes",
        list: [
          "Redirects before the final URL",
          "Service worker startup, when one controls the page",
          "DNS lookup, TCP connection and TLS negotiation",
          "The request itself and the server time until it starts responding",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel",
          "Find the document request at the top of the Network track",
          "Select it to see the waiting time for the server response",
          "In the Network panel the Timing tab of the same request splits out DNS, connection, TLS and waiting",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Serve HTML from a CDN or edge cache close to users",
          "Remove redirect chains, especially across origins",
          "Cache rendered pages and expensive data on the server",
          "Use HTTP/2 or HTTP/3 so connection setup costs fewer round trips",
          "Send `103 Early Hints` so the browser can start fetching critical resources while the server works",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer measures TTFB from navigation start to the response headers of the main document, so the recording has to include the page load (use Record and reload). The Domains chart shows the average response time per domain and the Protocols tab compares HTTP/1.1, HTTP/2 and HTTP/3, which helps when one origin is slowing everything down.",
        ],
      },
    ],
    related: ["first-contentful-paint", "http-protocols", "largest-contentful-paint"],
  },
  {
    slug: "first-contentful-paint",
    short: "FCP",
    title: "First Contentful Paint (FCP)",
    category: "Loading",
    description:
      "What First Contentful Paint measures, the 1.8 s threshold, where to find it in a Chrome profile and how to remove render-blocking work.",
    lead: "FCP is the moment the browser paints the first piece of content from the DOM: text, an image, an SVG or a non-white canvas. It tells users that the page is actually loading.",
    thresholds: { good: "1.8 s", poor: "3.0 s", source: "web.dev, 75th percentile of page loads" },
    sections: [
      {
        heading: "What it measures",
        paragraphs: [
          "FCP is measured from navigation start. Background colours and empty boxes do not count, and text only counts once its font is ready or a fallback is shown. FCP is usually well before LCP, and a big gap between the two means the main content arrives late.",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel",
          "Look for the `FCP` marker in the Timings track",
          "Everything in the Main and Network tracks before that marker delayed the first paint",
          "In the exported JSON the event is named `firstContentfulPaint`",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Reduce TTFB first, since FCP cannot happen before the HTML arrives",
          "Inline the CSS needed for the first screen and load the rest without blocking",
          'Add `defer` or `type="module"` to scripts that do not need to run before paint',
          "Use `font-display: swap` or `optional` so text is not hidden while fonts load",
          "Preconnect to origins that serve critical resources",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer reads FCP from the `firstContentfulPaint` event. When it is slow, the Issues tab lists the requests Chrome marked as render-blocking, with their duration and size, because those are the usual reason the first paint waits.",
        ],
      },
    ],
    related: ["time-to-first-byte", "largest-contentful-paint", "dom-content-loaded"],
  },
  {
    slug: "speed-index",
    short: "Speed Index",
    title: "Speed Index (SI) explained",
    category: "Loading",
    description:
      "How Speed Index scores visual progress during load, the Lighthouse thresholds and how to make a page look complete sooner.",
    lead: "Speed Index measures how quickly the visible part of the page fills in during load. Two pages with the same LCP can feel very different, and Speed Index captures that difference.",
    thresholds: { good: "3.4 s", poor: "5.8 s", source: "Lighthouse, mobile" },
    sections: [
      {
        heading: "How it is calculated",
        paragraphs: [
          "Lighthouse records frames of the page while it loads and computes, for each moment, how visually complete the viewport is compared with the final frame. Speed Index is the area above that progress curve: the longer the screen stays incomplete, the higher the number.",
          "A page that paints most of its content early and finishes small details later scores better than one that stays blank and then appears all at once.",
        ],
      },
      {
        heading: "Find it",
        list: [
          "Run Lighthouse from the DevTools Lighthouse panel to get the Speed Index value",
          "In the Performance panel enable Screenshots before recording to see the same visual progress as a filmstrip",
          "Compare the filmstrip with the Network track to see which resources the blank frames were waiting for",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Everything that improves FCP and LCP improves Speed Index",
          "Render the first screen on the server instead of building it in JavaScript",
          "Avoid full-screen loaders and splash screens that hide content that is already available",
          "Defer below-the-fold images and heavy assets like 3D models until after the first screen",
        ],
      },
    ],
    related: ["first-contentful-paint", "largest-contentful-paint", "glb-model-weight"],
  },
  {
    slug: "dom-content-loaded",
    short: "DCL",
    title: "DOMContentLoaded (DCL)",
    category: "Loading",
    description:
      "What the DOMContentLoaded event waits for, how scripts and stylesheets delay it and how to read the DCL marker in a performance profile.",
    lead: "DOMContentLoaded fires when the HTML has been parsed and every deferred script has run. It is not a user-centric metric, but it shows how long parsing and synchronous JavaScript hold the page back.",
    sections: [
      {
        heading: "What it waits for",
        list: [
          "Parsing of the whole HTML document",
          "Classic scripts without `async` or `defer`, which block the parser while they download and run",
          "Scripts with `defer` and module scripts, which run just before the event",
          "Stylesheets indirectly: a script after a stylesheet waits for that stylesheet before it runs",
        ],
        paragraphs: ["It does not wait for images, iframes or `async` scripts."],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel",
          "Look for the `DCL` marker in the Timings track",
          "The Main track before it shows HTML parsing and script evaluation",
          "In the exported JSON the event is named `domContentLoadedEventEnd` or `DOMContentLoaded` depending on the Chrome version",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Mark scripts `defer`, or `async` when order does not matter",
          "Split large bundles so less JavaScript runs before the event",
          "Move inline scripts that do heavy work to after load or to a worker",
          "Stream the HTML so parsing starts before the whole document is generated",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer marks DOMContentLoaded on the activity timeline and network waterfall alongside FCP, LCP and Load, so you can see immediately whether parser-blocking scripts delayed the first paint. Open the Resources tab to see which scripts spent the most time on the main thread before the page settled.",
        ],
      },
    ],
    related: ["load-event", "first-contentful-paint", "long-tasks"],
  },
  {
    slug: "load-event",
    short: "Load",
    title: "Load event (window.onload)",
    category: "Loading",
    description:
      "What the window load event means, why it is a poor proxy for user experience and how heavy assets like WASM and GLB files push it back.",
    lead: "The load event fires when the document and all its dependent resources have finished loading: stylesheets, scripts, images and iframes. It is the end of the page load in the technical sense.",
    sections: [
      {
        heading: "Why it is not enough",
        paragraphs: [
          "Users judge a page by when content appears and when it responds, not by when the last image finished. A page can have a late load event and feel fast, or an early one and still be busy. Use it as a technical boundary next to FCP, LCP and INP, not instead of them.",
          "It still matters for one thing: work scheduled after `load`, like analytics or lazy features, starts only once it fires.",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record a page load in the Performance panel",
          "Look for the `L` marker in the Timings track",
          "Requests still in flight right before it are the ones keeping it back",
          "In the exported JSON the event is named `loadEventEnd` or `MarkLoad`",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          'Lazy-load below-the-fold images and iframes with `loading="lazy"`',
          "Load large WASM modules and 3D models after the first interaction or when they become visible",
          "Remove third-party scripts that the page does not need",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "The activity timeline and the network waterfall mark DOMContentLoaded and Load, so you can see which requests finished before and after them. Requests longer than one second take 1 point each off the score, up to 10 points.",
        ],
      },
    ],
    related: ["dom-content-loaded", "network-requests", "glb-model-weight"],
  },
  {
    slug: "total-blocking-time",
    short: "TBT",
    title: "Total Blocking Time (TBT)",
    category: "Main thread",
    description:
      "How Total Blocking Time adds up long tasks between FCP and Time to Interactive, the 200 ms threshold and how it relates to INP.",
    lead: "TBT is the lab metric for responsiveness during load. It adds up how long the main thread was blocked badly enough to delay input, between First Contentful Paint and Time to Interactive.",
    thresholds: { good: "200 ms", poor: "600 ms", source: "Lighthouse, mobile" },
    sections: [
      {
        heading: "How it is calculated",
        paragraphs: [
          "Any task longer than 50 ms is a long task. For each one, only the part beyond 50 ms counts as blocking time. Three tasks of 250 ms, 90 ms and 35 ms give a TBT of 200 + 40 + 0 = 240 ms.",
          "Because it only needs a lab recording, TBT is the usual way to catch problems that later show up in the field as a poor INP.",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Run Lighthouse in DevTools to get the TBT value",
          "In the Performance panel long tasks have a red triangle and red stripes on the part beyond 50 ms",
          "Use the Bottom-up tab on a long task to see which functions took the time",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Ship less JavaScript and remove unused code",
          "Split long tasks and yield to the main thread between chunks",
          "Compile WASM with `WebAssembly.instantiateStreaming()` and run heavy modules in a worker",
          "Delay third-party scripts until after the page is interactive",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer finds the page's main thread (the busiest `CrRendererMain`), takes every task longer than 50 ms and adds up the part beyond 50 ms from the first paint to the end of the recording. That is close to Lighthouse, which stops at Time to Interactive, so numbers from long recordings can be higher. The Issues tab lists the longest tasks with the script that ran inside each one.",
        ],
      },
    ],
    related: ["long-tasks", "interaction-to-next-paint", "wasm-compile-time"],
  },
  {
    slug: "long-tasks",
    short: "Long tasks",
    title: "Long tasks on the main thread",
    category: "Main thread",
    description:
      "What a long task is, why 50 ms is the limit, how to spot long tasks in the Performance panel and the patterns for breaking them up.",
    lead: "A long task is any piece of work that keeps the main thread busy for more than 50 ms. While it runs the browser cannot respond to input or paint a new frame.",
    thresholds: {
      good: "50 ms",
      poor: "200 ms",
      source: "50 ms is the long task definition; 200 ms matches the INP limit",
    },
    sections: [
      {
        heading: "Why 50 ms",
        paragraphs: [
          "To feel instant, a response should appear within about 100 ms of the input. If the main thread only ever runs tasks of 50 ms or less, any input waits at most 50 ms before it is handled, which leaves the other half of the budget for the handler and the next frame.",
        ],
      },
      {
        heading: "Find them in a DevTools profile",
        list: [
          "Record in the Performance panel and open the Main track",
          "Long tasks are grey bars with a red triangle in the corner",
          "Zoom in and read the flame chart below the task to see what it called",
          "Look for `Compile Code`, `Evaluate Script` and `Parse HTML` entries, the usual suspects during load",
        ],
      },
      {
        heading: "Patterns to break them up",
        list: [
          "Process large arrays in chunks and yield with `await scheduler.yield()` between them",
          "Defer non-urgent work with `requestIdleCallback`",
          "Move parsing, compression and WASM work to a Web Worker",
          "Split bundles so each script evaluates in a shorter task",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "PerfAnalyzer lists the long tasks on the page's main thread with their start, duration and the script or WASM module that ran longest inside them. They feed Total Blocking Time, and a single task over 200 ms is reported even when TBT is fine overall.",
        ],
      },
    ],
    related: ["total-blocking-time", "interaction-to-next-paint", "wasm-compile-time"],
  },
  {
    slug: "wasm-compile-time",
    short: "WASM",
    title: "WebAssembly compile and instantiate time",
    category: "Resources",
    description:
      "How WebAssembly modules are compiled and instantiated in Chrome, what slows them down and how streaming compilation and workers help.",
    lead: "Before a WebAssembly module runs, the browser has to download it, compile it to machine code and instantiate it. For large modules each step can take hundreds of milliseconds, and on the main thread that time blocks everything else.",
    thresholds: { good: "100 ms", poor: "200 ms", source: "PerfAnalyzer rules for compile time per module" },
    sections: [
      {
        heading: "What happens when a module loads",
        list: [
          "Download: the `.wasm` file is fetched like any other resource",
          "Compile: V8 first compiles with its fast baseline compiler, Liftoff, then optimizes hot functions with TurboFan in the background",
          "Instantiate: imports are linked, memory is allocated and the start function runs",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Record in the Performance panel while the module loads",
          "Look in the Main track for `Compile Code` and `wasm` entries",
          "In the exported JSON the events are named `v8.wasm.compiledModule` and `v8.wasm.instantiateModule`",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Use `WebAssembly.instantiateStreaming()` so compilation starts while the bytes are still downloading",
          "Serve modules with the `application/wasm` content type, which streaming compilation requires",
          "Serve modules with cache headers so Chrome can reuse compiled code on repeat visits",
          "Compile and run heavy modules in a Web Worker",
          "Split large modules and load the ones a feature needs only when that feature is used",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "The Resources tab lists every WASM module with its size, download, compile and instantiate time. Each module that compiles in more than 100 ms takes 1 point off the score, 2 above 200 ms, up to 10 points, and the Optimize tab shows the switch to streaming compilation for the slowest module.",
        ],
      },
    ],
    related: ["long-tasks", "total-blocking-time", "glb-model-weight"],
  },
  {
    slug: "glb-model-weight",
    short: "GLB",
    title: "GLB model size and load time",
    category: "Resources",
    description:
      "Why GLB 3D models cost more than their file size, how textures and geometry weigh on memory and how compression and LOD keep them fast.",
    lead: "GLB is the binary form of glTF 2.0, the standard format for 3D on the web. A model costs its download, then parsing, then upload to the GPU, and textures usually take far more memory once decoded than they do on the wire.",
    thresholds: { good: "1 MB", poor: "20 MB", source: "PerfAnalyzer rules for file size per model" },
    sections: [
      {
        heading: "Where the cost comes from",
        list: [
          "Geometry: vertex positions, normals and UVs, which grow with polygon count",
          "Textures: a 2048 × 2048 RGBA texture takes about 16 MB of GPU memory once decoded, plus a third more for mipmaps",
          "Materials and draw calls: every extra material can mean another draw call per frame",
        ],
      },
      {
        heading: "Find it in a DevTools profile",
        list: [
          "Find the `.glb` requests in the Network track and check their size and duration",
          "Look in the Main track after the download for parsing and decoding work",
          "Check the GPU track for upload work when the model first renders",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Compress geometry with Draco (`KHR_draco_mesh_compression`) or meshopt (`EXT_meshopt_compression`)",
          "Use KTX2 textures with Basis Universal (`KHR_texture_basisu`) so they stay compressed on the GPU",
          "Resize textures to the size they appear on screen",
          "Provide levels of detail and load the high-detail model only when the camera gets close",
          "Load models after the first screen is interactive",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "The Resources tab lists every GLB and glTF file with its size and load time, and the 3D models chart plots one against the other. Vertex, texture and material counts appear only when the loader wrote them to the trace; PerfAnalyzer does not guess them. Each model above 1 MB takes 1 point off the score, 3 above 20 MB, up to 10 points, and models above 20 MB are critical issues.",
        ],
      },
    ],
    related: ["wasm-compile-time", "network-requests", "largest-contentful-paint"],
  },
  {
    slug: "http-protocols",
    short: "HTTP/1.1–3",
    title: "HTTP/1.1, HTTP/2 and HTTP/3",
    category: "Resources",
    description:
      "How HTTP/1.1, HTTP/2 and HTTP/3 differ in connections, multiplexing and head-of-line blocking, and how to check which one each request used.",
    lead: "The protocol a request travels on changes how many requests can run at once and how badly one lost packet hurts the rest. Most pages today mix all three versions across their origins.",
    sections: [
      {
        heading: "How they differ",
        list: [
          "HTTP/1.1 sends one request at a time per connection, so browsers open up to six connections per origin and the rest wait in a queue",
          "HTTP/2 multiplexes many requests over one TCP connection and compresses headers, but a lost TCP packet stalls every stream on that connection",
          "HTTP/3 runs over QUIC on UDP, so streams are independent, the handshake needs fewer round trips and connections survive a network change",
        ],
      },
      {
        heading: "Check it in DevTools",
        list: [
          "In the Network panel right-click the column header and enable Protocol",
          "Values read `http/1.1`, `h2` and `h3`",
          "In the Performance panel select a request in the Network track to see the same information",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Enable HTTP/2 and HTTP/3 on your server or CDN and advertise HTTP/3 with the `Alt-Svc` header",
          "Move assets still served over HTTP/1.1 to an origin that supports newer protocols",
          "Serve assets from fewer origins so more requests share one connection",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "The Protocols chart counts requests, bytes and average latency for each protocol, and the Protocols tab shows the median and 90th percentile per protocol and per domain. HTTP/1.1 requests are flagged in the Issues tab, as a warning when a domain has more than 6 of them and they had to queue.",
        ],
      },
    ],
    related: ["time-to-first-byte", "network-requests", "load-event"],
  },
  {
    slug: "network-requests",
    short: "Requests",
    title: "Request count and request duration",
    category: "Resources",
    description:
      "Why the number of requests and slow individual requests still matter on modern protocols, and how to find the requests that hold a page back.",
    lead: "Every request costs at least a round trip, a slot in the browser's queue and some main-thread work to handle the response. Many small requests and a few very slow ones are the two shapes of the same problem.",
    sections: [
      {
        heading: "What to look for",
        list: [
          "Total count: hundreds of requests compete for bandwidth and connections, even on HTTP/2",
          "Slow requests: a single request that takes seconds can delay everything that depends on it",
          "Chains: a request that is only discovered after another one finishes adds its full duration to the critical path",
          "Many origins: every new domain needs its own DNS lookup, connection and TLS handshake",
        ],
      },
      {
        heading: "Find them in a DevTools profile",
        list: [
          "Open the Network track in the Performance panel to see every request on the same timeline as the main thread",
          "Sort the Network panel by Time or Size to find the heaviest requests",
          "Use the Initiator column to follow request chains",
        ],
      },
      {
        heading: "How to improve it",
        list: [
          "Bundle and cache small assets, and remove the ones the page does not use",
          "Preload resources that are discovered late but needed early",
          "Set long cache lifetimes on versioned assets",
          "Reduce the number of third-party origins",
        ],
      },
      {
        heading: "In PerfAnalyzer",
        paragraphs: [
          "The score loses 3 points above 100 requests and 5 above 200, 1 point for every request longer than one second (up to 10) and 1 for every failed request (up to 5). The Issues tab breaks the request count down by type and lists the slowest and failed requests, and the waterfall shows all of them.",
        ],
      },
    ],
    related: ["http-protocols", "load-event", "time-to-first-byte"],
  },
];

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug);
}
