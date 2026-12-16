-- v190: natureza jurídica e MEI no cadastro da empresa (preenchidos pela função dados-cnpj)
alter table public.empresas add column if not exists natureza_juridica text, add column if not exists mei boolean;
