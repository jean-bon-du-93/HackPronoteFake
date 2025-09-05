import { dirname } from 'path';
import { fileURLToPath } from 'url';

export const __filename = fileURLToPath(import.meta.url);

export const __dirname = dirname(__filename);

export const dateAtMidnight = (date: Date) => {
    const newDate = new Date(date);
    newDate.setUTCHours(0, 0, 0, 0);
    return newDate;
};

export const mondayOfWeek = (date: Date) => {
    const newDate = new Date(date.getTime());
    const day = newDate.getDay() || 7;
    if (day !== 1) newDate.setHours(-24 * (day - 1));
    return dateAtMidnight(newDate);
};

export const sundayOfWeek = (date: Date) => {
    const monday = mondayOfWeek(date);
    return new Date(monday.getDate() + 6 * oneDay);
};

export const oneDay = 1000 * 60 * 60 * 24;

export const minDate = new Date(2025, 7, 20, 0, 0, 0, 0);
export const maxDate = new Date(2026, 7, 25, 0, 0, 0, 0);
