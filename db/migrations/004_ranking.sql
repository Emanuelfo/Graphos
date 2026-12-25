-- Resumo por usuario para o ranking. So cria uma tabela nova: nenhum dado existente e alterado.
-- A API recalcula a linha quando estado_usuarios.atualizado_em muda (base_em guarda o valor usado).
CREATE TABLE ranking (usuario_id bigint PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE, fases int NOT NULL CHECK (fases >= 0), ofensiva int NOT NULL CHECK (ofensiva >= 0), ultimo_dia date, base_em timestamptz NOT NULL);
ALTER TABLE ranking ENABLE ROW LEVEL SECURITY;
