import { useT } from "../../i18n/useT.ts";

export function Disclaimer({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <p className={`text-xs leading-5 text-muted ${className}`}>
      {t("SawmTrack records the fasting activity you enter. It does not decide whether a fast is valid.")}
    </p>
  );
}
