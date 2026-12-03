-- Explicit all-stats mode for titles such as Helper.

alter type public.title_stat_mode add value if not exists 'all';
