import { config } from '../../config.js';
import {
    dateAtMidnight,
    maxDate,
    minDate,
    mondayOfWeek,
    oneDay,
    sundayOfWeek,
} from '../../helpers.js';
import Logger, { LoggerTypes } from '../../Logger.js';
import Event from './Event.js';
import type IEventGetter from './IEventGetter.js';

export default class ProseCache implements IEventGetter {
    private _cache: Map<number, { events: Event[]; timeout: number }>;
    private _scrapper: IEventGetter;
    private _logger: Logger;

    constructor(scrapper: IEventGetter) {
        this._cache = new Map();
        this._scrapper = scrapper;
        this._logger = Logger.getLogger(LoggerTypes.CACHE);
    }

    public async getEventsForDay(day: Date): Promise<Event[]> {
        if (!config.planning.cache.enabled) {
            return this._scrapper.getEventsForDay(dateAtMidnight(day));
        }
        const dateKey = dateAtMidnight(day);

        if (
            dateKey.getTime() > maxDate.getTime() ||
            dateKey.getTime() < minDate.getTime()
        ) {
            this._logger.log(
                `Date ${dateKey.toLocaleString('fr-FR')} is out of bounds, no events available`
            );
            return [];
        }

        this._logger.log(
            `Searching cache for ${dateAtMidnight(day).toLocaleString('fr-FR')}`
        );

        if (this._cache.has(dateKey.getTime())) {
            this._logger.log(
                `Cache hit for ${dateKey.toLocaleString('fr-FR')}`
            );
            const cacheContent = this._cache.get(dateKey.getTime())!;
            if (cacheContent.timeout > Date.now()) {
                return cacheContent.events;
            } else {
                this._logger.log(
                    `Cache expired for ${dateKey.toLocaleString('fr-FR')}, updating it`
                );
                await this.cacheEventForWeek(day);
                return this._cache.get(dateKey.getTime())!.events;
            }
        }
        this._logger.log(`Cache miss for ${dateKey.toLocaleString('fr-FR')}`);
        await this.cacheEventForWeek(day);
        return this._cache.get(dateKey.getTime())!.events;
    }

    private async cacheEventForWeek(day: Date) {
        const dateKey = dateAtMidnight(day);
        const events = await this._scrapper.getEventsForWeek(dateKey);
        
        const week: Date[] | [Date] = [mondayOfWeek(dateKey)];
        for (let i = 1; i < 7; i++) {
            week.push(new Date(week[0].getTime() + i * oneDay));
        }

        const startMap = new Map<number, Event[]>();
        week.forEach((d) => startMap.set(d.getTime(), []));

        const mapOfEvents = events.reduce((map, ev) => {
            const day = ev.day;
            if (map.has(day.getTime())) {
                map.get(day.getTime())!.push(ev);
            } else {
                map.set(day.getTime(), [ev]);
            }
            return map;
        }, startMap);
        
        Array.from(mapOfEvents.keys()).forEach((d) => {
            this._cache.set(d, {
                events: mapOfEvents.get(d)!,
                timeout: Date.now() + config.planning.cache.ttl * 1000,
            });
        });
    }

    public async getEventsForWeek(day: Date): Promise<Event[]> {
        const startOfWeek = dateAtMidnight(day);
        startOfWeek.setTime(
            startOfWeek.getTime() - (startOfWeek.getDay() - 1) * oneDay
        );
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 7);

        const dates = new Array(6)
            .fill(0)
            .map((v, i) => i)
            .map((i) => {
                const date = new Date(startOfWeek);
                date.setTime(date.getTime() + (i + 1) * oneDay);
                return date;
            });

        //this._logger.log(dates);
        const events = await Promise.all(
            dates.map((d) => this.getEventsForDay(d))
        );

        //this._logger.log(events);

        return events.flat();
    }

    /**
     * Get all events from the cache or the scrapper
     * @returns An array of events
     */
    public async getAllEvents(): Promise<Event[]> {
        const startOfWeek = dateAtMidnight(new Date());
        startOfWeek.setTime(
            startOfWeek.getTime() - (startOfWeek.getDay() - 1) * oneDay
        );
        this._logger.log('Start of week', startOfWeek);

        const dates = [minDate];
        while ((dates.at(-1) as Date).getTime() < maxDate.getTime()) {
            const nextDate = new Date(dates.at(-1)!);
            nextDate.setDate(nextDate.getDate() + 1);
            dates.push(nextDate);
        }

        const events = await Promise.all(
            dates.map((d) => this.getEventsForDay(d))
        );

        //this._logger.log(events);

        return events.flat();
    }

    public async getCloseEvents(day: Date): Promise<Event[]> {
        const startOfWeek = dateAtMidnight(day);
        startOfWeek.setTime(
            startOfWeek.getTime() - (startOfWeek.getDay() - 1) * oneDay
        );
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 7);

        const dates = new Array(30)
            .fill(0)
            .map((v, i) => i)
            .map((i) => {
                const date = new Date(startOfWeek);
                date.setTime(date.getTime() + i * oneDay);
                return date;
            });

        //this._logger.log(dates);
        const events = await Promise.all(
            dates.map((d) => this.getEventsForDay(d))
        );

        //this._logger.log(events);

        return events.flat();
    }
}
