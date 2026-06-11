export function LoadingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3" aria-label="Spark is thinking">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2.5 w-2.5 rounded-full bg-violet-400"
          style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
        />
      ))}
    </div>
  );
}
