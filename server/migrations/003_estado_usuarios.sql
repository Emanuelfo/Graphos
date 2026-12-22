CREATE TABLE estado_usuarios (usuario_id bigint PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE, dados jsonb NOT NULL DEFAULT '{}', atualizado_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE estado_usuarios ENABLE ROW LEVEL SECURITY;
