/** Spinner shown while a lazily-loaded page chunk downloads. */
export default function PageLoader({ fullScreen = false }) {
  return (
    <div
      className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'min-h-[50vh]'}`}
      role="status"
      aria-live="polite"
    >
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
