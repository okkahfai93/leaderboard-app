-- Smooth the four-stage ladder to roughly four-event spacing:
-- Adept at Level 4 / 14 total stats, Champion at Level 7 / 24 total stats,
-- and Awakened unchanged at Level 10 / 34 total stats / 12 events.
-- Retired characters and snapshots are immutable; only active characters are
-- recomputed under the new gates.

delete from public.stage_thresholds;

insert into public.stage_thresholds (
  stage, min_level, min_stat, stat_count, sort_order, min_total_stat, min_events
) values
  ('novice',   1,  null, 0, 1, null, 0),
  ('adept',    4,  null, 0, 2, 14,   0),
  ('champion', 7,  null, 0, 3, 24,   0),
  ('awakened', 10, null, 0, 4, 34,   12);

do $$
declare
  v_character_id uuid;
begin
  for v_character_id in
    select id from public.characters where status = 'active'
  loop
    perform private.recompute_character(v_character_id);
  end loop;
end;
$$;
