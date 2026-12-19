import { handleEvent } from 'flareact'
import { processCronTrigger } from './src/functions/cronTrigger'

/**
 * The DEBUG flag will do two things that help during development:
 * 1. we will skip caching on the edge, which makes it easier to
 *    debug.
 * 2. we will return an error message on exception in your Response rather
 *    than the default 404.html page.
 */
const DEBUG = false

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "script-src 'self' 'unsafe-inline'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; '),
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '0',
}

function addSecurityHeaders(response) {
  const headers = new Headers(response.headers)

  Object.entries(SECURITY_HEADERS).forEach(([name, value]) => {
    headers.set(name, value)
  })

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

async function handleFetch(event) {
  const isHeadRequest = event.request.method === 'HEAD'
  let workerEvent = event

  if (isHeadRequest) {
    workerEvent = {
      request: new Request(event.request, { method: 'GET' }),
      waitUntil: event.waitUntil.bind(event),
    }
  }

  try {
    const response = await handleEvent(
      workerEvent,
      require.context('./pages/', true, /\.js$/),
      DEBUG,
    )
    const securedResponse = addSecurityHeaders(response)

    if (isHeadRequest) {
      const headers = new Headers(securedResponse.headers)
      headers.delete('Content-Length')

      return new Response(null, {
        status: securedResponse.status,
        statusText: securedResponse.statusText,
        headers,
      })
    }

    return securedResponse
  } catch (error) {
    const message = DEBUG
      ? error.message || error.toString()
      : 'Internal Error'

    return addSecurityHeaders(new Response(message, { status: 500 }))
  }
}

addEventListener('fetch', (event) => {
  event.respondWith(handleFetch(event))
})

addEventListener('scheduled', (event) => {
  event.waitUntil(processCronTrigger(event))
})
