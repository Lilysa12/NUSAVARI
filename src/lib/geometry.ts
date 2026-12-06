const SVG_NS = "http://www.w3.org/2000/svg";
const ATTRIBUTES: Record<string, readonly string[]> = {
  svg: ["xmlns", "viewBox", "role", "aria-label"],
  g: ["id"],
  path: ["data-code", "d", "fill-rule", "vector-effect"],
  title: [],
};
const fail = (message: string): never => {
  throw new Error(`Geometri peta tidak valid: ${message}`);
};

// The static training export contains closed polygons with absolute M/L/Z commands.
// Reject unsupported syntax instead of letting the browser silently draw a partial path.
function validatePolygon(value: string, code: string) {
  const number = "[-+]?(?:\\d*\\.\\d+|\\d+\\.?\\d*)(?:[eE][-+]?\\d+)?";
  const syntax = new RegExp("^(?:[ML]\\s*" + number + "(?:\\s*,\\s*|\\s+)" + number + "\\s*|Z\\s*)+$");
  if (!syntax.test(value.trim())) fail(`path wilayah ${code} rusak`);
  const tokens = value.match(/[MLZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) ?? [];
  if (!tokens.length || value.replace(/[MLZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?|[\s,]/g, ""))
    fail(`path wilayah ${code} rusak`);
  let index = 0, area = 0, polygonArea = 0, ringStart = 0;
  const rings = new Set<string>();
  let first: [number, number] | null = null, previous: [number, number] | null = null;
  let points = 0;
  while (index < tokens.length) {
    const command = tokens[index++];
    if (command === "Z") {
      if (!first || !previous || points < 3) return fail(`poligon wilayah ${code} tidak lengkap`);
      polygonArea += previous[0] * first[1] - first[0] * previous[1];
      if (polygonArea !== 0) {
        const ring = tokens.slice(ringStart, index).join(" ");
        if (rings.has(ring)) fail(`poligon wilayah ${code} berulang`);
        rings.add(ring);
      }
      area += Math.abs(polygonArea);
      first = previous = null;
      points = 0;
      polygonArea = 0;
      continue;
    }
    if (command !== "M" && command !== "L") fail(`perintah path wilayah ${code} tidak valid`);
    if ((command === "M" && first) || (command === "L" && !previous))
      fail(`poligon wilayah ${code} tidak lengkap`);
    if (command === "M") ringStart = index - 1;
    const x = Number(tokens[index++]), y = Number(tokens[index++]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1000 || y < 0 || y > 415)
      fail(`koordinat wilayah ${code} tidak valid`);
    if (previous) polygonArea += previous[0] * y - x * previous[1];
    previous = [x, y];
    first ??= previous;
    points++;
  }
  if (first || area <= 0) fail(`geometri wilayah ${code} kosong atau tidak lengkap`);
}

export function validateGeometry(geometry: string, regionCodes: Iterable<string>): SVGSVGElement {
  if (typeof geometry !== "string" || !geometry.trim() || /<!DOCTYPE|<\?xml-stylesheet/i.test(geometry))
    fail("SVG kosong atau tidak didukung");
  const parsed = new DOMParser().parseFromString(geometry, "image/svg+xml");
  const root = parsed.documentElement;
  if (parsed.querySelector("parsererror") || root?.localName !== "svg" || root.namespaceURI !== SVG_NS)
    fail("dokumen SVG rusak");
  if (root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number).join(" ") !== "0 0 1000 415")
    fail("viewBox tidak sesuai peta");
  for (const element of [root, ...root.querySelectorAll("*")]) {
    const allowed = ATTRIBUTES[element.localName];
    if (element.namespaceURI !== SVG_NS || !allowed ||
        [...element.attributes].some((attribute) => !allowed.includes(attribute.name)))
      fail("elemen atau atribut SVG tidak didukung");
    if (element !== root && element.localName === "svg") fail("SVG bertingkat tidak didukung");
    const parent = element.parentElement;
    if ((element.localName === "g" && (parent !== root || element.getAttribute("id") !== "districts")) ||
        (element.localName === "path" && (parent?.localName !== "g" || parent.parentElement !== root)) ||
        (element.localName === "title" && parent?.localName !== "path"))
      fail("struktur poligon SVG tidak sesuai");
    if (element.localName === "path" && element.getAttribute("fill-rule") !== "evenodd")
      fail("aturan isi poligon tidak sesuai");
  }
  const expected = new Set(regionCodes), seen = new Set<string>();
  const paths = root.querySelectorAll<SVGPathElement>("path");
  if (!expected.size || paths.length !== expected.size) fail("jumlah geometri wilayah tidak lengkap");
  for (const path of paths) {
    const code = path.getAttribute("data-code") ?? "";
    if (!expected.has(code) || seen.has(code)) fail("kode wilayah tidak sesuai atau berulang");
    validatePolygon(path.getAttribute("d") ?? "", code);
    seen.add(code);
  }
  if ([...expected].some((code) => !seen.has(code))) fail("cakupan kode wilayah tidak lengkap");
  return root as unknown as SVGSVGElement;
}
