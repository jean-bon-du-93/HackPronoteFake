import { firefox } from 'playwright';
import type { Browser, Page } from 'playwright';
import ParseHtml from './ParseHtml.js';
import type IEventGetter from './IEventGetter.js';
import Logger, { LoggerTypes } from '../../Logger.js';
import type Event from './Event.js';
import { dateAtMidnight, maxDate, minDate, oneDay } from '../../helpers.js';

export default class ProseScrapper implements IEventGetter {
    private _url: string;
    private _htmlParser: ParseHtml;
    private _browser!: Browser;
    private _page!: Page;
    private _headless: boolean;
    private _fetchedPage: boolean;
    private _logger: Logger;

    constructor(url: string, headless: boolean = true) {
        this._logger = Logger.getLogger(LoggerTypes.SCRAPE);
        if (!headless) {
            this._logger.debug('/!\\ Running in non-headless mode');
        }
        this._url = url;
        this._headless = headless;
        this._htmlParser = new ParseHtml('');
        this._fetchedPage = false;
    }

    public async cleanupAndClose() {
        this._fetchedPage = false;
        await this._page.close();
        await this._browser.close();
    }

    private async createBrowser() {
        this._logger.debug('Launching browser');
        this._browser = await firefox.launch({
            headless: this._headless,
        });
    }

    private async fetchPage(): Promise<void> {
        await this.createBrowser();
        this._logger.debug('Opening page');
        this._page = await this._browser.newPage();
        try {
            await this._page.goto(this._url);
        } catch (error) {
            this._logger.log(`Error fetching page: ${error}`);
            await this._browser.close();
            return this.fetchPage();
        }

        await this._page.waitForSelector('div#Planning', {
            timeout: 60_000,
        });
    }

    private async findButtonIdClicked() {
        const buttonPressed: string[] = (await this._page.evaluate(() =>
            Array.from(
                document.querySelectorAll('.x-btn-pressed').values()
            ).map((btn) => btn.getAttribute('id'))
        )) as string[];

        return parseInt(
            (buttonPressed.at(-1) as string).split('-').at(-1) as string
        );
    }

    private async clickButtonId(page: Page, id: number) {
        const targetId = `#x-auto-${id}`;
        const rawRangeIds = await page.evaluate(() => {
            const line = document.getElementById('x-auto-26') as HTMLElement;
            const childs = Array.from(line.childNodes.values());
            const ids = [
                (childs.at(0) as HTMLElement).getAttribute('id') as string,
                (childs.at(-1) as HTMLElement).getAttribute('id') as string,
            ];
            return ids;
        });
        const rangeIds = rawRangeIds.map((r) =>
            parseInt(r.split('-').at(-1) as string)
        );

        if (id > (rangeIds[1] as number) || id < (rangeIds[0] as number)) {
            this._logger.log(
                `Button ${targetId} is out of range, was trying ${id}`
            );
            return;
        }

        await page.click(targetId);
        await page.waitForSelector('.gwt-PopupPanel', { state: 'detached' });
    }

    private async nextDate() {
        const btnToClick = (await this.findButtonIdClicked()) + 1;
        await this.clickButtonId(this._page, btnToClick);
    }

    private async previousDate() {
        const btnToClick = (await this.findButtonIdClicked()) - 1;
        await this.clickButtonId(this._page, btnToClick);
    }

    private async goToDate(date: Date): Promise<void> {
        if (date <= minDate || date >= maxDate) {
            this._logger.log(
                `Date ${date.toLocaleString('fr-FR')} is out of bounds, limiting it`
            );
            date = date < minDate ? minDate : maxDate;
        }

        this._logger.log(`Navigating to ${date.toLocaleString('fr-FR')}`);
        await this.updateParser();

        const dateCopy = dateAtMidnight(date);

        const dates = this._htmlParser.getDatesOnActualPage();
        const firstDate = dates.shift() as Date;
        const lastDate = new Date((dates.pop() as Date).getTime() + oneDay);

        if (date.getDay() === 0) {
            return;
        }
        // this._logger.log(
        //     `From ${firstDate.toLocaleString('fr-FR')} to ${lastDate.toLocaleString('fr-FR')} (Target: ${date.toLocaleString('fr-FR')})`
        // );

        if (
            firstDate.getTime() <= dateCopy.getTime() &&
            lastDate.getTime() >= dateCopy.getTime()
        ) {
            return;
        } else if (dateCopy.getTime() < firstDate.getTime()) {
            await this.previousDate();
        } else {
            await this.nextDate();
        }
        return await this.goToDate(date);
    }

    private async getContent() {
        if (!this._fetchedPage) {
            await this.fetchPage();
            this._fetchedPage = true;
        }
        const html = await this._page?.content();
        return html;
    }

    private async updateParser() {
        const html = await this.getContent();
        this._htmlParser.setHtml(html);
    }

    public async getEventsForDay(day: Date) {
        if (day.getDay() === 0) return [];
        await this.goToDate(day);
        await this.updateParser();
        return this._htmlParser.getEventsForDay(day);
    }

    public async getEventsForWeek(day: Date) {
        await this.goToDate(day);
        await this.updateParser();
        return this._htmlParser.getEventsForCurrentWeek();
    }

    public async getAllEvents() {
        const date = new Date();
        await this.goToDate(date);
        await this.updateParser();

        const events: Event[] = [];

        while (
            this._htmlParser
                .getDatesOnActualPage()
                .map((d) => d.getTime())
                .includes(maxDate.getTime())
        ) {
            const weekEvents = this._htmlParser.getEventsForCurrentWeek();
            events.push(...weekEvents);
            await this.nextDate();
            await this.updateParser();
        }

        return events;
    }
    /**
     * Get events that are close to the specified day.
     * @deprecated Use getEventsForWeek instead.
     */
    public async getCloseEvents(day: Date) {
        return this.getEventsForWeek(day);
    }
}
