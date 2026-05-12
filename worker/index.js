import * as healthHandler from "../functions/api/health.js";
import * as freeToUseSearchHandler from "../functions/api/freetouse/search.js";
import * as neteaseLyricHandler from "../functions/api/netease/lyric.js";
import * as neteasePlaylistPlayableHandler from "../functions/api/netease/playlist-playable.js";
import * as neteaseSearchPlayableHandler from "../functions/api/netease/search-playable.js";
import * as neteaseSearchHandler from "../functions/api/netease/search.js";
import * as neteaseSongHandler from "../functions/api/netease/song.js";
import * as neteaseSongDetailHandler from "../functions/api/netease/song/detail.js";
import * as neteaseUserPlaylistsHandler from "../functions/api/netease/user-playlists.js";

const ROUTES = [
  { path: "/api/health", module: healthHandler },
  { path: "/api/freetouse/search", module: freeToUseSearchHandler },
  { path: "/api/netease/lyric", module: neteaseLyricHandler },
  { path: "/api/netease/playlist-playable", module: neteasePlaylistPlayableHandler },
  { path: "/api/netease/search-playable", module: neteaseSearchPlayableHandler },
  { path: "/api/netease/search", module: neteaseSearchHandler },
  { path: "/api/netease/song/detail", module: neteaseSongDetailHandler },
  { path: "/api/netease/song", module: neteaseSongHandler },
  { path: "/api/netease/user-playlists", module: neteaseUserPlaylistsHandler },
];

function resolveHandler(routeModule, method) {
  const normalizedMethod = method.toUpperCase();
  const methodExportName = `onRequest${normalizedMethod.charAt(0)}${normalizedMethod.slice(1).toLowerCase()}`;
  if (typeof routeModule[methodExportName] === "function") {
    return routeModule[methodExportName];
  }

  if (typeof routeModule.onRequest === "function") {
    return routeModule.onRequest;
  }

  return null;
}

function buildEventContext(request, env, ctx) {
  return {
    request,
    env,
    params: {},
    waitUntil: (promise) => ctx.waitUntil(promise),
    passThroughOnException: () => {},
    data: {},
  };
}

function jsonResponse(payload, init = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }

  return new Response(JSON.stringify(payload), {
    ...init,
    headers,
  });
}

async function dispatchApiRequest(request, env, ctx) {
  const url = new URL(request.url);
  const route = ROUTES.find((candidate) => candidate.path === url.pathname);
  if (!route) {
    return jsonResponse({ error: "Not found" }, { status: 404 });
  }

  const handler = resolveHandler(route.module, request.method);
  if (!handler) {
    return jsonResponse({ error: "Method not allowed" }, { status: 405 });
  }

  return handler(buildEventContext(request, env, ctx));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return dispatchApiRequest(request, env, ctx);
    }

    return env.ASSETS.fetch(request);
  },
};
