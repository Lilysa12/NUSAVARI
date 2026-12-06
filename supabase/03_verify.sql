-- Pemeriksaan setelah impor. Kesalahan akan menghasilkan exception.
do $$
declare expected record; actual_n integer; actual_k integer; run text := '20261206_184353_230325';
begin
  if not exists(select 1 from public.nusavari_runs r where r.run_id=run and r.meta->>'runId'=run) then raise exception 'Identitas atau metadata run final tidak sesuai'; end if;
  if (select count(*) from public.nusavari_regions)<>514 then raise exception 'Jumlah wilayah harus 514'; end if;
  if (select count(*) from public.nusavari_observations where run_id=run)<>2568 then raise exception 'Jumlah observasi harus 2568'; end if;
  if (select count(*) from public.nusavari_profiles where run_id=run)<>17 then raise exception 'Jumlah profil harus 17'; end if;
  if (select count(*) from public.nusavari_metrics where run_id=run)<>5 then raise exception 'Jumlah metrik tahunan harus 5'; end if;
  for expected in select * from (values (2021,513,4),(2022,513,4),(2023,514,2),(2024,514,3),(2025,514,4)) as t(y,n,k) loop
    select count(*),count(distinct cluster) into actual_n,actual_k from public.nusavari_observations where run_id=run and year=expected.y;
    if actual_n<>expected.n or actual_k<>expected.k then raise exception 'Cakupan tidak sesuai tahun %',expected.y; end if;
    if not exists(select 1 from public.nusavari_metrics m where m.run_id=run and m.year=expected.y and m.n_obs=actual_n and m.k=actual_k) then raise exception 'Metrik cakupan tidak sesuai tahun %',expected.y; end if;
  end loop;
  if (select array_agg(cluster order by cluster) from public.nusavari_profiles where run_id=run and year=2023)<>array[1,3] then raise exception 'Label aligned 2023 salah'; end if;
  if (select array_agg(cluster order by cluster) from public.nusavari_profiles where run_id=run and year=2024)<>array[1,3,4] then raise exception 'Label aligned 2024 salah'; end if;
  if exists(select 1 from public.nusavari_observations where run_id=run and ((year=2021 and code='1604') or (year=2022 and code=(select code from public.nusavari_regions where name='Pegunungan Bintang')))) then raise exception 'Wilayah yang dikecualikan tidak boleh mempunyai observasi'; end if;
  if exists(select 1 from public.nusavari_profiles p left join lateral(select count(*) n,count(*) filter(where o.is_medoid) medoids,min(o.code) filter(where o.is_medoid) medoid from public.nusavari_observations o where o.run_id=p.run_id and o.year=p.year and o.cluster=p.cluster) a on true where p.run_id=run and (a.n<>p.member_count or a.medoids<>1 or a.medoid<>p.medoid_code)) then raise exception 'Jumlah anggota atau medoid tidak sesuai'; end if;
end $$;
select year,n_obs,k,silhouette,ari_mean from public.nusavari_metrics
where run_id='20261206_184353_230325' order by year;
