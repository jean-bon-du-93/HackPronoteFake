import z from 'zod';
import { config } from './config.js';
import colors from 'colors';

export enum LoggerTypes {
    REQUEST = 'request',
    SCRAPE = 'scraper',
    PARSER = 'parser',
    CACHE = 'cache',
    WORKER = 'worker',
    HTTP = 'http',
}

Math.max(...Object.values(LoggerTypes).map((type) => type.length));

export default class Logger {
    private static _loggers: Map<LoggerTypes, Logger> = new Map();
    private static _logOverideMessageShown: boolean = false;
    private _type: LoggerTypes;

    private constructor(type: LoggerTypes) {
        this._type = type;
        if (this.isLogOverided() && !Logger._logOverideMessageShown) {
            this.log('Logging override enabled, all logs will be shown');
            Logger._logOverideMessageShown = true;
        }
        this.debug(`Logger created for type: ${type}`);
    }

    public static getLogger(type: LoggerTypes): Logger {
        if (!this._loggers.has(type)) {
            this._loggers.set(type, new Logger(type));
        }
        return this._loggers.get(type)!;
    }

    private isLogOverided() {
        const type = z.string().pipe(z.transform((val) => val === 'true'));
        const result = type.safeParse(process.env.OVERRIDE_LOGGING);
        return result.success ? result.data : false;
    }

    private canLog(): boolean {
        if (this.isLogOverided()) {
            return true;
        }
        return config.logs.find((l) => l.type === this._type)?.enabled ?? false;
    }

    private canDebug(): boolean {
        if (this.isLogOverided()) {
            return true;
        }
        return config.logs.find((l) => l.type === this._type)?.debug ?? false;
    }

    public log(...args: any[]): void {
        if (this.canLog()) {
            console.log(
                `[${new Date().toISOString()}] [${this.getTypeForLog()}]`,
                ...args
            );
        }
    }

    public debug(...args: any[]): void {
        if (this.canLog() && this.canDebug()) {
            console.log(
                `[${new Date().toISOString()}] [${colors.cyan(this.getTypeForLog())}]`,
                ...args
            );
        }
    }

    private getTypeForLog() {
        return (
            this._type +
            ' '.repeat(
                Math.max(
                    ...Object.values(LoggerTypes).map((type) => type.length)
                ) - this._type.length
            )
        );
    }
}
