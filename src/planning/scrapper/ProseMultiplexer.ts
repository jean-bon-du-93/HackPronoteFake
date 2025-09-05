import type IEventGetter from "./IEventGetter.js";
import ProseScrapper from "./ProseScrapper.js";
import Event from "./Event.js";

export default class ProseMultiplexer implements IEventGetter {

    constructor(private scrappers: ProseScrapper[]) {}

    async getEventsForDay(day: Date): Promise<Event[]> {
        const events = await Promise.all(
            this.scrappers.map(scrapper => scrapper.getEventsForDay(day))
        );
        return events.flat()
    }

    async getEventsForWeek(day: Date): Promise<Event[]> {
        const events = await Promise.all(
            this.scrappers.map(scrapper => scrapper.getEventsForWeek(day))
        );
        return events.flat();
    }

    async getAllEvents(): Promise<Event[]> {
        const events = await Promise.all(
            this.scrappers.map(scrapper => scrapper.getAllEvents())
        );
        return events.flat();
    }
}