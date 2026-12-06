import { readFileSync } from "node:fs";
import { SaxesParser } from "saxes";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { validateGeometry } from "../src/lib/geometry";
import { loadResearch } from "../src/lib/repository";

// Node has no DOMParser. Build the small DOM surface used by validation from a
// real XML parser, so malformed XML is rejected by parsing rather than a fixture.
class XmlElement {
  children: XmlElement[] = [];
  parentElement: XmlElement | null = null;
  constructor(
    public localName: string,
    public namespaceURI: string,
    public attributes: { name: string; value: string }[] = [],
  ) {}
  getAttribute(name: string) {
    return this.attributes.find((attribute) => attribute.name === name)?.value ?? null;
  }
  querySelectorAll(selector: string): XmlElement[] {
    return this.children.flatMap((child) => [
      ...(selector === "*" || selector === child.localName ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
}
class XmlDOMParser {
  parseFromString(xml: string) {
    let root: XmlElement | undefined;
    const stack: XmlElement[] = [];
    const parser = new SaxesParser({ xmlns: true });
    parser.on("opentag", (tag) => {
      const element = new XmlElement(tag.local, tag.uri, Object.values(tag.attributes).map((attribute) => ({
        name: attribute.name, value: attribute.value,
      })));
      element.parentElement = stack.at(-1) ?? null;
      element.parentElement?.children.push(element);
      root ??= element;
      stack.push(element);
    });
    parser.on("closetag", () => { stack.pop(); });
    try { parser.write(xml).close(); }
    catch { root = new XmlElement("parsererror", ""); }
    return {
      documentElement: root,
      querySelector: (selector: string) => root?.localName === selector ? root : root?.querySelectorAll(selector)[0] ?? null,
    };
  }
}
const research = JSON.parse(readFileSync(new URL("../public/data/research.json", import.meta.url), "utf8"));
const geometry = readFileSync(new URL("../public/data/regions.svg", import.meta.url), "utf8");
const codes = research.regions.map((region: { code: string }) => region.code);
const polygon = (code: string, d = "M10,10L20,10L20,20Z") =>
  `<path data-code="${code}" d="${d}" fill-rule="evenodd"/>`;
const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 415"><g id="districts">${body}</g></svg>`;

beforeAll(() => { vi.stubGlobal("DOMParser", XmlDOMParser); });
afterAll(() => { vi.unstubAllGlobals(); });

describe("Geometri peta", () => {
  it("menerima SVG final hanya ketika seluruh 514 kode memiliki poligon", () => {
    expect(validateGeometry(geometry, codes).querySelectorAll("path")).toHaveLength(514);
  });
  it.each(["", "<svg>", "<html/>", svg("")])("menolak SVG kosong, rusak, atau bukan SVG: %s", (value) => {
    expect(() => validateGeometry(value, ["1101"])).toThrow("Geometri peta tidak valid");
  });
  it("menolak wilayah hilang, kode asing, dan kode berulang", () => {
    for (const body of [polygon("1101"), polygon("1101") + polygon("9999"), polygon("1101") + polygon("1101")]) {
      expect(() => validateGeometry(svg(body), ["1101", "1102"])).toThrow();
    }
  });
  it.each([
    "", "M10,10", "M10,10L20,10L20,20", "M10,10L10,10L10,10Z",
    "M10,10LNaN,10L20,20Z", "M10,10L20,10LInfinity,20Z",
    "M10,10L20,10L20,20Z garbage", "M10,10L20,10L20,,20Z", "M,,10,,10L20,10L20,20Z", "M2000,10L2010,10L2010,20Z",
    "M10,10L20,10L20,20ZM10,10L20,10L20,20Z",
    "M10,10L20,10L20,20ZL30,30", "M10,10L20Z",
  ])("menolak path kosong, tak lengkap, degenerat, atau di luar kanvas: %s", (d) => {
    expect(() => validateGeometry(svg(polygon("1101", d)), ["1101"])).toThrow();
  });
  it("menolak atribut atau struktur yang menyembunyikan poligon", () => {
    for (const value of [
      svg(polygon("1101")).replace('<g id="districts">', '<g id="districts" transform="translate(9999,0)">'),
      svg(polygon("1101")).replace('fill-rule="evenodd"', 'fill-rule="evenodd" style="display:none"'),
      svg('<title>' + polygon("1101") + '</title>'),
      svg(polygon("1101")).replace("0 0 1000 415", "0 0 0 0"),
      svg(polygon("1101")).replace("<g", "<script").replace("</g>", "</script>"),
    ]) expect(() => validateGeometry(value, ["1101"])).toThrow();
  });
  it("menggagalkan pemuatan saat data valid tetapi geometri tak lengkap, lalu dapat dicoba ulang", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => research,
      text: async () => url.endsWith("regions.svg") ? svg("") : "",
    }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_DATA_SOURCE", "local");
    try {
      await expect(loadResearch(new AbortController().signal)).rejects.toThrow("Geometri peta tidak valid");
      fetchMock.mockImplementation(async () => ({ ok: true, json: async () => research, text: async () => geometry }));
      await expect(loadResearch(new AbortController().signal)).resolves.toMatchObject({ data: research, geometry });
      expect(fetchMock).toHaveBeenCalledTimes(4);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
