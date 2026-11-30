import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AdminController } from './admin.controller';
import { AppointmentsController, AppointmentsService } from './appointments';
import { AuthController } from './auth.controller';
import { JwtAuthGuard, RolesGuard } from './auth.guard';
import { config } from './config';
import { DatabaseModule } from './database';
import { PaymentGateway } from './http-client';
import { NotificationsService } from './notifications.service';
import { CheckoutController, PaymentWebhookController } from './payments.controller';
import { PublicController } from './public.controller';

@Module({
  imports: [
    DatabaseModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }]),
    JwtModule.register({
      secret: config.jwtSecret,
      signOptions: { algorithm: 'HS256', expiresIn: '15m', issuer: 'nest-clinic', audience: 'nest-clinic-api' },
      verifyOptions: { algorithms: ['HS256'], issuer: 'nest-clinic', audience: 'nest-clinic-api' },
    }),
  ],
  controllers: [
    AuthController,
    AppointmentsController,
    AdminController,
    PublicController,
    CheckoutController,
    PaymentWebhookController,
  ],
  providers: [
    AppointmentsService,
    NotificationsService,
    PaymentGateway,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
