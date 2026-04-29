import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 scanlines">
      <div className="text-center">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">[ ERROR 404 / SIGNAL LOST ]</p>
        <h1 className="font-display text-9xl mt-2 text-nogo">NO-GO.</h1>
        <p className="font-mono text-sm text-muted-foreground mt-2">This route doesn't exist.</p>
        <Link to="/" className="inline-block mt-8 font-mono text-sm px-6 py-3 border border-primary text-primary hover:bg-primary hover:text-primary-foreground">
          RETURN →
        </Link>
      </div>
    </div>
  );
}
