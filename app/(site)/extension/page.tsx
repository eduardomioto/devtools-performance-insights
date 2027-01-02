import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, Code2, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { Sponsor } from "@/components/sponsor";
import { breadcrumbJsonLd, organizationId, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { EXTENSION_SOURCE_URL, REPO_URL, chromeWebStoreUrl, extensionVersion } from "@/lib/extension";
import recordingShot from "@/extension/store-assets/01-extension-recording.png";
import vitalsShot from "@/extension/store-assets/02-dashboard-vitals.png";
import waterfallShot from "@/extension/store-assets/03-waterfall-resources.png";
import compareShot from "@/extension/store-assets/04-compare-before-after.png";

export const metadata = pageMetadata({
  title: "Chrome extension: one-click trace recorder",
  description:
    "Record a Chrome DevTools performance trace in one click and open Web Vitals, the waterfall and ranked fixes in PerfAnalyzer, with zero uploads.",
  path: "/extension",
});

const steps = [
  {
    title: "Click the PerfAnalyzer icon",
    body: "Open the popup on any http or https tab. It shows which tab will be recorded and lets you turn on the mobile throttling preset (4× CPU, Fast 4G).",
  },
  {
    title: "Record",
    body: "Record & reload captures a full page load: TTFB, FCP, the four-part LCP breakdown, CLS and TBT. Record current page captures what you do next, so clicks and typing give you INP.",
  },
  {
    title: "Stop & analyze",
    body: "The trace is streamed straight into a new PerfAnalyzer tab. No DevTools panel, no exported .json file, no drag and drop.",
  },
];

const shots: { src: StaticImageData; title: string; body: string }[] = [
  {
    src: vitalsShot,
    title: "Score, Web Vitals and LCP breakdown",
    body: "The capped score, each Web Vital against its threshold, and where the LCP time went.",
  },
  {
    src: waterfallShot,
    title: "Waterfall and script cost",
    body: "Every request in order, main-thread time per script, and first-party against third-party cost.",
  },
  {
    src: compareShot,
    title: "Before and after",
    body: "Tick Compare with previous on the second recording to open a side-by-side diff of the two traces.",
  },
];

const facts = [
  { label: "Price", value: "Free" },
  { label: "License", value: "MIT" },
  { label: "Version", value: extensionVersion },
  { label: "Uploads", value: "None" },
];

const linkClass = "text-foreground underline underline-offset-4 transition-colors hover:text-signal";

export default function ExtensionPage() {
  const storeUrl = chromeWebStoreUrl();

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "PerfAnalyzer Chrome Extension",
    url: `${siteUrl}/extension`,
    description:
      "Manifest V3 Chrome extension that records a DevTools performance trace in one click and opens it in PerfAnalyzer locally.",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Chrome",
    softwareVersion: extensionVersion,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    license: "https://opensource.org/licenses/MIT",
    ...(storeUrl ? { downloadUrl: storeUrl, installUrl: storeUrl } : {}),
    publisher: { "@id": organizationId },
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={[
          softwareJsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Chrome extension", path: "/extension" },
          ]),
        ]}
      />

      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="space-y-8">
          <div className="space-y-5">
            <p className="num text-xs text-muted-foreground">Chrome extension · Manifest V3</p>
            <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] sm:text-[56px]">
              Record a performance trace in one click
            </h1>
            <p className="text-lg leading-8 text-neutral-300">
              The PerfAnalyzer extension records a Chrome DevTools trace of the tab you are on and opens it in
              PerfAnalyzer as soon as you stop. The trace stays in your browser.
            </p>
          </div>

          <StoreCta storeUrl={storeUrl} />

          <dl className="grid max-w-md grid-cols-4 divide-x border-y">
            {facts.map((fact) => (
              <div key={fact.label} className="space-y-1 px-3 py-3 first:pl-0">
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="num text-sm text-foreground">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Shot
          src={recordingShot}
          alt="The PerfAnalyzer extension popup with the Record & reload and Record current page buttons"
          priority
        />
      </section>

      {/* How it works */}
      <section aria-labelledby="how-title" className="mt-24 border-t pt-16">
        <h2 id="how-title" className="mb-10 text-3xl font-medium tracking-[-0.02em]">
          How it works
        </h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="space-y-3 border-t pt-5">
              <span className="num text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-lg font-medium text-foreground">{step.title}</h3>
              <p className="text-[15px] leading-7 text-neutral-300">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl text-[15px] leading-7 text-neutral-400">
          Prefer to record by hand? The{" "}
          <Link href="/how-to-record" className={linkClass}>
            DevTools guide
          </Link>{" "}
          shows how to export a trace from the Performance panel; the analyzer reads both the same way.
        </p>
      </section>

      {/* What you get */}
      <section aria-labelledby="get-title" className="mt-24 border-t pt-16">
        <div className="mb-10 max-w-2xl space-y-4">
          <h2 id="get-title" className="text-3xl font-medium tracking-[-0.02em]">
            What opens when you stop
          </h2>
          <p className="text-lg leading-7 text-neutral-400">
            The full analyzer, with the same views you get from an uploaded profile. You can also download the raw .json
            from the popup to keep it or open it in DevTools.
          </p>
        </div>
        <div className="grid gap-10 md:grid-cols-3">
          {shots.map((shot) => (
            <figure key={shot.title} className="space-y-4">
              <Shot src={shot.src} alt={shot.title} />
              <figcaption className="space-y-1.5">
                <p className="text-[15px] font-medium text-foreground">{shot.title}</p>
                <p className="text-sm leading-6 text-neutral-400">{shot.body}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Privacy & source */}
      <section aria-labelledby="privacy-title" className="mt-24 grid gap-10 border-t pt-16 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-signal" strokeWidth={1.5} aria-hidden />
            <h2 id="privacy-title" className="text-2xl font-medium tracking-[-0.02em]">
              Nothing is uploaded
            </h2>
          </div>
          <p className="text-[15px] leading-7 text-neutral-300">
            The extension attaches Chrome&apos;s debugger to the tab only while you record, so Chrome shows its
            debugging banner during that time. The trace goes from Chrome to the PerfAnalyzer tab inside your browser.
            The extension has no analytics and makes no requests to outside servers.
          </p>
          <p className="text-[15px] leading-7 text-neutral-300">
            The{" "}
            <Link href="/privacy" className={linkClass}>
              privacy policy
            </Link>{" "}
            explains why each Chrome permission is requested.
          </p>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-signal" strokeWidth={1.5} aria-hidden />
            <h2 className="text-2xl font-medium tracking-[-0.02em]">Open source, or install from source</h2>
          </div>
          <p className="text-[15px] leading-7 text-neutral-300">
            The extension is plain JavaScript with no build step, in the{" "}
            <a href={EXTENSION_SOURCE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
              extension/ folder
            </a>{" "}
            of the MIT-licensed repository. To run it from source in Chrome, Edge or Brave:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-[15px] leading-7 text-neutral-300 marker:text-muted-foreground">
            <li>
              Clone the{" "}
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                repository
              </a>
              .
            </li>
            <li>
              Open <code className="num text-xs text-foreground">chrome://extensions</code> and turn on Developer mode.
            </li>
            <li>
              Click Load unpacked and select the <code className="num text-xs text-foreground">extension/</code> folder.
            </li>
          </ol>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mt-24 flex flex-col gap-6 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="space-y-2">
          <h2 className="text-xl font-medium tracking-[-0.01em] text-foreground">Get the extension</h2>
          <Sponsor className="text-sm text-muted-foreground" />
        </div>
        <StoreCta storeUrl={storeUrl} compact />
      </section>
    </div>
  );
}

function StoreCta({ storeUrl, compact = false }: { storeUrl: string | null; compact?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {storeUrl ? (
        <a
          href={storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
        >
          Add to Chrome
          <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </a>
      ) : (
        <p
          className="flex min-h-12 items-center gap-2 rounded-[10px] border px-5 py-2 text-[15px] text-neutral-300"
          role="status"
        >
          <Clock className="h-4 w-4 text-signal" strokeWidth={1.5} aria-hidden />
          In review on the Chrome Web Store
        </p>
      )}
      {!compact && (
        <Link
          href="/"
          className="flex h-12 items-center gap-2 rounded-[10px] border bg-secondary px-5 text-[15px] text-foreground transition-colors hover:bg-accent"
        >
          Open the analyzer
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </Link>
      )}
      {compact && !storeUrl && (
        <a
          href={EXTENSION_SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center gap-2 rounded-[10px] border bg-secondary px-5 text-[15px] text-foreground transition-colors hover:bg-accent"
        >
          Install from source
          <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </a>
      )}
    </div>
  );
}

function Shot({ src, alt, priority = false }: { src: StaticImageData; alt: string; priority?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Image
        src={src}
        alt={alt}
        priority={priority}
        sizes="(min-width: 1024px) 60vw, 100vw"
        className="h-auto w-full"
        placeholder="empty"
      />
    </div>
  );
}
