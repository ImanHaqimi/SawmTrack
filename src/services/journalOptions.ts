export const MOODS = ["Calm", "Grateful", "Tired", "Focused", "Heavy", "Light"] as const;

export const ENERGY_LEVELS = ["Low", "Steady", "High"] as const;

export function allowedOption(value: string, options: readonly string[]): string {
  return options.includes(value) ? value : "";
}
