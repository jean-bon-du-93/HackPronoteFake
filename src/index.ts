import { config } from './config.js';
import Logger, { LoggerTypes } from './Logger.js';

import Express from 'express';
import cors from 'cors';

import ProseQueue from './planning/scrapper/queue/ProseQueue.js';
import ProseCache from './planning/scrapper/ProseCache.js';
import type IEventGetter from './planning/scrapper/IEventGetter.js';

import planning from './routes/planning.js';

const eventGetterMap = new Map<string, IEventGetter>();
config.planning.scrape.targets.forEach((proseUrl) =>
    eventGetterMap.set(
        proseUrl.id,
        new ProseCache(new ProseQueue(proseUrl.url, 1, config.planning.scrape.headlessBrowser))
    )
);

const logger = Logger.getLogger(LoggerTypes.HTTP);
const app = Express();
logger.log("Starting app")

app.use(
    cors({
        origin: '*',
    })
);

app.use('/api/planning', planning(eventGetterMap));

app.listen(config.port, () => {
    logger.log(`Server is running on port ${config.port}`);
});
