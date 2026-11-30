-- Up Migration
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  role text NOT NULL CHECK (role IN ('patient', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE practitioners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text NOT NULL,
  specialty text NOT NULL,
  fee_cents integer NOT NULL CHECK (fee_cents > 0),
  currency char(3) NOT NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users (id),
  practitioner_id uuid NOT NULL REFERENCES practitioners (id),
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'confirmed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX appointments_practitioner_start_idx ON appointments (practitioner_id, starts_at);
CREATE INDEX appointments_start_idx ON appointments (starts_at, id);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES appointments (id),
  provider_payment_id text NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency char(3) NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payments_appointment_idx ON payments (appointment_id);

-- Down Migration
DROP TABLE payments;
DROP TABLE appointments;
DROP TABLE practitioners;
DROP TABLE users;
