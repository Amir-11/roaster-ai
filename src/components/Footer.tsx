export default function Footer() {
  return (
    <footer className="border-t border-hairline py-6 px-4 sm:px-6">
      <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="font-mono text-[10px] text-muted-foreground/60">
          ROASTER.AI © {new Date().getFullYear()}
        </p>
        <p className="font-mono text-[8px] text-[#1A1A1A] text-right tracking-[0.15em]">
          ROASTER.AI is a logic tool, not financial advice. NFA.
        </p>
      </div>
    </footer>
  );
}
