import { useEffect, useState } from "react";
import { kipledDb } from "@/integrations/supabase/kiple-client";
import type { Pergunta, PerguntaTipo } from "@/types/rh";

export interface PerguntaInput {
  texto: string;
  tipo: PerguntaTipo;
  obrigatoria: boolean;
  permite_comentario: boolean;
}

export function usePerguntas(campanhaId: number | null) {
  const [perguntas, setPerguntas] = useState<Pergunta[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const carregar = async () => {
    if (!campanhaId) return;
    setLoading(true);
    setError(null);
    const { data, error: dbError } = await kipledDb
      .from("pesquisa_perguntas" as any)
      .select("*, pesquisa_opcoes(*)")
      .eq("campanha_id", campanhaId)
      .order("ordem", { ascending: true });
    if (dbError) {
      setError(dbError.message);
      setPerguntas([]);
    } else {
      const mapped = ((data as any[]) ?? []).map((p: any) => ({
        ...p,
        opcoes: [...(p.pesquisa_opcoes ?? [])].sort((a: any, b: any) => a.ordem - b.ordem),
      }));
      setPerguntas(mapped as Pergunta[]);
    }
    setLoading(false);
  };

  useEffect(() => { void carregar(); }, [campanhaId]);

  const criarPergunta = async (payload: PerguntaInput) => {
    const nextOrdem = perguntas.length > 0 ? Math.max(...perguntas.map((p) => p.ordem)) + 1 : 0;
    const { error: dbError } = await kipledDb
      .from("pesquisa_perguntas" as any)
      .insert({ ...payload, campanha_id: campanhaId, ordem: nextOrdem } as any);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const atualizarPergunta = async (id: number, payload: Partial<PerguntaInput>) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_perguntas" as any)
      .update(payload as any)
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const removerPergunta = async (id: number) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_perguntas" as any)
      .delete()
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const moverPergunta = async (id: number, direction: "up" | "down") => {
    const idx = perguntas.findIndex((p) => p.id === id);
    if (idx < 0) return { ok: false, message: "Pergunta não encontrada" };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= perguntas.length) return { ok: true };
    const a = perguntas[idx];
    const b = perguntas[swapIdx];
    await kipledDb.from("pesquisa_perguntas" as any).update({ ordem: b.ordem } as any).eq("id", a.id);
    await kipledDb.from("pesquisa_perguntas" as any).update({ ordem: a.ordem } as any).eq("id", b.id);
    await carregar();
    return { ok: true };
  };

  const criarOpcao = async (perguntaId: number, rotulo: string) => {
    const pergunta = perguntas.find((p) => p.id === perguntaId);
    const nextOrdem = (pergunta?.opcoes?.length ?? 0);
    const { error: dbError } = await kipledDb
      .from("pesquisa_opcoes" as any)
      .insert({ pergunta_id: perguntaId, rotulo: rotulo.trim(), ordem: nextOrdem } as any);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const removerOpcao = async (id: number) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_opcoes" as any)
      .delete()
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  return {
    perguntas,
    loading,
    error,
    refetch: carregar,
    criarPergunta,
    atualizarPergunta,
    removerPergunta,
    moverPergunta,
    criarOpcao,
    removerOpcao,
  };
}
