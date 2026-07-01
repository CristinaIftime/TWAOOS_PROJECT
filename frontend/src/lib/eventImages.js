const categoryImages = {
  conferinta:
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80",
  workshop:
    "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
  "targ de cariere":
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80",
  concurs:
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  festivitate:
    "https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=900&q=80",
  default:
    "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=900&q=80",
};

function normalize(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function getEventImage(category) {
  const normalized = normalize(category);

  if (normalized.includes("workshop")) return categoryImages.workshop;
  if (normalized.includes("carier")) return categoryImages["targ de cariere"];
  if (normalized.includes("concurs")) return categoryImages.concurs;
  if (normalized.includes("fest")) return categoryImages.festivitate;
  if (normalized.includes("confer")) return categoryImages.conferinta;

  return categoryImages.default;
}

export const heroImage =
  "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=80";
