function required(name: string, minLength = 1): string {
  const value = process.env[name];
  if (!value || value.length < minLength) {
    throw new Error(`Missing or invalid environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET', 32),
  adminOrigin: required('ADMIN_ORIGIN'),
  paymentApiUrl: required('PAYMENT_API_URL'),
  paymentApiKey: required('PAYMENT_API_KEY'),
  paymentWebhookSecret: required('PAYMENT_WEBHOOK_SECRET', 16),
  checkoutReturnUrl: required('CHECKOUT_RETURN_URL'),
  smsApiUrl: required('SMS_API_URL'),
  smsApiKey: required('SMS_API_KEY'),
};
