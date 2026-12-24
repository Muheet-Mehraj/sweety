import bcrypt from "bcrypt";
export async function seed(db) {
  const { rows } = await db.query(
    "INSERT INTO users(name,email,hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
    ["Maya Patel", "demo@example.com", await bcrypt.hash("DemoOnly42", 12)],
  );
  const doctor = await db.query(
    "INSERT INTO users(name,email,hash,role) VALUES($1,$2,$3,'doctor') ON CONFLICT DO NOTHING RETURNING id",
    ["Dr. Rao", "doctor@example.com", await bcrypt.hash("DemoOnly42", 12)],
  );
  if (!rows.length) return;
  if (doctor.rows.length)
    await db.query("INSERT INTO assignments VALUES($1,$2)", [
      doctor.rows[0].id,
      rows[0].id,
    ]);
  await db.query(
    `INSERT INTO readings(owner,day,slot,value)
SELECT $1,(now() at time zone 'UTC')::date-d,s, 88+s*13+(d*7+s*9)%19
FROM generate_series(0,61) d CROSS JOIN generate_series(0,3) s WHERE d>0 OR s<3`,
    [rows[0].id],
  );
}
