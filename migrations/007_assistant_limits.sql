CREATE TABLE IF NOT EXISTS assistant_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip text NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS assistant_attempts_ip_created_idx
  ON assistant_attempts (ip, created_at);

CREATE INDEX IF NOT EXISTS assistant_attempts_user_created_idx
  ON assistant_attempts (user_id, created_at);
