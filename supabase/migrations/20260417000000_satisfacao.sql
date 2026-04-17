-- Employee satisfaction: campaigns, questions, answer options

CREATE TABLE IF NOT EXISTS public.pesquisa_campanhas (
  id            BIGSERIAL PRIMARY KEY,
  titulo        TEXT NOT NULL CHECK (char_length(titulo) <= 120),
  descricao     TEXT CHECK (char_length(descricao) <= 500),
  status        TEXT NOT NULL DEFAULT 'rascunho'
                  CHECK (status IN ('rascunho', 'publicada', 'encerrada', 'arquivada')),
  data_inicio   DATE NULL,
  data_fim      DATE NULL,
  data_criacao  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT data_fim_after_inicio CHECK (
    data_fim IS NULL OR data_inicio IS NULL OR data_fim >= data_inicio
  )
);

CREATE TABLE IF NOT EXISTS public.pesquisa_perguntas (
  id                  BIGSERIAL PRIMARY KEY,
  campanha_id         BIGINT NOT NULL REFERENCES public.pesquisa_campanhas(id) ON DELETE CASCADE,
  texto               TEXT NOT NULL,
  tipo                TEXT NOT NULL CHECK (tipo IN ('texto_aberto', 'multipla_escolha', 'escolha_unica', 'nps')),
  ordem               INT NOT NULL DEFAULT 0,
  obrigatoria         BOOLEAN NOT NULL DEFAULT true,
  permite_comentario  BOOLEAN NOT NULL DEFAULT false,
  data_criacao        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_atualizacao    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pesquisa_perguntas_campanha ON public.pesquisa_perguntas(campanha_id);

CREATE TABLE IF NOT EXISTS public.pesquisa_opcoes (
  id          BIGSERIAL PRIMARY KEY,
  pergunta_id BIGINT NOT NULL REFERENCES public.pesquisa_perguntas(id) ON DELETE CASCADE,
  rotulo      TEXT NOT NULL CHECK (char_length(rotulo) <= 200),
  ordem       INT NOT NULL DEFAULT 0,
  data_criacao TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pesquisa_opcoes_pergunta ON public.pesquisa_opcoes(pergunta_id);

-- Automatic updated_at triggers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pesquisa_campanhas_set_data_atualizacao') THEN
    CREATE TRIGGER pesquisa_campanhas_set_data_atualizacao
      BEFORE UPDATE ON public.pesquisa_campanhas
      FOR EACH ROW EXECUTE FUNCTION public.set_data_atualizacao();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pesquisa_perguntas_set_data_atualizacao') THEN
    CREATE TRIGGER pesquisa_perguntas_set_data_atualizacao
      BEFORE UPDATE ON public.pesquisa_perguntas
      FOR EACH ROW EXECUTE FUNCTION public.set_data_atualizacao();
  END IF;
END $$;

-- RLS
ALTER TABLE public.pesquisa_campanhas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pesquisa_perguntas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pesquisa_opcoes      ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'pesquisa_campanhas' AND policyname = 'auth_all_pesquisa_campanhas') THEN
    CREATE POLICY auth_all_pesquisa_campanhas ON public.pesquisa_campanhas FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'pesquisa_perguntas' AND policyname = 'auth_all_pesquisa_perguntas') THEN
    CREATE POLICY auth_all_pesquisa_perguntas ON public.pesquisa_perguntas FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'pesquisa_opcoes' AND policyname = 'auth_all_pesquisa_opcoes') THEN
    CREATE POLICY auth_all_pesquisa_opcoes ON public.pesquisa_opcoes FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
