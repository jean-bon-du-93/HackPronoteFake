import { parse } from 'node-html-parser';
import Event from './Event.js';
import { dateAtMidnight } from '../../helpers.js';
import Logger, { LoggerTypes } from '../../Logger.js';

export default class ParseHtml {
    private _html: string;
    private _logger: Logger;
    constructor(html: string) {
        this._html = html;
        this._logger = Logger.getLogger(LoggerTypes.PARSER);
    }

    public parse() {
        return parse(this._html);
    }

    public setHtml(html: string) {
        this._html = html;
    }

    public getDatesOnActualPage() {
        return this.parse()
            .querySelectorAll('div.labelLegend')
            .map((el) => el.textContent)
            .slice(1, 7)
            .map((t) => t.split(' ').at(-1) as string)
            .map((d) => new Date(d.split('/').reverse().join('-')));
    }

    private findClosestDate(date: Date, dates: Date[]) {
        let closest = dates[0] as Date;
        let minDiff = Math.abs(date.getTime() - closest.getTime());

        for (const d of dates) {
            const diff = Math.abs(date.getTime() - d.getTime());
            if (diff < minDiff) {
                minDiff = diff;
                closest = d;
            }
        }

        return closest;
    }

    public getEventsForCurrentWeek() {
        const planningElement = this.parse().querySelector('div#Planning');
        const events = planningElement ? planningElement.children : [];

        return events
            .map((el) => {
                const styles = (el.getAttribute('style') as string)
                    .split(';')
                    .map((s) => s.trim());
                const leftStyle = styles.find((s) => s.startsWith('left'));
                if (!leftStyle) {
                    return null;
                }
                const pos = parseInt(
                    (leftStyle.split(':').at(-1) as string)
                        .trim()
                        .replace('px', '')
                );
                return Event.parseInformation(
                    el.text,
                    Math.floor(pos / 201),
                    this.getDatesOnActualPage()
                );
            })
            .filter((e) => e != null);
    }

    public getEventsForDay(date: Date) {
        const dateCopy = dateAtMidnight(date);
        const events = this.getEventsForCurrentWeek();
        this._logger.log(
            `Found ${events.length} events on the current page for ${dateCopy.toLocaleDateString('fr-FR')}`
        );

        return events.filter(
            (event) => event.day.getTime() === dateCopy.getTime()
        );
    }
}
