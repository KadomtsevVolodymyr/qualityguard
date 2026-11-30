import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Query,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Matches } from 'class-validator';
import { Knex } from 'knex';
import { PageQuery } from './appointments';
import { Public } from './auth.guard';
import { DB } from './database';

class DayQuery {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/)
  date: string;
}

const PROFILE = ['id', 'display_name as displayName', 'specialty', 'fee_cents as feeCents', 'currency'];

@Public()
@Controller()
export class PublicController {
  constructor(@Inject(DB) private readonly db: Knex) {}

  @Get('practitioners')
  list(@Query() { page, limit }: PageQuery) {
    return this.db('practitioners')
      .select(PROFILE)
      .where({ active: true })
      .orderBy(['display_name', 'id'])
      .limit(limit)
      .offset((page - 1) * limit);
  }

  @Get('practitioners/:id')
  async profile(@Param('id', ParseUUIDPipe) id: string) {
    const practitioner = await this.db('practitioners').where({ id, active: true }).first(PROFILE);
    if (!practitioner) throw new NotFoundException('Practitioner not found');
    return practitioner;
  }

  @Get('practitioners/:id/busy')
  async busySlots(@Param('id', ParseUUIDPipe) id: string, @Query() { date }: DayQuery) {
    const result = await this.db.raw(
      `SELECT starts_at AS "startsAt" FROM appointments
       WHERE practitioner_id = ? AND status <> 'cancelled'
         AND starts_at >= (?::date)::timestamp AT TIME ZONE 'UTC'
         AND starts_at < (?::date + 1)::timestamp AT TIME ZONE 'UTC'
       ORDER BY starts_at LIMIT 48`,
      [id, date, date],
    );
    return result.rows;
  }

  @Get('health/live')
  live() {
    return { status: 'ok' };
  }

  @Get('health/ready')
  async ready() {
    try {
      await this.db.raw('SELECT 1').timeout(2000);
    } catch {
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
