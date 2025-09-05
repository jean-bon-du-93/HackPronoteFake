import { parse } from 'yaml';
import { readFileSync } from 'fs';
import { join } from 'path';
import { number, z } from 'zod';
import { __dirname } from './helpers.js';
import { LoggerTypes } from './Logger.js';

const configPath = join(__dirname, 'config.yaml');
const configFile = readFileSync(configPath, 'utf8');

const configSchema = z.object({
    port: z.int().min(1).max(65535).default(3000),
    planning: z.object({
        scrape: z.object({
            headlessBrowser: z.boolean().default(true),
            targets: z.array(
                z.object({
                    id: z.string(),
                    url: z.url(),
                })
            ),
        }),
        cache: z.object({
            enabled: z.boolean().default(true),
            ttl: z.number().min(0).default(3600),
        }),
        worker: z.object({
            ttl: z
                .int()
                .min(1)
                .default(5 * 60), // 5 minutes
        }),
    }),
    logs: z
        .array(
            z.object({
                type: z.enum(Object.values(LoggerTypes)),
                enabled: z.boolean().default(false),
                debug: z.boolean().default(false),
            })
        )
        .refine(
            (logs) =>
                logs
                    .map((l) => l.type)
                    .every((v, i, a) => a.filter((x) => x === v).length === 1),
            {
                error: 'Log types must be unique',
            }
        )
        .pipe(
            z.transform((val) => [
                ...val,
                ...Object.values(LoggerTypes).map((type) => ({
                    type,
                    enabled: false,
                    debug: false,
                })),
            ])
        ),
});

const maybeParsedConfig = configSchema.safeParse(parse(configFile));

if (!maybeParsedConfig.success) {
    console.error('Invalid config file:');
    console.log(z.prettifyError(maybeParsedConfig.error));
    process.exit(1);
}

export const config = (
    maybeParsedConfig.success ? maybeParsedConfig.data : null
) as z.infer<typeof configSchema>;
