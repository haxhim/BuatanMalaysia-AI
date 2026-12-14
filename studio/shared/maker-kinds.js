// Each pack starts with three core builders, followed by its seven specialist tools.
export const makerKinds = {
  kids: [
    "game",
    "cartoon",
    "animation",
    "music",
    "puzzle",
    "storybook",
    "paint",
    "space",
    "garden",
    "puppet",
  ],
  teens: [
    "poster",
    "chat",
    "portfolio",
    "beat",
    "film",
    "fashion",
    "arcade",
    "zine",
    "podcast",
    "club",
  ],
  uni: [
    "research",
    "study",
    "viva",
    "citations",
    "survey",
    "lab",
    "fyp",
    "campus",
    "revision",
    "internship",
  ],
  business: [
    "sales",
    "pricing",
    "campaign",
    "invoice",
    "stock",
    "store",
    "crm",
    "cashflow",
    "brief",
    "booking",
  ],
};
export const allMakerKinds = Object.values(makerKinds).flat();

// Match both fields, so unrelated modules that share a dashboard don't
// inherit the Buma catalogue. Older installed manifests work unchanged.
export const websiteModules = {
  kids: "buma-kids",
  teens: "buma-teens",
  uni: "buma-uni",
  business: "buma-business",
};
