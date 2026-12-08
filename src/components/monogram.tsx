export function Monogram({
  className = "",
  dotClassName = "brand__dot",
}: {
  className?: string;
  dotClassName?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 68 40" role="img" aria-label="人民公仆">
      <path d="M6 37V3h12a9.5 9.5 0 0 1 0 19H6" pathLength={1} />
      <path d="M62 20a16 16 0 1 1-32 0a16 16 0 1 1 32 0" pathLength={1} />
      <circle className={dotClassName} cx="64" cy="36" r="2.6" />
    </svg>
  );
}
