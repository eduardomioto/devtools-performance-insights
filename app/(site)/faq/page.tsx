import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description:
    "Answers about PerfAnalyzer: browser-only privacy, .json and .json.gz traces, 300 MB limit, comparing profiles, share links and scoring.",
  path: "/faq",
});

const faqs: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Is my profile uploaded to a server?",
    a: "No. The file is read and parsed in your browser. Its contents are not sent anywhere. The site uses Google Analytics to count visits, which does not include the profile.",
  },
  {
    q: "Which file do I need?",
    a: "The trace saved from the Performance panel in Chrome DevTools, as .json or .json.gz. Both the { traceEvents } format and a bare array of trace events work. Lighthouse reports, .cpuprofile and HAR files are recognised and rejected with a note on what to record instead.",
    link: { href: "/how-to-record", label: "How to record a profile" },
  },
  {
    q: "Does it work with Edge or other Chromium browsers?",
    a: "Yes. Edge, Brave and other Chromium browsers have the same Performance panel and export the same trace format.",
  },
  {
    q: "How large can the file be?",
    a: "Up to 300 MB. The file is parsed in a background worker, so the page stays responsive, but it still has to fit in memory: large traces can fail on phones and small laptops. A page load plus a few interactions is usually a few tens of MB.",
  },
  {
    q: "What is in the sample profile?",
    a: "A synthetic Chrome trace of a 3D product configurator: a page load, two interactions, three WASM decoders and four glTF models. It runs through the same parser as your files and is the same every time, so you can see every view and issue type.",
  },
  {
    q: "How is the performance score calculated?",
    a: "It starts at 100. Web Vitals that need improvement or are poor take the most points; slow or failed requests, too many requests, slow WASM compilation and heavy 3D models take the rest. Each rule has a limit, so one problem cannot zero the score.",
    link: { href: "/scoring", label: "How the score works" },
  },
  {
    q: "Can I compare two profiles before and after a change?",
    a: "Yes. Drop two files at once on the home page, open Compare two profiles, or click Compare after loading a baseline trace. PerfAnalyzer shows score deltas, Web Vitals changes, workload totals and resolved or newly introduced issues, and lets you export the diff as Markdown.",
  },
  {
    q: "How do shareable links work without a server?",
    a: "When you click Share link or Share diff, PerfAnalyzer compresses only the summary numbers, Web Vitals and findings into the URL hash fragment inside your browser. Raw trace events and request URLs are never included and nothing is sent to a server.",
  },
  {
    q: "Is PerfAnalyzer open source?",
    a: "Yes, under the MIT license. The code is on GitHub.",
    link: { href: "https://github.com/eduardomioto/devtools-performance-insights", label: "View the repository" },
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={[
          jsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />
      <PageIntro
        eyebrow="FAQ"
        title="Questions about PerfAnalyzer"
        lead="Privacy, supported files, the sample profile and the score."
      />
      <dl className="max-w-3xl divide-y border-y">
        {faqs.map((f) => (
          <div key={f.q} className="grid gap-3 py-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-10">
            <dt className="text-[15px] font-medium text-foreground">{f.q}</dt>
            <dd className="space-y-3 text-[15px] leading-7 text-neutral-300">
              <p>{f.a}</p>
              {f.link && (
                <Link
                  href={f.link.href}
                  className="inline-block text-sm text-foreground underline underline-offset-4 hover:text-signal"
                >
                  {f.link.label}
                </Link>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
