-- Rode este arquivo inteiro no SQL Editor do Supabase.
-- Antes: troque seu@email.com pelo e-mail do admin (2 lugares).

create table itens (
  id uuid primary key default gen_random_uuid(),
  foto_path text not null,
  descricao text check (char_length(descricao) <= 200),
  local_achado text check (char_length(local_achado) <= 80),
  situacao text not null check (situacao in ('comigo','deixei_na_faculdade')),
  onde_deixado text check (char_length(onde_deixado) <= 80),
  whatsapp text,
  instagram text,
  origem text not null default 'comunidade' check (origem in ('comunidade','unipar')),
  status text not null default 'pendente'
    check (status in ('pendente','aprovado','devolvido','recusado')),
  criado_em timestamptz not null default now()
);

alter table itens enable row level security;

-- visitantes só enxergam o que foi aprovado ou devolvido
create policy "leitura publica" on itens
  for select using (status in ('aprovado','devolvido'));

-- o admin enxerga e altera tudo
create policy "admin" on itens for all to authenticated
  using ((auth.jwt() ->> 'email') = 'seu@email.com')
  with check ((auth.jwt() ->> 'email') = 'seu@email.com');

-- bucket de fotos: leitura pública, upload só pelo servidor (chave de serviço)
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;
