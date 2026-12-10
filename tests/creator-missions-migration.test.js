const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261209010000_grayxon_structured_creator_missions.sql');
const sql = fs.readFileSync(migrationPath, 'utf8').toLowerCase();

test('migration is additive and preserves legacy mission columns', () => {
  assert.match(sql, /add column if not exists mission_group_id uuid/);
  assert.match(sql, /add column if not exists mission_data jsonb/);
  assert.match(sql, /add column if not exists metric_values jsonb/);
  assert.match(sql, /add column if not exists checklist_values jsonb/);
  assert.doesNotMatch(sql, /drop table\s/);
  assert.doesNotMatch(sql, /truncate\s/);
});

test('migration adds progress history with RLS and an audit trigger', () => {
  assert.match(sql, /create table if not exists public\.mission_progress_history/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /mission_progress_history_select_related/);
  assert.match(sql, /revoke all on public\.mission_progress_history from anon, public, authenticated/);
  assert.match(sql, /grant select on public\.mission_progress_history to authenticated/);
  assert.match(sql, /security definer\s+set search_path = pg_catalog, public[\s\S]*?gx_record_mission_progress_history/);
  assert.match(sql, /drop policy if exists mission_progress_history_insert_related/);
  assert.doesNotMatch(sql, /create policy mission_progress_history_insert_related/);
  assert.match(sql, /revoke all on function public\.gx_record_mission_progress_history\(\)[\s\S]*?from public, anon, authenticated/);
  assert.match(sql, /gx_record_mission_progress_history/);
  assert.match(sql, /managers_insert_creator_mission_progress/);
  assert.match(sql, /managers_update_creator_mission_progress/);
  assert.match(sql, /current_manager_id\(\)/);
  assert.match(sql, /after insert or update on public\.mission_progress/);
});

test('migration extends the existing mailbox without changing file message defaults', () => {
  assert.match(sql, /add column if not exists message_type text not null default 'files'/);
  assert.match(sql, /add column if not exists body text/);
  assert.match(sql, /related_mission_id uuid/);
  assert.match(sql, /check \(message_type in \('files', 'mission'\)\)/);
  assert.match(sql, /nueva misión en mi bandeja/);
  assert.match(sql, /gx_mailbox_notify_recipients_on_send/);
  assert.match(sql, /creators_select_delivered_missions/);
});
