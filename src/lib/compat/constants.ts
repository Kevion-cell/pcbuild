// Pure constants for the compatibility checker (no Next.js/browser imports).

// Rough PSU headroom multiplier. 1.3 = ~30% headroom over estimated draw.
// This is a rough minimum, not a real measurement; easy to change later.
export const PSU_HEADROOM_MULTIPLIER = 1.3;

// Base wattage buffer for motherboard/RAM/fans/storage in the rough estimate.
export const PSU_BASE_WATTAGE_W = 75;

export const SOCKETS = ["AM4", "AM5", "LGA1700"] as const;
export const RAM_TYPES = ["DDR4", "DDR5"] as const;
export const FORM_FACTORS = ["ATX", "Micro-ATX", "Mini-ITX"] as const;
export const PSU_FORM_FACTORS = ["ATX", "SFX"] as const;
export const MODULARITIES = ["full", "semi", "no"] as const;

export const CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "psu",
  "case",
  "cooler",
] as const;
