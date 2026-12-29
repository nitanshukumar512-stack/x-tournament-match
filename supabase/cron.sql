create extension if not exists pg_cron;
select cron.schedule('x-match-slots', '*/10 * * * *', 'select public.ensure_slots(); select public.settle_games();');
select public.ensure_slots();
