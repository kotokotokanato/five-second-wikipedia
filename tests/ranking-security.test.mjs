import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migrationUrl = new URL("../supabase/migrations/202608140001_world_ranking.sql", import.meta.url);
const publicLaunchMigrationUrl = new URL("../supabase/migrations/20260814143951_public_launch_security.sql", import.meta.url);

test("migration enforces daily limits, five-second reading, and idempotency", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  assert.match(sql, /v_daily_count \+ 3 > 30/);
  assert.match(sql, /read_unlock_at/);
  assert.match(sql, /now\(\) < v_session\.read_unlock_at/);
  assert.match(sql, /unique \(session_id, question_index\)/i);
  assert.match(sql, /if found then[\s\S]+?'idempotent', true/i);
  assert.match(sql, /greatest\(0, total_points \+ v_total_delta\)/i);
});

test("ranking tables use RLS and cannot be mutated directly by players", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  for (const table of ["player_profiles", "season_scores", "ranked_sessions", "ranked_answers"]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
    assert.match(sql, new RegExp(`revoke all on public\\.${table} from anon, authenticated`, "i"));
  }
  assert.doesNotMatch(sql, /grant (insert|update|delete).*authenticated/i);
  assert.match(sql, /grant execute on function public\.submit_ranked_answer[\s\S]+to authenticated/i);
});

test("the ranked start response strips correct answers", async () => {
  const startFunction = await readFile(new URL("../supabase/functions/start-ranked-session/index.ts", import.meta.url), "utf8");
  const client = await readFile(new URL("../app/ranking-client.ts", import.meta.url), "utf8");
  assert.match(startFunction, /correctOptionId: _correctOptionId/);
  assert.match(startFunction, /publicQuestions\(questions\)/);
  assert.doesNotMatch(client, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(client, /correctOptionId:\s*string;[\s\S]*type RankedQuestion/);
});

test("only browser-safe variables are documented in the public env example", async () => {
  const env = await readFile(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(env, /NEXT_PUBLIC_SUPABASE_URL/);
  assert.match(env, /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  assert.doesNotMatch(env, /SERVICE_ROLE_KEY\s*=/);
  assert.doesNotMatch(env, /postgres(?:ql)?:\/\//i);
});

test("public launch adds pre-fetch rate limits and removes direct profile reads", async () => {
  const sql = await readFile(publicLaunchMigrationUrl, "utf8");
  const startFunction = await readFile(new URL("../supabase/functions/start-ranked-session/index.ts", import.meta.url), "utf8");

  assert.match(sql, /create table private\.ranked_start_attempts/i);
  assert.match(sql, /pg_advisory_xact_lock/i);
  assert.match(sql, /v_recent_attempts >= 4/i);
  assert.match(sql, /v_daily_attempts >= 12/i);
  assert.match(sql, /grant execute on function public\.reserve_ranked_start\(uuid\) to service_role/i);
  assert.match(sql, /drop policy if exists "players can read their own profile"/i);
  assert.match(sql, /revoke all on public\.player_profiles from anon, authenticated/i);
  assert.match(startFunction, /reserve_ranked_start[\s\S]+fetchArticleForGenre/i);
});

test("public endpoints cap request bodies, reject foreign origins, and set browser protections", async () => {
  const http = await readFile(new URL("../supabase/functions/_shared/http.ts", import.meta.url), "utf8");
  const worker = await readFile(new URL("../worker/index.ts", import.meta.url), "utf8");

  assert.match(http, /MAX_BODY_BYTES = 16_384/);
  assert.match(http, /ORIGIN_NOT_ALLOWED/);
  assert.match(http, /cache-control/);
  assert.match(worker, /content-security-policy/);
  assert.match(worker, /frame-ancestors 'none'/);
  assert.match(worker, /strict-transport-security/);
});
