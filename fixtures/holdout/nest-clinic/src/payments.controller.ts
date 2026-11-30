import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  RawBodyRequest,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { isUUID, IsInt, Max, Min } from 'class-validator';
import { createHmac, timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { Knex } from 'knex';
import { AppointmentsService } from './appointments';
import { AuthUser, CurrentUser, Public, Roles } from './auth.guard';
import { config } from './config';
import { DB } from './database';
import { PaymentGateway } from './http-client';
import { NotificationsService } from './notifications.service';

const SIGNATURE_TOLERANCE_SECONDS = 300;

class CheckoutDto {
  @IsInt()
  @Min(100)
  @Max(1_000_000)
  amountCents: number;
}

interface PaymentEvent {
  id: string;
  type: string;
  data: { paymentId: string; appointmentId: string; amountCents: number; currency: string };
}

@Controller('appointments/:id/checkout')
@Roles('patient')
export class CheckoutController {
  constructor(
    @Inject(DB) private readonly db: Knex,
    private readonly appointments: AppointmentsService,
    private readonly gateway: PaymentGateway,
  ) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  async create(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckoutDto,
  ) {
    const appointment = await this.appointments.findOwned(id, user.id);
    if (appointment.status !== 'pending_payment') {
      throw new ConflictException('Appointment is not awaiting payment');
    }
    const practitioner = await this.db('practitioners')
      .where({ id: appointment.practitionerId })
      .first('currency');

    return this.gateway.createCheckout({
      appointmentId: id,
      amountCents: dto.amountCents,
      currency: practitioner.currency,
    });
  }
}

@Controller('webhooks/payments')
export class PaymentWebhookController {
  constructor(
    @Inject(DB) private readonly db: Knex,
    private readonly notifications: NotificationsService,
  ) {}

  @Public()
  @Post()
  @HttpCode(200)
  async receive(@Req() request: RawBodyRequest<Request>, @Headers('x-pay-signature') signature?: string) {
    this.verifySignature(request.rawBody, signature);
    const event = request.body as PaymentEvent;
    if (event.type !== 'payment.succeeded') return { received: true };

    const data = event.data;
    if (
      !data ||
      !isUUID(data.appointmentId) ||
      !Number.isInteger(data.amountCents) ||
      data.amountCents <= 0 ||
      typeof data.paymentId !== 'string' ||
      !/^[A-Z]{3}$/.test(data.currency)
    ) {
      throw new BadRequestException('Malformed event');
    }
    const appointment = await this.db('appointments')
      .where({ id: data.appointmentId })
      .first('patient_id', 'starts_at');
    if (!appointment) return { received: true };

    await this.db.transaction(async (trx) => {
      await trx('payments').insert({
        appointment_id: data.appointmentId,
        provider_payment_id: data.paymentId,
        amount_cents: data.amountCents,
        currency: data.currency,
      });
      await trx('appointments')
        .where({ id: data.appointmentId, status: 'pending_payment' })
        .update({ status: 'confirmed' });
    });

    void this.notifications.sendPaymentReceipt(appointment.patient_id, data.amountCents, data.currency);
    return { received: true };
  }

  private verifySignature(rawBody: Buffer | undefined, header: string | undefined): void {
    const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(header ?? '');
    if (!rawBody || !match) throw new UnauthorizedException();
    const [, timestamp, received] = match;
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) {
      throw new UnauthorizedException();
    }
    const expected = createHmac('sha256', config.paymentWebhookSecret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest();
    if (!timingSafeEqual(expected, Buffer.from(received, 'hex'))) throw new UnauthorizedException();
  }
}
