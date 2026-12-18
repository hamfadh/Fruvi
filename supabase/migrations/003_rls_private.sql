-- RLS juga di tabel skema private (PIN admin dan sesi admin).
-- Tanpa policy, tidak ada peran API yang bisa membaca atau menulis; fungsi SECURITY DEFINER tetap berjalan.
alter table private.admin_config enable row level security;
alter table private.admin_sessions enable row level security;
