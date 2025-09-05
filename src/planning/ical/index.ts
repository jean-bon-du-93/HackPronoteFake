import Event from '../scrapper/Event.js';
import ical from 'ical-generator';

export const createIcal = (events: Event[]) => {
    const cal = ical({ name: 'Prose2Ical' });

    events.forEach((ev) => {
        const icalEvent = cal.createEvent({
            start: ev.start,
            end: ev.end,
            summary: ev.title,
            location: ev.location,
            //organizer: {name: "Prose2Ical"}
        });
        [...ev.teachers, ...ev.students].map(person => icalEvent.createAttendee({name: person, email: 'noreply@example.com'}))
    });
    return cal;
};