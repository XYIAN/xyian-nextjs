import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createFakePayments } from './fakePayments.ts';
import { createLogger } from './logger.ts';
import { createStripePayments } from './payments.ts';

const config = loadConfig();
const logger = createLogger(config.env);

const app = createApp({
    config,
    logger,
    payments: config.payments.provider === 'fake' ? createFakePayments() : createStripePayments(config.payments),
});

const server = app.listen(config.port, () => {
    logger.info(
        { port: config.port, env: config.env, payments: config.payments.provider, corsOrigins: config.corsOrigins },
        'checkout server listening'
    );
});

// Stop accepting connections, let in-flight requests finish, then exit.
const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, 'shutting down');
    server.close((err) => process.exit(err ? 1 : 0));
    setTimeout(() => process.exit(1), 10_000).unref();
};
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
