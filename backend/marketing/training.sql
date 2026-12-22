CREATE TABLE IF NOT EXISTS autism360_pilot_days (
 day TEXT NOT NULL CHECK (length(day)=10 AND date(day) IS NOT NULL AND date(day)=day),
 mode TEXT NOT NULL CHECK (mode IN ('screen','quest')),
 started INTEGER NOT NULL CHECK (started BETWEEN 0 AND 9999),
 finished INTEGER NOT NULL CHECK (finished BETWEEN 0 AND started),
 PRIMARY KEY (day,mode)
) STRICT;
