// jsdom shims for CodeMirror's drawSelection layer: jsdom's Range does not
// implement geometry APIs, and CM6 measures text via Range.getClientRects.
// Returning empty geometry is fine — layout assertions don't run in jsdom.
const emptyRect = {
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: 0,
  height: 0,
  toJSON: () => ({}),
} as DOMRect;

if (typeof Range !== "undefined") {
  Range.prototype.getClientRects = () => {
    const list = [] as unknown as DOMRectList;
    return list;
  };
  Range.prototype.getBoundingClientRect = () => emptyRect;
}
