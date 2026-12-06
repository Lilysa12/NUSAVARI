-- Jalankan sebagai pemilik project melalui Supabase SQL Editor.
-- Hanya tabel berawalan nusavari_ yang dikelola file ini.
begin;
create table if not exists public.nusavari_runs (
  run_id text primary key,
  meta jsonb not null,
  constraint nusavari_run_meta_matches check (meta->>'runId'=run_id)
);
create table if not exists public.nusavari_regions (
  code text primary key check (code ~ '^[0-9]{4}$'),
  name text not null, display_name text not null, province text not null
);
create table if not exists public.nusavari_profiles (
  run_id text not null references public.nusavari_runs(run_id),
  year integer not null check (year between 2021 and 2025),
  cluster integer not null check (cluster between 1 and 4),
  member_count integer not null check (member_count>0),
  description text not null,
  medoid_code text not null references public.nusavari_regions(code),
  pph_mean double precision not null check (pph_mean between 0 and 100),
  padi_padian double precision not null check (padi_padian>=0),
  umbi_umbian double precision not null check (umbi_umbian>=0),
  pangan_hewani double precision not null check (pangan_hewani>=0),
  minyak_lemak double precision not null check (minyak_lemak>=0),
  buah_biji_berminyak double precision not null check (buah_biji_berminyak>=0),
  kacang_kacangan double precision not null check (kacang_kacangan>=0),
  gula double precision not null check (gula>=0),
  sayur_buah double precision not null check (sayur_buah>=0),
  primary key (run_id,year,cluster)
);
create table if not exists public.nusavari_observations (
  run_id text not null references public.nusavari_runs(run_id),
  year integer not null check (year between 2021 and 2025),
  code text not null references public.nusavari_regions(code),
  cluster integer not null,
  raw_cluster integer not null check (raw_cluster between 1 and 8),
  pph double precision check (pph between 0 and 100),
  is_medoid boolean not null default false,
  silhouette double precision not null check (silhouette between -1 and 1),
  padi_padian double precision not null check (padi_padian>=0),
  umbi_umbian double precision not null check (umbi_umbian>=0),
  pangan_hewani double precision not null check (pangan_hewani>=0),
  minyak_lemak double precision not null check (minyak_lemak>=0),
  buah_biji_berminyak double precision not null check (buah_biji_berminyak>=0),
  kacang_kacangan double precision not null check (kacang_kacangan>=0),
  gula double precision not null check (gula>=0),
  sayur_buah double precision not null check (sayur_buah>=0),
  primary key (run_id,year,code),
  foreign key (run_id,year,cluster) references public.nusavari_profiles(run_id,year,cluster)
);
create table if not exists public.nusavari_metrics (
  run_id text not null references public.nusavari_runs(run_id),
  year integer not null check (year between 2021 and 2025),
  n_obs integer not null check (n_obs>0), k integer not null check (k between 2 and 8),
  silhouette double precision not null check (silhouette between -1 and 1),
  ari_mean double precision not null,
  dbi double precision not null check (dbi>=0), chi double precision not null check (chi>=0),
  best_seed integer not null, best_cost double precision not null check (best_cost>=0),
  n_seeds integer not null check (n_seeds>0), primary key (run_id,year)
);
-- Apply the ARI bound to existing installations as well as new tables.
alter table public.nusavari_metrics
  drop constraint if exists nusavari_metrics_ari_mean_check,
  add constraint nusavari_metrics_ari_mean_check check (ari_mean between -0.5 and 1);
create index if not exists nusavari_region_province_idx on public.nusavari_regions(province);
create index if not exists nusavari_observation_cluster_idx on public.nusavari_observations(run_id,year,cluster);
grant usage on schema public to anon,authenticated;
do $$
declare target text;
begin
  foreach target in array array['nusavari_runs','nusavari_regions','nusavari_profiles','nusavari_observations','nusavari_metrics'] loop
    execute format('alter table public.%I enable row level security',target);
    execute format('revoke all on table public.%I from anon,authenticated',target);
    execute format('grant select on table public.%I to anon,authenticated',target);
    execute format('drop policy if exists nusavari_public_read on public.%I',target);
    execute format('create policy nusavari_public_read on public.%I for select to anon,authenticated using (true)',target);
  end loop;
end $$;
commit;
