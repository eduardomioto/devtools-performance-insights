import Link from "next/link";
import { ArrowUpRight, Code2, ShieldCheck } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, organizationId, pageMetadata } from "@/lib/seo";
import { siteName, siteUrl } from "@/lib/site";

const REPO_URL = "https://github.com/eduardomioto/devtools-performance-insights";
const EXTENSION_URL = `${REPO_URL}/tree/main/extension`;
const SECURITY_URL = `${REPO_URL}/blob/main/SECURITY.md`;
const ISSUES_URL = `${REPO_URL}/issues`;

export const metadata = pageMetadata({
  title: "Privacy policy & open source",
  description:
    "How PerfAnalyzer and its Chrome extension handle traces locally with zero uploads, plus links to inspect the MIT open-source repository on GitHub.",
  path: "/privacy",
});

const extensionPermissions = [
  {
    name: "debugger",
    purpose:
      "Attaches to the active tab only while you are actively recording, to invoke Chrome DevTools Protocol Tracing.start, Tracing.end, IO.read, and optional CPU/network throttling. Chrome displays its native debugging banner while active and detaches immediately when you stop or cancel.",
  },
  {
    name: "tabs",
    purpose:
      "Opens a new PerfAnalyzer tab when recording finishes and cleans up active recording state if the tab being profiled is closed.",
  },
  {
    name: "activeTab",
    purpose:
      "Reads the active tab's URL and title inside the popup to identify the page being profiled and generate a clean default .json filename.",
  },
  {
    name: "storage",
    purpose:
      "Stores your local preferences (throttling preset and target PerfAnalyzer URL) in chrome.storage.local on your own device.",
  },
  {
    name: "host_permissions (perfinsights.link, localhost:3000, 127.0.0.1:3000)",
    purpose:
      "Injects the lightweight bridge content script only on PerfAnalyzer origins (production or your self-hosted local development instance) so the recorded trace can be streamed locally via window.postMessage without ever touching a server.",
  },
];

