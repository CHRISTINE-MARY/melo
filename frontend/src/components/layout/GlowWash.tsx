/** Gold and green orbs, matching the login panel, sitting behind page content. */
export function GlowWash({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      <span className="glow-orb glow-orb-gold" />
      <span className="glow-orb glow-orb-green" />
    </div>
  );
}
