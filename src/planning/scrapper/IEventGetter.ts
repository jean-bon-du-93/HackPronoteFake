import Event from "./Event.js";

export default interface IEventGetter {
    getEventsForDay(day: Date): Promise<Event[]>;
    getEventsForWeek(day: Date): Promise<Event[]>;

    /**
     * This is EXTREMELY slow so please use it sparingly.
     */
    getAllEvents?(): Promise<Event[]>;

    getCloseEvents(day: Date): Promise<Event[]>;
}