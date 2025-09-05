import { dateAtMidnight } from '../../helpers.js';
import Students from './Students.js';

const regexTeacher = new RegExp('[A-Z ]*\\s\\s\\s[A-Z ]*');

export default class Event {
    private _start: Date;
    private _end: Date;
    private _location: string;
    private _title: string;
    private _students: string[];
    private _teachers: string[];

    constructor(
        start: Date,
        end: Date,
        location: string,
        title: string,
        students: string[],
        teachers: string[]
    ) {
        this._start = start;
        this._end = end;
        this._location = location;
        this._title = title;
        this._students = students;
        this._teachers = teachers;
    }

    public get start(): Date {
        return this._start;
    }

    public get end(): Date {
        return this._end;
    }

    public get location(): string {
        return this._location;
    }

    public get title(): string {
        return this._title;
    }

    public get students(): string[] {
        return this._students;
    }

    public get teachers(): string[] {
        return this._teachers;
    }

    public get day(): Date {
        return dateAtMidnight(this._start);
    }

    public static parseInformation(text: string, column: number, days: Date[]) {
        const day = days.at(column);

        const splittedText: string[] = text.split('\n');

        if (!day) {
            throw new Error('Day not found');
        }

        const hours = (splittedText.pop() as string)
            .split('-')
            .map((h) => h.replace('h', ':').trim());

        const startDate = new Date(
            `${day.getMonth() + 1}-${day.getDate()}-${day.getFullYear()} ${hours.at(0)}`
        );
        const endDate = new Date(
            `${day.getMonth() + 1}-${day.getDate()}-${day.getFullYear()} ${hours.at(1)}`
        );

        const title = splittedText.shift() as string;
        const location = [
            splittedText.shift(),
            splittedText.shift(),
        ] as string[];

        const teachers: string[] = splittedText.filter((l) =>
            regexTeacher.test(l)
        );

        const students: string[] = splittedText.filter(
            (l) => !regexTeacher.test(l)
        );

        return new Event(
            startDate,
            endDate,
            location.join(' / '),
            title,
            students,
            teachers
        );
    }

    public toJson() {
        return {
            start: this._start.getTime(),
            end: this._end.getTime(),
            location: this._location,
            title: this._title,
            students: this._students,
            teachers: this._teachers,
        };
    }

    public toPrettyJson() {
        return {
            start: this._start.toLocaleString('fr-FR'),
            end: this._end.toLocaleString('fr-FR'),
            location: this._location,
            title: this._title,
            students: this._students,
            teachers: this._teachers,
        };
    }
}
