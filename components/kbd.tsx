export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="num inline-flex h-6 items-center rounded-[5px] border bg-secondary px-1.5 text-xs text-foreground shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]">
      {children}
    </kbd>
  );
}
