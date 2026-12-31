export function PageIntro({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <header className="mb-14 max-w-3xl space-y-5">
      <p className="num text-xs text-muted-foreground">{eyebrow}</p>
      <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] sm:text-[56px]">{title}</h1>
      <p className="text-lg leading-8 text-neutral-300">{lead}</p>
    </header>
  );
}
