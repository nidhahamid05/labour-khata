// Throwaway in-memory Postgres (PGlite) with just enough of Supabase's auth schema and roles
// to run the real migrations + seed and exercise RLS. Never touches a remote database.
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { PGlite, type Transaction } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto"

const root = join(__dirname, "../../..", "supabase")

const SUPABASE_SHIM = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create schema extensions;
  create extension pgcrypto with schema extensions;
  grant usage on schema public, auth, extensions to anon, authenticated;
  create table auth.users (
    instance_id uuid, id uuid primary key, aud text, role text, email text unique, encrypted_password text,
    email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz,
    updated_at timestamptz, confirmation_token text, email_change text, email_change_token_new text, recovery_token text
  );
  create table auth.identities (
    id uuid primary key, user_id uuid references auth.users, provider_id text, identity_data jsonb, provider text,
    last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz
  );
  -- Same definition Supabase uses: the JWT "sub" claim of the current request.
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated;
  -- No default table grants here: the migrations must grant what the app needs explicitly.
`

export async function createLocalDb() {
  const db = new PGlite({ extensions: { btree_gist, pgcrypto } })
  await db.exec(SUPABASE_SHIM)
  for (const file of readdirSync(join(root, "migrations")).sort()) {
    await db.exec(readFileSync(join(root, "migrations", file), "utf8"))
  }
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"))
  return db
}

/** Run `fn` as an API request from `userId` (or anon), inside a transaction that is always rolled back. */
export async function asUser<T>(db: PGlite, userId: string | null, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  let result: T
  await db.transaction(async (tx) => {
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`)
    if (userId) await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId])
    result = await fn(tx)
    await tx.rollback()
  })
  return result!
}
