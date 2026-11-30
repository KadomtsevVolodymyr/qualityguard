import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';
import { Knex } from 'knex';
import { AuthUser, CurrentUser, Roles } from './auth.guard';
import { DB } from './database';
import { NotificationsService } from './notifications.service';

const SLOT_MS = 30 * 60 * 1000;
const BOOKING_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;

export class CreateAppointmentDto {
  @IsUUID()
  practitionerId: string;

  @IsISO8601({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/, { message: 'startsAt must include a time zone offset' })
  startsAt: string;
}

export class PageQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

const COLUMNS = [
  'id',
  'practitioner_id as practitionerId',
  'starts_at as startsAt',
  'status',
];

@Injectable()
export class AppointmentsService {
  constructor(
    @Inject(DB) private readonly db: Knex,
    private readonly notifications: NotificationsService,
  ) {}

  async book(patientId: string, dto: CreateAppointmentDto) {
    const startsAt = new Date(dto.startsAt);
    const delta = startsAt.getTime() - Date.now();
    if (startsAt.getTime() % SLOT_MS !== 0 || delta <= 0 || delta > BOOKING_WINDOW_MS) {
      throw new BadRequestException('startsAt must be a future half-hour slot within 90 days');
    }

    const practitioner = await this.db('practitioners')
      .where({ id: dto.practitionerId, active: true })
      .first('id');
    if (!practitioner) throw new NotFoundException('Practitioner not found');

    const taken = await this.db('appointments')
      .where({ practitioner_id: dto.practitionerId, starts_at: startsAt })
      .whereNot({ status: 'cancelled' })
      .first('id');
    if (taken) throw new ConflictException('This slot is already booked');

    const [created] = await this.db('appointments')
      .insert({ patient_id: patientId, practitioner_id: dto.practitionerId, starts_at: startsAt })
      .returning(COLUMNS);

    void this.notifications.sendBookingReceived(patientId, startsAt);
    return created;
  }

  listForPatient(patientId: string, { page, limit }: PageQuery) {
    return this.db('appointments')
      .select(COLUMNS)
      .where({ patient_id: patientId })
      .orderBy([{ column: 'starts_at', order: 'desc' }, { column: 'id' }])
      .limit(limit)
      .offset((page - 1) * limit);
  }

  async findOwned(id: string, patientId: string) {
    const appointment = await this.db('appointments').where({ id, patient_id: patientId }).first(COLUMNS);
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  async cancel(id: string) {
    const [updated] = await this.db('appointments')
      .where({ id })
      .whereNot({ status: 'cancelled' })
      .update({ status: 'cancelled' })
      .returning(COLUMNS);
    if (!updated) throw new NotFoundException('Active appointment not found');
    return updated;
  }
}

@Controller('appointments')
@Roles('patient')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAppointmentDto) {
    return this.appointments.book(user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.appointments.listForPatient(user.id, query);
  }

  @Get(':id')
  getOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.appointments.findOwned(id, user.id);
  }

  @Patch(':id/cancel')
  @HttpCode(200)
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.appointments.cancel(id);
  }
}
