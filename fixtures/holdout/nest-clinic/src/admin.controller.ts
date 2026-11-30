import { Controller, Get, Inject, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { Knex } from 'knex';
import { AppointmentsService } from './appointments';
import { Roles } from './auth.guard';
import { DB } from './database';

class AdminListQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 25;
}

@Controller('admin/appointments')
@Roles('admin')
export class AdminController {
  constructor(
    @Inject(DB) private readonly db: Knex,
    private readonly appointments: AppointmentsService,
  ) {}

  @Get()
  list(@Query() { page, limit }: AdminListQuery) {
    return this.db('appointments as a')
      .join('users as u', 'u.id', 'a.patient_id')
      .join('practitioners as p', 'p.id', 'a.practitioner_id')
      .select(
        'a.id',
        'a.starts_at as startsAt',
        'a.status',
        'u.full_name as patientName',
        'p.display_name as practitionerName',
      )
      .orderBy([{ column: 'a.starts_at' }, { column: 'a.id' }])
      .limit(limit)
      .offset((page - 1) * limit);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.appointments.cancel(id);
  }
}
