CREATE TABLE IF NOT EXISTS users (
 id serial PRIMARY KEY,
 name text NOT NULL,
 email text UNIQUE NOT NULL,
 hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS readings (
 id serial PRIMARY KEY,
 owner integer NOT NULL REFERENCES users ON DELETE CASCADE,
 day date NOT NULL,
 slot integer NOT NULL CHECK(slot BETWEEN 0 AND 3),
 value integer NOT NULL CHECK(value BETWEEN 40 AND 600),
 UNIQUE(owner,day,slot)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'patient' CHECK(role IN ('doctor','patient'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS revision uuid NOT NULL DEFAULT gen_random_uuid();
CREATE TABLE IF NOT EXISTS assignments (
 doctor integer REFERENCES users ON DELETE CASCADE,
 patient integer REFERENCES users ON DELETE CASCADE,
 PRIMARY KEY (doctor,patient),
 CHECK (doctor <> patient)
);

-- Advance the report cache key in the same transaction as each change.
CREATE OR REPLACE FUNCTION refresh_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE users SET revision=gen_random_uuid() WHERE id=COALESCE(NEW.owner,OLD.owner);
 RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER invalidate_reports AFTER INSERT OR UPDATE OR DELETE ON readings
FOR EACH ROW EXECUTE FUNCTION refresh_revision();
