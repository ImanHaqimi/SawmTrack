export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs leading-5 text-muted ${className}`}>
      SawmTrack records the fasting activity you enter. It does not decide whether a fast is valid.
    </p>
  );
}
