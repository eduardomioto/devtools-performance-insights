import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description:
    "Answers about PerfAnalyzer: privacy of uploaded profiles, supported files, browsers, file size, the sample profile and the performance score.",
  path: "/faq",
});

const faqs: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Is my profile uploaded to a server?",
    a: "No. The file is read and parsed in your browser. Its contents are not sent anywhere. The site uses Google Analytics to count visits, which does not include the profile.",
  },
  {
    q: "Which file do I need?",
    a: "The JSON trace exported from the Performance panel in Chrome DevTools. The analyzer expects a file with trace events. If Chrome saved it as .json.gz, decompress it first.",
    link: { href: "/how-to-record", label: "How to record a profile" },
  },
  {
    q: "Does it work with Edge or other Chromium browsers?",
    a: "Yes. Edge, Brave and other Chromium browsers have the same Performance panel and export the same trace format.",
  },
  {
    q: "How large can the file be?",
    a: "The upload screen recommends files up to 50 MB. The whole file is read into memory, so larger profiles take longer to parse and can run out of memory on small devices. Short recordings of one scenario keep the file small.",
  },
  {
    q: "What is in the sample profile?",
    a: "A generated profile of a complex web application with 547 requests across 10 domains, 10 WASM modules and 52 GLB models, so every view has something to show.",
  },
  {
    q: "How is the performance score calculated?",
    a: "It starts at 100 and loses points for slow WASM compilation, large GLB models, too many requests and slow requests.",
    link: { href: "/scoring", label: "How the score works" },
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
