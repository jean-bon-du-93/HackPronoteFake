import Observable from './Observable.js';
import ObservableValue from './ObservableValue.js';
import { JobType } from './Job.js';
import type { Job } from './Job.js';
import ProseScrapper from '../ProseScrapper.js';
import Logger, { LoggerTypes } from '../../../Logger.js';
import { config } from '../../../config.js';

export default class ProseQueueWorker extends Observable<ProseQueueWorker> {
    private static instanceCount = 0;
    private _instanceId: number;
    private _scrapper: ProseScrapper;
    private _logger: Logger;
    private _timeout: NodeJS.Timeout | null = null;

    private _job: ObservableValue<Job | null>;

    constructor(url: string, headless: boolean = true) {
        super();
        this._logger = Logger.getLogger(LoggerTypes.WORKER);
        this._scrapper = new ProseScrapper(url, headless);
        this._instanceId = ProseQueueWorker.instanceCount++;

        this._job = new ObservableValue<Job | null>(null);
        this._job.addListener(async (job: Job | null) => {
            if (job !== null) {
                this._logger.debug(`Worker ${this._instanceId} received job ${job.type} with ${job.type !== JobType.GET_ALL ? `date : ${job.date.toLocaleString('fr-FR')}`: 'no args'}`);
                await this.processJob(job);
                this._logger.debug(`Worker ${this._instanceId} finished job ${job.type}`);
            }
        });
    }

    private async processJob(job: Job): Promise<void> {
        switch (job.type) {
            case JobType.GET_ALL:
                const allEvents = await this._scrapper.getAllEvents();
                job.resolve(allEvents);
                break;
            case JobType.GET_DAY:
                const dayEvents = await this._scrapper.getEventsForDay(
                    job.date
                );
                job.resolve(dayEvents);
                break;
            case JobType.GET_WEEK:
                const weekEvents = await this._scrapper.getEventsForWeek(
                    job.date
                );
                job.resolve(weekEvents);
                break;
            case JobType.GET_CLOSE:
                const closeEvents = await this._scrapper.getCloseEvents(
                    job.date
                );
                job.resolve(closeEvents);
        }
        this.notify(this);
        if (this._timeout) {
            clearTimeout(this._timeout);
        }
        this._timeout = setTimeout(async () => {
            await this._scrapper.cleanupAndClose();
            this._logger.log(`Worker ${this._instanceId} closed its browser due to inactivity`);
        }, config.planning.worker.ttl * 1000); // 5 minutes
    }

    public isWorking(): boolean {
        return this._job.get() !== null;
    }

    public receiveJob(job: Job): void {
        if (this._job !== null) {
            this._job.set(job);
        } else {
            throw new Error('Worker is busy');
        }
    }
}
