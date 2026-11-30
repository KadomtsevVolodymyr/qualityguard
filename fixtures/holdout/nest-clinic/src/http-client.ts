import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { config } from './config';

const DEFAULT_TIMEOUT_MS = 8000;

export async function outboundJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Upstream responded with status ${response.status}`);
  return (await response.json()) as T;
}

export interface CheckoutRequest {
  appointmentId: string;
  amountCents: number;
  currency: string;
}

@Injectable()
export class PaymentGateway {
  private readonly logger = new Logger(PaymentGateway.name);

  async createCheckout(request: CheckoutRequest): Promise<{ checkoutUrl: string }> {
    try {
      const session = await outboundJson<{ url?: unknown }>(`${config.paymentApiUrl}/v1/checkouts`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${config.paymentApiKey}`,
          'content-type': 'application/json',
          'idempotency-key': `checkout-${request.appointmentId}-${request.amountCents}`,
        },
        body: JSON.stringify({
          reference: request.appointmentId,
          amount: request.amountCents,
          currency: request.currency,
          return_url: config.checkoutReturnUrl,
        }),
      });
      if (typeof session.url !== 'string' || !session.url.startsWith('https://')) {
        throw new Error('Upstream returned an invalid checkout URL');
      }
      return { checkoutUrl: session.url };
    } catch (error) {
      this.logger.error(`Checkout creation failed for appointment ${request.appointmentId}: ${String(error)}`);
      throw new BadGatewayException('Payment provider is unavailable, please try again');
    }
  }
}
