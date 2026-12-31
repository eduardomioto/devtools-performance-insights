export function Sponsor({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      Sponsored by{" "}
      <a
        href="https://amazingfood.ai"
        target="_blank"
        rel="noopener"
        className="font-medium text-foreground underline-offset-4 transition-colors hover:text-signal hover:underline"
      >
        amazingfood.ai
      </a>
    </p>
  );
}
