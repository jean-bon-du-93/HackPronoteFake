import Event from '../Event.js';

export enum JobType {
    GET_DAY = 'GET_DAY',
    GET_WEEK = 'GET_WEEK',
    GET_ALL = 'GET_ALL',
    GET_CLOSE = 'GET_CLOSE',
}

export interface BaseJob {
    resolve: (events: Event[]) => void;
}

export interface GetAllJob extends BaseJob {
    type: JobType.GET_ALL;
}

export interface GetDayJob extends BaseJob {
    type: JobType.GET_DAY;
    date: Date;
}

export interface GetWeekJob extends BaseJob {
    type: JobType.GET_WEEK;
    date: Date;
}

export interface GetCloseJob extends BaseJob {
    type: JobType.GET_CLOSE;
    date: Date;
}

export type Job = GetAllJob | GetDayJob | GetWeekJob | GetCloseJob;
