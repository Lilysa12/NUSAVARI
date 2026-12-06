import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
try {
  // Roles already exist on Supabase; only the local test creates them.
  await db.exec("create role anon; create role authenticated;");
  for (const name of ["01_schema.sql", "02_seed.sql", "03_verify.sql"])
    await db.exec(
      await readFile(new URL("../supabase/" + name, import.meta.url), "utf8"),
    );
  // Re-running schema and import must preserve all records.
  await db.exec(
    await readFile(
      new URL("../supabase/01_schema.sql", import.meta.url),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(new URL("../supabase/02_seed.sql", import.meta.url), "utf8"),
  );
  await assert.rejects(
    db.exec("update public.nusavari_metrics set ari_mean=-0.9 where year=2021"),
    /nusavari_metrics_ari_mean_check/,
  );
  await db.exec("set role anon;");
  const result = await db.query(
    "select count(*)::integer n from public.nusavari_observations",
  );
  assert.equal(result.rows[0].n, 2568);
  for (const statement of [
    "insert into public.nusavari_regions values ('9999','test','test','test')",
    "update public.nusavari_regions set name='test' where code='1101'",
    "delete from public.nusavari_regions where code='1101'",
  ]) {
    await assert.rejects(
      db.exec(statement),
      /permission denied|row-level security/,
    );
  }
  await db.exec("reset role;");
  const result2 = await db.query(
    "select count(*)::integer n from public.nusavari_regions",
  );
  assert.equal(result2.rows[0].n, 514);
  console.log(
    "PASS database: schema + seed + verification, idempotent import, public SELECT and blocked public INSERT/UPDATE/DELETE.",
  );
} finally {
  await db.close();
}
