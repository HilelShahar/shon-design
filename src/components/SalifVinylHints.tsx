import { preload } from "react-dom";

/** Salif only. The film src is on the hero video. Reduced motion preloads the settled frame. */
export default function SalifVinylHints() {
  preload("/media/salif/salif-start.png", { as: "image", fetchPriority: "high" });
  return (
    <link
      rel="preload"
      as="image"
      href="/media/salif/salif-end.png"
      fetchPriority="high"
      media="(prefers-reduced-motion: reduce)"
    />
  );
}
