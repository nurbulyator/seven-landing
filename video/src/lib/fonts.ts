import { loadFont } from "@remotion/google-fonts/Onest";

export const { fontFamily: ONEST } = loadFont("normal", {
  weights: ["300", "400", "500", "600", "700", "800"],
  subsets: ["latin", "cyrillic"],
});
