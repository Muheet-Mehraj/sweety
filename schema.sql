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
