-- Double Commande — les dossiers d'inscription des élèves (pièces pour le permis B)
-- L'élève n'a pas de compte : il ouvre un lien privé. Seul le serveur du site (clé secrète) écrit dans ces tables.
-- Le secrétariat lit les dossiers de son auto-école ; les moniteurs et les autres auto-écoles ne voient rien.
-- Les photos sont dans un espace de stockage PRIVÉ (bucket « dossiers ») : aucune adresse publique.
create table public.dossiers (
  id uuid primary key default gen_random_uuid(),
  auto_ecole_id uuid not null references public.auto_ecoles (id) on delete cascade,
  prenom text not null check (length(trim(prenom)) between 1 and 60),
  nom text not null default '' check (length(nom) <= 60),
  date_naissance date not null,
  nationalite text not null default 'francaise' check (nationalite in ('francaise', 'europeenne', 'autre')),
  heberge boolean not null default false,
  avis_medical boolean not null default false,
  jeton_hash text not null unique,
  lien_expire_le timestamptz not null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  complet_le timestamptz
);
create index on public.dossiers (auto_ecole_id, cree_le desc);
create table public.pieces (
  id bigint generated always as identity primary key,
  dossier_id uuid not null references public.dossiers (id) on delete cascade,
  type text not null,
  chemins text[] not null default '{}',
  envoye_le timestamptz not null default now(),
  statut text not null default 'envoyee' check (statut in ('envoyee', 'validee', 'refusee')),
  motif text check (length(motif) <= 300),
  verifie_le timestamptz,
  unique (dossier_id, type)
);
alter table public.dossiers enable row level security;
alter table public.pieces enable row level security;
revoke all on public.dossiers, public.pieces from anon, authenticated;
grant select (id, auto_ecole_id, prenom, nom, date_naissance, nationalite, heberge, avis_medical, lien_expire_le, cree_le, maj_le, complet_le) on public.dossiers to authenticated;
grant select on public.pieces to authenticated;
create policy "secrétariat voit les dossiers" on public.dossiers for select to authenticated using (auto_ecole_id = public.mon_auto_ecole() and public.est_secretariat());
create policy "secrétariat voit les pièces" on public.pieces for select to authenticated using (exists (select 1 from public.dossiers d where d.id = dossier_id and d.auto_ecole_id = public.mon_auto_ecole() and public.est_secretariat()));
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('dossiers', 'dossiers', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']) on conflict (id) do nothing;
