/**
 * Offline check for the panel's request guard: no DSH process needed.
 * Run with `node test-guard.mjs`.
 */

import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Keep the plugin's diag/state writes out of the real home directory: its
// constants are computed when the module is imported.
const home = mkdtempSync(join(tmpdir(), 'capability-trimmer-guard-'))
process.env.USERPROFILE = home
process.env.HOME = home

const { apply } = await import('./index.js')

const routes = []
const ctx = {
  webServer: { host: '127.0.0.1', register: (route) => routes.push(route) },
  on() {},
  get() {
    return undefined
  },
  inject() {
    return { dispose() {} }
  },
  effect(fn) {
    return fn()
  },
  agents: { list: () => [] },
  logger: { warn() {} },
}

apply(ctx)
assert.equal(routes.length, 1, 'apply() registers one route')

const handler = routes[0].handler

function call(headers, url = '/capability-trimmer/not-a-route', method = 'GET') {
  const res = {
    status: 0,
    body: '',
    writeHead(status) {
      this.status = status
    },
    end(body) {
      this.body = body ?? ''
    },
  }
  const req = {
    method,
    url,
    headers,
    socket: {},
    async *[Symbol.asyncIterator]() {},
  }
  return handler(req, res).then(() => res)
}

// A same-origin request from the DSH page reaches routing; an unknown path
// answers 404, which proves the guard let it through.
const allowed = await call({ host: '127.0.0.1:57925' })
assert.equal(allowed.status, 404, 'loopback host passes the guard')

// DNS rebinding: a page served from another name cannot use this route.
const badHost = await call({ host: 'evil.example.com' })
assert.equal(badHost.status, 403, 'non-loopback host is refused')

// Cross-site browser request.
const crossSite = await call({ host: '127.0.0.1:57925', 'sec-fetch-site': 'cross-site' })
assert.equal(crossSite.status, 403, 'sec-fetch-site: cross-site is refused')

const badOrigin = await call({ host: '127.0.0.1:57925', origin: 'https://evil.example.com' })
assert.equal(badOrigin.status, 403, 'foreign Origin is refused')

const nullOrigin = await call({ host: '127.0.0.1:57925', origin: 'null' })
assert.equal(nullOrigin.status, 403, 'opaque Origin is refused')

const sameOrigin = await call({ host: '127.0.0.1:57925', origin: 'http://127.0.0.1:57925' })
assert.equal(sameOrigin.status, 404, 'matching Origin passes')

console.log('ok: loopback + same-origin passes; foreign host, cross-site, foreign/opaque origin refused')
