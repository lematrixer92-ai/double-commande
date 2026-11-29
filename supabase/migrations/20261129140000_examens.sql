-- Double Commande — le planning des examens de conduite
-- Seul le secrétariat voit et remplit ce planning, pour son auto-école.
-- Deux cases aident la secrétaire avant l'examen : les heures sont-elles payées ? saisies sur ENPC (pour la préfecture) ?
create table public.examens (
  id uuid primary key default gen_random_uuid(),
  auto_ecole_id uuid not null default public.mon_auto_ecole() references public.auto_ecoles (id) on delete cascade,
  date_examen date not null,
  heure time,
  lieu text not null check (length(trim(lieu)) between 1 and 120),
  eleve text not null check (length(trim(eleve)) between 1 and 120),
  moniteur_id uuid,
  heures_payees boolean not null default false,
  heures_saisies boolean not null default false,
  notes text check (length(notes) <= 500),
  cree_le timestamptz not null default now(),
  -- le moniteur doit être de la même auto-école ; s'il est supprimé, la case moniteur se vide
  foreign key (moniteur_id, auto_ecole_id) references public.personnes (id, auto_ecole_id) on delete set null (moniteur_id)
);
create index on public.examens (auto_ecole_id, date_examen);
alter table public.examens enable row level security;
revoke all on public.examens from anon, authenticated;
grant select, delete, insert (date_examen, heure, lieu, eleve, moniteur_id, heures_payees, heures_saisies, notes), update (date_examen, heure, lieu, eleve, moniteur_id, heures_payees, heures_saisies, notes) on public.examens to authenticated;
create policy "secrétariat voit les examens" on public.examens for select to authenticated using (auto_ecole_id = (select public.mon_auto_ecole()) and (select public.est_secretariat()));
create policy "secrétariat ajoute un examen" on public.examens for insert to authenticated with check (auto_ecole_id = (select public.mon_auto_ecole()) and (select public.est_secretariat()));
create policy "secrétariat modifie un examen" on public.examens for update to authenticated using (auto_ecole_id = (select public.mon_auto_ecole()) and (select public.est_secretariat())) with check (auto_ecole_id = (select public.mon_auto_ecole()) and (select public.est_secretariat()));
create policy "secrétariat supprime un examen" on public.examens for delete to authenticated using (auto_ecole_id = (select public.mon_auto_ecole()) and (select public.est_secretariat()));
