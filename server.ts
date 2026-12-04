import { randomUUID } from 'crypto'
import { createServer } from 'http'
import { parse } from 'url'

import apm from 'elastic-apm-node/start'
import next from 'next'
import pinoHttp from 'pino-http'

import 'next-logger'

import { rootLogger } from './utils/monitoring/logger'
import { pinoHttpSerializers } from './utils/monitoring/pinoHttpSerializers'
import { requestContext } from './utils/monitoring/requestContext'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3000')

const app = next({ dev, hostname, port, webpack: true })
const handle = app.getRequestHandler()

const pinoMiddleware = pinoHttp({
  logger: rootLogger as any,
  // request-id is set on req.headers before pinoMiddleware is invoked
  genReqId: (req) => req.headers['x-request-id'] as string,
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return 'error'
    return 'info'
  },
  customSuccessMessage: () => 'request_completed',
  customErrorMessage: () => 'request_failed',
  autoLogging: {
    ignore: (req) =>
      req.url === '/api/health' ||
      Boolean(req.url?.startsWith('/_next/static/')),
  },
  serializers: pinoHttpSerializers,
  customSuccessObject: (_req, res, val) => ({
    ...val,
    event: {
      action: res.statusCode >= 400 ? 'request_failed' : 'request_completed',
      outcome: res.statusCode >= 400 ? 'failure' : 'success',
    },
  }),
  customErrorObject: (_req, res, _err, val) => ({
    ...val,
    event: {
      action: res.statusCode >= 400 ? 'request_failed' : 'request_completed',
      outcome: res.statusCode >= 400 ? 'failure' : 'success',
    },
  }),
})

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url!, true)
    apm.setTransactionName(`${req.method} ${parsedUrl.pathname}`)

    // Compute request ID once — reused by genReqId and HTTP_REQUEST_ID store
    const requestId =
      (req.headers['x-request-id'] as string | undefined) ?? randomUUID()
    req.headers['x-request-id'] = requestId

    const store = new Map<string, unknown>()
    store.set('HTTP_REQUEST_ID', requestId)

    requestContext.run(store, () => {
      pinoMiddleware(req, res, () => handle(req, res, parsedUrl))
    })
  }).listen(port)

  rootLogger.info(
    {},
    `> Ready on http://${hostname}:${port} as ${process.env.NODE_ENV}`
  )
})
