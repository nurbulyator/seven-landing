import { homePictureIds } from "./content/home";

/**
 * The photograph of each built-in direction: the same one the homepage gallery
 * shows, and the editor's own when they replaced it there (`homePictureIds`).
 */
const photos: Record<string, string> = {
  "business-automation": "/v7/directions/automation.webp",
  "digital-products": "/v7/directions/web-product.webp",
  "ai-data": "/v7/directions/ai-data.webp",
  security: "/v7/directions/security.webp",
  infrastructure: "/v7/directions/infrastructure.webp",
  supply: "/v7/directions/supply.webp",
};

export function directionPhoto(slug: string, index: number, pictures: Readonly<Record<string, string>> = {}): string | undefined {
  return pictures[homePictureIds.direction(index)] ?? photos[slug];
}
