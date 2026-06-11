interface SparkAvatarProps {
  size?: number;
}

export function SparkAvatar({ size = 40 }: SparkAvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Spark the AI"
      role="img"
    >
      {/* Robot head */}
      <rect x="8" y="10" width="24" height="20" rx="4" fill="#7C3AED" />
      {/* Antenna */}
      <rect x="19" y="4" width="2" height="7" rx="1" fill="#7C3AED" />
      <circle cx="20" cy="4" r="2" fill="#A78BFA" />
      {/* Eyes */}
      <circle cx="14" cy="19" r="3" fill="white" />
      <circle cx="26" cy="19" r="3" fill="white" />
      <circle cx="14" cy="19" r="1.5" fill="#1E1B4B" />
      <circle cx="26" cy="19" r="1.5" fill="#1E1B4B" />
      {/* Smile */}
      <path d="M14 26 Q20 30 26 26" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* Ears */}
      <rect x="4" y="17" width="4" height="6" rx="2" fill="#7C3AED" />
      <rect x="32" y="17" width="4" height="6" rx="2" fill="#7C3AED" />
    </svg>
  );
}
