import { useEffect, useState } from "react";
import { kipledDb } from "@/integrations/supabase/kiple-client";
import type { Campanha, CampanhaStatus } from "@/types/rh";

export interface CampanhaInput {
  titulo: string;
  descricao?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
}

export function useCampanhas() {
  const [campanhas, setCampanhas] = useState<Campanha[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const carregar = async () => {
    setLoading(true);
    setError(null);
    const { data, error: dbError } = await kipledDb
      .from("pesquisa_campanhas" as any)
      .select("*")
      .order("data_criacao", { ascending: false });
    if (dbError) {
      setError(dbError.message);
      setCampanhas([]);
    } else {
      setCampanhas((data as Campanha[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { void carregar(); }, []);

  const criarCampanha = async (payload: CampanhaInput) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_campanhas" as any)
      .insert(payload as any);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const atualizarCampanha = async (id: number, payload: Partial<CampanhaInput>) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_campanhas" as any)
      .update(payload as any)
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const mudarStatus = async (id: number, novoStatus: CampanhaStatus) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_campanhas" as any)
      .update({ status: novoStatus } as any)
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  const removerCampanha = async (id: number) => {
    const { error: dbError } = await kipledDb
      .from("pesquisa_campanhas" as any)
      .delete()
      .eq("id", id);
    if (dbError) return { ok: false, message: dbError.message };
    await carregar();
    return { ok: true };
  };

  return {
    campanhas,
    loading,
    error,
    refetch: carregar,
    criarCampanha,
    atualizarCampanha,
    mudarStatus,
    removerCampanha,
  };
}
