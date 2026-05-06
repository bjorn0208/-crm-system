# Como Publicar o CRM na Vercel

## Passo 1: Criar conta no Supabase
1. Acesse https://supabase.com
2. Crie um novo projeto (New Project)
3. Anote as credenciais:
   - **Project URL** (ex: `https://xxxxx.supabase.co`)
   - **anon public** key (em Settings > API)

## Passo 2: Criar tabelas
1. No Supabase, vá em **SQL Editor**
2. Copie e execute o conteúdo de `database/schema.sql`

## Passo 3: PrepararFrontend
1. Crie um arquivo `.env` na pasta `frontend`:
```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

## Passo 4: Publicar na Vercel
1. Acesse https://vercel.com
2. Importar projeto: Add New > Project > Import Git Repository
3. Selecione este projeto (`crm-system`)
4. Em Environment Variables, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy!

## Pronto!
O CRM ficara online em: `https://seu-projeto.vercel.app`