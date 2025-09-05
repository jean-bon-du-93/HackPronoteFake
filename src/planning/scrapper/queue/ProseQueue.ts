import Event from '../Event.js';
import type IEventGetter from '../IEventGetter.js';
import ProseQueueWorker from './ProseQueueWorker.js';
import { JobType } from './Job.js';
import type { Job } from './Job.js';

export default class ProseQueue implements IEventGetter {
    private _workers: ProseQueueWorker[] = [];
    private _queue: Job[] = [];

    constructor(url: string, workerCount: number, headless: boolean = true) {
        for (let i = 0; i < workerCount; i++) {
            const worker = new ProseQueueWorker(url, headless);
            worker.addListener(this.onEndOfJob.bind(this, worker));
            this._workers.push(worker);
        }
    }

    private asignJob(job: Job): void {
        const worker = this.getFirstIdleWorker();
        if (worker) {
            worker.receiveJob(job);
        } else {
            this._queue.push(job);
        }
    }

    private getFirstIdleWorker(): ProseQueueWorker | null {
        for (const worker of this._workers) {
            if (!worker.isWorking()) {
                return worker;
            }
        }
        return null;
    }

    private onEndOfJob(worker: ProseQueueWorker): void {
        if (this._queue.length > 0) {
            const job = this._queue.shift();
            if (job) {
                worker.receiveJob(job);
            }
        }
    }

    public async getEventsForDay(day: Date): Promise<Event[]> {
        const events = await new Promise<Event[]>((resolve) => {
            this.asignJob({
                type: JobType.GET_DAY,
                date: day,
                resolve: (events: Event[]) => {
                    resolve(events);
                },
            });
        });
        return events;
    }

    public async getEventsForWeek(day: Date): Promise<Event[]> {
        const events = await new Promise<Event[]>((resolve) => {
            this.asignJob({
                type: JobType.GET_WEEK,
                date: day,
                resolve: (events: Event[]) => {
                    resolve(events);
                },
            });
        });
        return events;
    }

    public async getAllEvents(): Promise<Event[]> {
        const events = await new Promise<Event[]>((resolve) => {
            this.asignJob({
                type: JobType.GET_ALL,
                resolve: (events: Event[]) => {
                    resolve(events);
                },
            });
        });
        return events;
    }

    public async getCloseEvents(day: Date): Promise<Event[]> {
        const events = await new Promise<Event[]>((resolve) => {
            this.asignJob({
                type: JobType.GET_CLOSE,
                date: day,
                resolve: (events: Event[]) => {
                    resolve(events);
                },
            });
        });
        return events;
    }
}
