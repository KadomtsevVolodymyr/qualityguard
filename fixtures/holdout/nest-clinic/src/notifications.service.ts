import { Inject, Injectable, Logger } from '@nestjs/common';
import { Knex } from 'knex';
import { config } from './config';
import { DB } from './database';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@Inject(DB) private readonly db: Knex) {}

  sendBookingReceived(patientId: string, startsAt: Date): Promise<void> {
    return this.send(patientId, `We received your booking for ${startsAt.toISOString()}.`);
  }

  sendPaymentReceipt(patientId: string, amountCents: number, currency: string): Promise<void> {
    return this.send(patientId, `Payment of ${(amountCents / 100).toFixed(2)} ${currency} received.`);
  }

  private async send(patientId: string, message: string): Promise<void> {
    try {
      const patient = await this.db('users').where({ id: patientId }).first('phone', 'full_name');
      if (!patient) return;
      this.logger.log(`Sending SMS to ${patient.full_name} at ${patient.phone}`);
      const response = await fetch(`${config.smsApiUrl}/messages`, {
        method: 'POST',
        headers: { authorization: `Bearer ${config.smsApiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ to: patient.phone, text: message }),
      });
      if (!response.ok) {
        this.logger.warn(`SMS provider returned ${response.status} for user ${patientId}`);
      }
    } catch (error) {
      this.logger.error(`SMS delivery failed for user ${patientId}: ${(error as Error).name}`);
    }
  }
}
