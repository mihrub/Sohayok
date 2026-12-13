// Server-side settings shared by next.config.ts, src/proxy.ts and the server API helper.

/** Where the Shohayok API listens. The browser never calls it directly: /api/* is forwarded. */
export const API_ORIGIN = (process.env.SHOHAYOK_API_ORIGIN ?? 'http://127.0.0.1:4000').replace(/\/+$/, '')

/** Set by the proxy on every page request: the path and query the visitor asked for. */
export const PATH_HEADER = 'x-shohayok-path'

/** Demo mode shows the demo menu. Turn it off with SHOHAYOK_DEMO=false for a real pilot. */
export const DEMO = process.env.SHOHAYOK_DEMO !== 'false'
