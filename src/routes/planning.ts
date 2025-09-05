import { createIcal } from '../planning/ical/index.js';
import Logger, { LoggerTypes } from '../Logger.js';
import type IEventGetter from '../planning/scrapper/IEventGetter.js';
import Express from 'express';
import { maxDate, minDate } from '../helpers.js';

export default (eventGetterMap: Map<string, IEventGetter>) => {
    const logger = Logger.getLogger(LoggerTypes.HTTP);

    const router = Express.Router();

    router.get('/', async (_, res) => {
        res.json({ error: false, groups: Array.from(eventGetterMap.keys()) });
    });

    router.get(
        '/json/:id/week',
        async (
            req: Express.Request<
                { id: string },
                {},
                {},
                {
                    timestamp?: string;
                    day?: string;
                    month?: string;
                    year?: string;
                    readable?: boolean;
                }
            >,
            res: Express.Response
        ) => {
            const id = req.params.id;
            let timestamp: number;
            if (req.query.timestamp) {
                timestamp = parseInt(req.query.timestamp);
                logger.debug(
                    `Using timestamp from query: ${timestamp}, date: ${new Date(timestamp).toLocaleString('fr-FR')}`
                );
            } else {
                timestamp = Date.now();
            }
            if (eventGetterMap.has(id)) {
                const prose2ical = eventGetterMap.get(id)!;
                const events = await prose2ical.getEventsForWeek(
                    new Date(timestamp)
                );
                res.json({
                    error: false,
                    events: events.map((e) =>
                        req.query.readable ? e.toPrettyJson() : e.toJson()
                    ),
                });
            } else {
                res.status(404).json({
                    error: true,
                    message: 'Group not found',
                });
            }
        }
    );

    router.get(
        '/json/:id/day',
        async (
            req: Express.Request<
                { id: string },
                {},
                {},
                {
                    timestamp?: string;
                    day?: string;
                    month?: string;
                    year?: string;
                    readable?: boolean;
                }
            >,
            res: Express.Response
        ) => {
            const id = req.params.id;
            let timestamp: number;

            if (req.query.timestamp) {
                timestamp = parseInt(req.query.timestamp);
                logger.debug(`Using timestamp from query: ${timestamp}`);
            } else if (req.query.day && req.query.month && req.query.year) {
                const { day, month, year } = req.query;
                try {
                    const { intDay, intMonth, intYear } = {
                        intDay: parseInt(day),
                        intMonth: parseInt(month),
                        intYear: parseInt(year),
                    };
                } catch (error) {
                    return res.json({
                        error: true,
                        message: 'Invalid date format',
                    });
                }
                timestamp = new Date(
                    `${year}-${month}-${parseInt(day) + 1}`
                ).getTime();
                logger.debug(`Using date from query: ${timestamp}`);
            } else {
                timestamp = Date.now();
            }

            if (
                timestamp >= maxDate.getTime() ||
                timestamp <= minDate.getTime()
            ) {
                logger.debug(
                    timestamp,
                    new Date(timestamp).toLocaleString('fr-FR'),
                    minDate.getTime(),
                    maxDate.getTime()
                );
                return res.json({ error: true, message: 'Date out of bounds' });
            }

            const date = new Date(timestamp);
            if (eventGetterMap.has(id)) {
                const prose2ical = eventGetterMap.get(id)!;
                const events = await prose2ical.getEventsForDay(date);
                res.json({
                    error: false,
                    events: events.map((e) =>
                        req.query.readable ? e.toPrettyJson() : e.toJson()
                    ),
                });
            } else {
                res.status(404).json({
                    error: true,
                    message: 'Group not found',
                });
            }
        }
    );

    router.get(
        '/json/:id/close',
        async (
            req: Express.Request<
                { id: string },
                {},
                {},
                { readable?: boolean }
            >,
            res: Express.Response
        ) => {
            const id = req.params.id;
            logger.log(
                `Send in readeable form ? ${req.query.readable ? 'Yes' : 'No'} raw: ${req.query.readable}`
            );
            if (eventGetterMap.has(id)) {
                const prose2ical = eventGetterMap.get(id)!;
                const events = await prose2ical.getCloseEvents(new Date());
                res.json({
                    error: false,
                    events: events.map((e) =>
                        req.query.readable ? e.toPrettyJson() : e.toJson()
                    ),
                });
            } else {
                res.status(404).json({
                    error: true,
                    message: 'Group not found',
                });
            }
        }
    );

    router.get(
        '/ical/:id',
        async (req: Express.Request<{ id: string }>, res: Express.Response) => {
            const id = req.params.id;
            if (eventGetterMap.has(id)) {
                const prose2ical = eventGetterMap.get(id)!;
                const events = await prose2ical.getCloseEvents(new Date());
                logger.debug(`Events fetched, making ical`);
                const ical = createIcal(events);
                res.writeHead(200, {
                    'Content-Disposition':
                        'attachment; filename="calendar.ics"',
                    'Content-Type': 'text/calendar; charset=utf-8',
                });
                res.end(ical.toString());
            } else {
                res.status(404).json({
                    error: true,
                    message: 'Group not found',
                });
            }
        }
    );

    return router;
};
