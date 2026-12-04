// A stable hue per tag, so each tag keeps its colour across builds.
export function tagHue(tag: string) {
  let hash = 0;
  for (const char of tag.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}
