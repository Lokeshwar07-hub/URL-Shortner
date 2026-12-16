import { httpServerHandler } from "cloudflare:node";
import mongoose from "mongoose";
import app from "../Index.js";
import { views } from "./views.generated.js";

const port = 3000;
app.listen(port);

// Workers do not expose a project filesystem for Express' normal view lookup;
// the EJS templates are precompiled into this Worker at build time instead.
app.render = function renderWorkerView(view, options, callback) {
  try {
    const renderView = views[view];
    if (!renderView) throw new Error(`EJS view not found: ${view}`);
    callback(null, renderView(options, escapeHtml));
  } catch (error) {
    callback(error);
  }
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&#34;",
    "'": "&#39;",
  })[character]);
}

const nodeHandler = httpServerHandler({ port });
let requestQueue = Promise.resolve();

export default {
  fetch(request) {
    console.info(`[worker] received ${request.method} ${new URL(request.url).pathname}`);
    const current = requestQueue.then(async () => {
      try {
        console.info("[worker] dispatching request to Express HTTP adapter");
        const response = await nodeHandler.fetch(request);
        console.info(`[worker] Express HTTP adapter returned ${response.status}`);
        return response;
      } finally {
        // MongoDB sockets belong to the current Worker invocation. Disconnect
        // before accepting the next request in this isolate.
        await mongoose.disconnect();
        globalThis.mongoConnectionPromise = null;
      }
    });
    requestQueue = current.then(() => undefined, () => undefined);
    return current;
  },
};
