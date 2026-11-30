import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import knex, { Knex } from 'knex';
import { config } from './config';

export const DB = Symbol('DB');

@Global()
@Module({
  providers: [
    {
      provide: DB,
      useFactory: (): Knex =>
        knex({
          client: 'pg',
          connection: { connectionString: config.databaseUrl, statement_timeout: 5000 },
          pool: { min: 2, max: 10 },
          acquireConnectionTimeout: 5000,
        }),
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DB) private readonly db: Knex) {}

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
