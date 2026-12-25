/** Filled in by splash.ts. */
export function Splash() {
  return (
    <>
      <div className="splash" data-splash>
        <p data-splash-label aria-hidden="true" />
        <button type="button">Skip intro</button>
      </div>
      <canvas className="splash-dots" data-splash-dots aria-hidden="true" />
    </>
  );
}
