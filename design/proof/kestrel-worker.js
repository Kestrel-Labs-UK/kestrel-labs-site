// Runs the 3D piece in a web worker, drawing to the page's canvas through an
// OffscreenCanvas. Creating the WebGL context, compiling shaders and drawing
// all happen here, so the page's main thread stays free for scrolling and input.
// The page sends a frame only after the previous one is drawn, so frames never
// queue up here.

import { createKestrel } from "./kestrel-core.js";

let kestrel = null;

self.onmessage = async ({ data }) => {
  if (data.type === "init") {
    try {
      kestrel = await createKestrel(data);
      self.postMessage({ type: "ready" });
    } catch (error) {
      self.postMessage({ type: "failed", message: String(error) });
    }
  } else if (data.type === "resize") {
    kestrel?.resize(data.width, data.height, data.dpr);
  } else if (data.type === "frame" && kestrel) {
    self.postMessage({ type: "frame", result: kestrel.frame(data) });
  }
};
