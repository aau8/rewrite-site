import credits from "./hero-photo-credits.json";

const photos = import.meta.glob<string>("../assets/hero-avatars/*.jpg", {
  eager: true,
  import: "default",
  query: "?inline",
});

export const heroPortraits = credits.map((credit) => {
  const dataUrl = photos["../assets/hero-avatars/" + credit.file];
  if (!dataUrl?.startsWith("data:image/jpeg;base64,")) {
    throw new Error("Missing inline hero portrait: " + credit.file);
  }
  return { ...credit, dataUrl };
});
