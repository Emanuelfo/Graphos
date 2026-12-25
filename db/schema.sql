-- Schema completo do banco Graphos.
-- Este arquivo e informativo e nao substitui as migrations versionadas.
-- RLS ligado e sem politicas: a API publica do Supabase (chave anon) nao le nada.
CREATE TABLE usuarios (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nome_usuario text NOT NULL CHECK (nome_usuario ~ '^[a-z0-9_]{3,30}$'), email text NOT NULL CHECK (email = lower(email) AND char_length(email) <= 255), senha_hash text NOT NULL, criado_em timestamptz NOT NULL DEFAULT now(), atualizado_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
CREATE TABLE sessoes (token_hash char(64) PRIMARY KEY, usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, lembrar boolean NOT NULL DEFAULT false, criada_em timestamptz NOT NULL DEFAULT now(), expira_em timestamptz NOT NULL);
ALTER TABLE sessoes ENABLE ROW LEVEL SECURITY;
CREATE TABLE redefinicoes_senha (token_hash char(64) PRIMARY KEY, usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, expira_em timestamptz NOT NULL, usado_em timestamptz);
ALTER TABLE redefinicoes_senha ENABLE ROW LEVEL SECURITY;
CREATE TABLE progresso_fases (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, fase text NOT NULL, concluida_em timestamptz, revisoes int NOT NULL DEFAULT 0 CHECK (revisoes >= 0), origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), PRIMARY KEY (usuario_id, fase));
ALTER TABLE progresso_fases ENABLE ROW LEVEL SECURITY;
CREATE TABLE evidencias (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, fase text NOT NULL, evidencia text NOT NULL, PRIMARY KEY (usuario_id, fase, evidencia));
ALTER TABLE evidencias ENABLE ROW LEVEL SECURITY;
CREATE TABLE dias_estudo (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, dia date NOT NULL, origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), PRIMARY KEY (usuario_id, dia));
ALTER TABLE dias_estudo ENABLE ROW LEVEL SECURITY;
CREATE TABLE transacoes (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, chave text, tipo text NOT NULL CHECK (tipo IN ('credito','debito')), valor int NOT NULL CHECK (valor > 0), motivo text NOT NULL, origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), criada_em timestamptz NOT NULL DEFAULT now(), UNIQUE (usuario_id, chave));
ALTER TABLE transacoes ENABLE ROW LEVEL SECURITY;
CREATE TABLE conquistas (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, conquista text NOT NULL, obtida_em timestamptz NOT NULL DEFAULT now(), origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), PRIMARY KEY (usuario_id, conquista));
ALTER TABLE conquistas ENABLE ROW LEVEL SECURITY;
CREATE TABLE missoes (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, dia date NOT NULL, dados jsonb NOT NULL DEFAULT '{}', origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), PRIMARY KEY (usuario_id, dia));
ALTER TABLE missoes ENABLE ROW LEVEL SECURITY;
CREATE TABLE desafios (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, data date NOT NULL, tentativas int NOT NULL DEFAULT 0 CHECK (tentativas >= 0), resultado text CHECK (resultado IN ('dia','pratica')), origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor','importado')), PRIMARY KEY (usuario_id, data));
ALTER TABLE desafios ENABLE ROW LEVEL SECURITY;
CREATE TABLE projetos (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE PRIMARY KEY, dados jsonb NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE projetos ENABLE ROW LEVEL SECURITY;
CREATE TABLE preferencias (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE PRIMARY KEY, dados jsonb NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE preferencias ENABLE ROW LEVEL SECURITY;
CREATE TABLE importacoes (usuario_id bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE PRIMARY KEY, resumo jsonb NOT NULL, copia jsonb NOT NULL, criada_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE importacoes ENABLE ROW LEVEL SECURITY;
CREATE TABLE limites (chave_hash char(64) PRIMARY KEY, total int NOT NULL CHECK (total > 0), reinicia_em timestamptz NOT NULL);
ALTER TABLE limites ENABLE ROW LEVEL SECURITY;
CREATE TABLE estado_usuarios (usuario_id bigint PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE, dados jsonb NOT NULL DEFAULT '{}', atualizado_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE estado_usuarios ENABLE ROW LEVEL SECURITY;
CREATE TABLE ranking (usuario_id bigint PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE, fases int NOT NULL CHECK (fases >= 0), ofensiva int NOT NULL CHECK (ofensiva >= 0), ultimo_dia date, base_em timestamptz NOT NULL);
ALTER TABLE ranking ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX usuarios_email_unico ON usuarios (lower(email));
CREATE UNIQUE INDEX usuarios_nome_unico ON usuarios (lower(nome_usuario));
CREATE INDEX sessoes_usuario ON sessoes (usuario_id);
CREATE INDEX sessoes_validade ON sessoes (expira_em);