export default function PrivacyPage() {
  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Privacy policy & open source · ${siteName}`,
    url: `${siteUrl}/privacy`,
    description:
      "Privacy policy for the PerfAnalyzer web application and Manifest V3 Chrome Extension, with full open-source code available on GitHub under the MIT license.",
    inLanguage: "en",
    publisher: { "@id": organizationId },
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={[
          webPageJsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Privacy", path: "/privacy" },
          ]),
        ]}
      />

      <PageIntro
        eyebrow="PRIVACY & OPEN SOURCE"
        title="Privacy policy"
        lead="Your Chrome performance traces never leave your browser. Both the PerfAnalyzer web app and the Chrome Extension are 100% open source on GitHub under the MIT license."
      />

      <div className="max-w-3xl space-y-14">
        {/* Open Source highlight */}
        <section className="rounded-xl border bg-card p-6 sm:p-7">
          <div className="flex items-start gap-3">
            <Code2 className="mt-0.5 h-5 w-5 shrink-0 text-signal" strokeWidth={1.5} aria-hidden />
            <div className="space-y-3">
              <h2 className="text-lg font-medium tracking-[-0.01em] text-foreground">
                100% Open Source on GitHub (MIT License)
              </h2>
              <p className="text-[15px] leading-7 text-neutral-300">
                PerfAnalyzer is completely open source. Every line of the web analyzer, the client-side Web Worker
                parser, and the Manifest V3 Chrome Extension is publicly auditable on GitHub — you can verify how traces
                are handled, inspect the extension permissions, or self-host the entire project on your own machine.
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 transition-colors hover:text-signal"
                >
                  GitHub repository
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
                <a
                  href={EXTENSION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 transition-colors hover:text-signal"
                >
                  Chrome Extension source (extension/)
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
                <a
                  href={SECURITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 transition-colors hover:text-signal"
                >
                  Security policy
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
                <a
                  href={ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 transition-colors hover:text-signal"
                >
                  Report an issue
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Summary */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-signal" strokeWidth={1.5} aria-hidden />
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground">The short version</h2>
          </div>
          <ul className="space-y-2.5 text-[15px] leading-7 text-neutral-300">
            <li>
              <strong className="font-medium text-foreground">Zero trace uploads:</strong> performance profiles (
              <code className="num text-xs text-foreground">.json</code> /{" "}
              <code className="num text-xs text-foreground">.json.gz</code>) and live recordings from the Chrome
              Extension are processed exclusively in your browser memory.
            </li>
            <li>
              <strong className="font-medium text-foreground">No accounts, no backend database:</strong> PerfAnalyzer
              does not require sign-in, does not store user files, and does not sell or share user data with third
              parties.
            </li>
            <li>
              <strong className="font-medium text-foreground">No remote code:</strong> the Chrome Extension ships all of
              its JavaScript inside the reviewed package and never loads external scripts.
            </li>
          </ul>
        </section>

        {/* Web App */}
        <section className="space-y-4 border-t pt-10">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground">
            PerfAnalyzer web app (perfinsights.link)
          </h2>
          <p className="text-[15px] leading-7 text-neutral-300">
            When you drop a Chrome DevTools trace onto{" "}
            <Link href="/" className="text-foreground underline underline-offset-4 hover:text-signal">
              perfinsights.link
            </Link>
            , the file is read and parsed locally inside a browser Web Worker. Trace events, URLs, cookies, script
            names, and profiling samples never leave your device. Closing or reloading the tab discards the trace from
            memory.
          </p>
          <div className="space-y-3 pt-2">
            <h3 className="text-base font-medium text-foreground">Shareable summary links</h3>
            <p className="text-[15px] leading-7 text-neutral-300">
              If you click <em>Share link</em> or <em>Share diff</em>, PerfAnalyzer compresses only compact aggregate
              numbers (performance score, Web Vitals values, workload totals, and issue summaries) into the URL hash
              fragment (<code className="num text-xs text-foreground">#r1z=</code> or{" "}
              <code className="num text-xs text-foreground">#c1z=</code>). Browsers do not send URL hash fragments to
              HTTP servers, and raw trace events or full request URLs are never included in the link.
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <h3 className="text-base font-medium text-foreground">Aggregated site analytics</h3>
            <p className="text-[15px] leading-7 text-neutral-300">
              The hosted site at <code className="num text-xs text-foreground">perfinsights.link</code> uses Google
              Analytics 4 solely to measure aggregate page traffic (for example, which metric guides are read most).
              Analytics never receives your uploaded files, trace contents, filenames, or recorded URLs. When you
              self-host PerfAnalyzer from GitHub, analytics is disabled by default unless you configure{" "}
              <code className="num text-xs text-foreground">NEXT_PUBLIC_GA_ID</code>.
            </p>
          </div>
        </section>

        {/* Chrome Extension */}
        <section className="space-y-5 border-t pt-10">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground">PerfAnalyzer Chrome Extension</h2>
          <p className="text-[15px] leading-7 text-neutral-300">
            The{" "}
            <Link href="/extension" className="text-foreground underline underline-offset-4 hover:text-signal">
              PerfAnalyzer Chrome Extension
            </Link>{" "}
            has a single purpose: record a Chrome DevTools performance trace on the active tab when you click{" "}
            <em>Record</em> and hand that trace directly to a local PerfAnalyzer tab when you click{" "}
            <em>Stop &amp; analyze</em>.
          </p>
          <p className="text-[15px] leading-7 text-neutral-300">
            During recording, trace chunks are read from Chrome&apos;s built-in DevTools Protocol stream into temporary
            service-worker memory and transferred to the PerfAnalyzer tab via same-browser extension messaging and{" "}
            <code className="num text-xs text-foreground">window.postMessage</code>. The extension does not run
            analytics, does not make network requests to external servers, and does not read tabs unless you explicitly
            start a recording.
          </p>

          <div className="space-y-3 pt-2">
            <h3 className="text-base font-medium text-foreground">Why each Chrome permission is requested</h3>
            <dl className="divide-y border-y">
              {extensionPermissions.map((perm) => (
                <div key={perm.name} className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-8">
                  <dt className="num text-sm font-medium text-foreground">{perm.name}</dt>
                  <dd className="text-sm leading-6 text-neutral-300">{perm.purpose}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="text-base font-medium text-foreground">Chrome Web Store Limited Use compliance</h3>
            <p className="text-[15px] leading-7 text-neutral-300">
              The extension collects zero personal or browsing data. No data is transferred to third parties, used for
              advertising, sold, or used to determine creditworthiness or lending. The last recording is kept only in
              transient browser memory during the current session so you can optionally click{" "}
              <em>Compare with previous</em> or <em>Download last .json</em>, and is cleared when the extension service
              worker restarts.
            </p>
          </div>
        </section>

        {/* Contact & Changes */}
        <section className="space-y-4 border-t pt-10">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground">Questions, security &amp; updates</h2>
          <p className="text-[15px] leading-7 text-neutral-300">
            Because PerfAnalyzer is open source, every change to the app, extension, or this policy is publicly tracked
            in the{" "}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-signal"
            >
              GitHub commit history
            </a>
            . If you have a privacy question, open an issue on{" "}
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-signal"
            >
              GitHub Issues
            </a>
            . For security vulnerabilities, please follow{" "}
            <a
              href={SECURITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-signal"
            >
              SECURITY.md
            </a>{" "}
            to report them privately.
          </p>
          <p className="num text-xs text-muted-foreground">Last updated: 2027-01-01</p>
        </section>
      </div>
    </div>
  );
}
