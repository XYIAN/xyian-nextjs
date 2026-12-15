import { pino } from 'pino';

export const createLogger = (env: string) =>
    pino({
        level: env === 'test' ? 'silent' : (process.env.LOG_LEVEL ?? 'info'),
        // Never write credentials or signatures to logs.
        redact: ['req.headers.authorization', 'req.headers.cookie', 'req.headers["stripe-signature"]'],
    });

export type Logger = ReturnType<typeof createLogger>;
