import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft, Loader2, Plus, Trash2, ChevronUp, ChevronDown,
  X, CheckCircle2, MessageSquare,
} from "lucide-react";
import { kipledDb } from "@/integrations/supabase/kiple-client";
import { useCampanhas } from "@/hooks/useCampanhas";
import { usePerguntas, type PerguntaInput } from "@/hooks/usePerguntas";
import { toast } from "sonner";
import type { Campanha, CampanhaStatus, PerguntaTipo, Pergunta } from "@/types/rh";

const STATUS_LABEL: Record<CampanhaStatus, string> = {
  rascunho: "Rascunho",
  publicada: "Publicada",
  encerrada: "Encerrada",
  arquivada: "Arquivada",
};

const STATUS_CLASS: Record<CampanhaStatus, string> = {
  rascunho: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  publicada: "bg-green-100 text-green-700 border border-green-200",
  encerrada: "bg-blue-100 text-blue-700 border border-blue-200",
  arquivada: "bg-gray-100 text-gray-500 border border-gray-200",
};

const TIPO_LABEL: Record<PerguntaTipo, string> = {
  texto_aberto: "Texto Livre",
  multipla_escolha: "Múltipla Escolha",
  escolha_unica: "Escolha Única",
  nps: "NPS",
};

const TIPO_CLASS: Record<PerguntaTipo, string> = {
  texto_aberto: "bg-purple-100 text-purple-700",
  multipla_escolha: "bg-blue-100 text-blue-700",
  escolha_unica: "bg-teal-100 text-teal-700",
  nps: "bg-orange-100 text-orange-700",
};

const EMPTY_PERGUNTA: PerguntaInput = {
  texto: "",
  tipo: "escolha_unica",
  obrigatoria: true,
  permite_comentario: false,
};

export default function SatisfacaoCampanhaPage() {
  const { id } = useParams<{ id: string }>();
  const campanhaId = Number(id);
  const navigate = useNavigate();

  const { atualizarCampanha, mudarStatus } = useCampanhas();
  const { perguntas, loading: loadingQ, criarPergunta, atualizarPergunta, removerPergunta, moverPergunta, criarOpcao, removerOpcao } = usePerguntas(campanhaId);

  const [campanha, setCampanha] = useState<Campanha | null>(null);
  const [loadingC, setLoadingC] = useState(true);

  const [editForm, setEditForm] = useState({ titulo: "", descricao: "", data_inicio: "", data_fim: "" });
  const [editDirty, setEditDirty] = useState(false);
  const [savingInfo, setSavingInfo] = useState(false);

  const [addPerguntaOpen, setAddPerguntaOpen] = useState(false);
  const [perguntaForm, setPerguntaForm] = useState<PerguntaInput>(EMPTY_PERGUNTA);
  const [savingPergunta, setSavingPergunta] = useState(false);
  const [perguntaError, setPerguntaError] = useState<string | null>(null);

  // opcao inputs keyed by pergunta id
  const [newOpcao, setNewOpcao] = useState<Record<number, string>>({});

  // expanded questions
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  const isDraft = campanha?.status === "rascunho";

  useEffect(() => {
    const load = async () => {
      setLoadingC(true);
      const { data, error } = await kipledDb
        .from("pesquisa_campanhas" as any)
        .select("*")
        .eq("id", campanhaId)
        .single();
      if (error || !data) {
        toast.error("Campanha não encontrada.");
        navigate("/satisfacao/campanhas");
        return;
      }
      const c = data as Campanha;
      setCampanha(c);
      setEditForm({
        titulo: c.titulo,
        descricao: c.descricao ?? "",
        data_inicio: c.data_inicio ?? "",
        data_fim: c.data_fim ?? "",
      });
      setLoadingC(false);
    };
    void load();
  }, [campanhaId]);

  const saveInfo = async () => {
    const titulo = editForm.titulo.trim();
    if (!titulo) { toast.error("Título é obrigatório."); return; }
    if (titulo.length > 120) { toast.error("Título máximo 120 caracteres."); return; }
    if (editForm.data_inicio && editForm.data_fim && editForm.data_fim < editForm.data_inicio) {
      toast.error("Data de fim deve ser igual ou posterior à data de início.");
      return;
    }
    setSavingInfo(true);
    const result = await atualizarCampanha(campanhaId, {
      titulo,
      descricao: editForm.descricao || null,
      data_inicio: editForm.data_inicio || null,
      data_fim: editForm.data_fim || null,
    });
    setSavingInfo(false);
    if (!result.ok) { toast.error(result.message ?? "Erro ao salvar."); return; }
    setCampanha((prev) => prev ? { ...prev, titulo, descricao: editForm.descricao || null, data_inicio: editForm.data_inicio || null, data_fim: editForm.data_fim || null } : prev);
    setEditDirty(false);
    toast.success("Campanha atualizada.");
  };

  const handleStatusChange = async (novoStatus: CampanhaStatus) => {
    if (novoStatus === "publicada" && perguntas.length === 0) {
      toast.error("Adicione ao menos uma pergunta antes de publicar.");
      return;
    }
    const result = await mudarStatus(campanhaId, novoStatus);
    if (!result.ok) { toast.error(result.message ?? "Erro ao alterar status."); return; }
    setCampanha((prev) => prev ? { ...prev, status: novoStatus } : prev);
    toast.success(`Campanha ${STATUS_LABEL[novoStatus].toLowerCase()}.`);
  };

  const addPergunta = async () => {
    if (!perguntaForm.texto.trim()) { setPerguntaError("Texto da pergunta é obrigatório."); return; }
    setSavingPergunta(true);
    const result = await criarPergunta({ ...perguntaForm, texto: perguntaForm.texto.trim() });
    setSavingPergunta(false);
    if (!result.ok) { setPerguntaError(result.message ?? "Erro ao criar pergunta."); return; }
    setPerguntaForm(EMPTY_PERGUNTA);
    setPerguntaError(null);
    setAddPerguntaOpen(false);
    toast.success("Pergunta adicionada.");
  };

  const toggleExpand = (id: number) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const addOpcao = async (perguntaId: number) => {
    const rotulo = (newOpcao[perguntaId] ?? "").trim();
    if (!rotulo) return;
    const result = await criarOpcao(perguntaId, rotulo);
    if (!result.ok) { toast.error(result.message ?? "Erro ao adicionar opção."); return; }
    setNewOpcao((prev) => ({ ...prev, [perguntaId]: "" }));
  };

  const toggleBool = async (p: Pergunta, field: "obrigatoria" | "permite_comentario") => {
    await atualizarPergunta(p.id, { [field]: !p[field] });
  };

  if (loadingC) {
    return (
      <DashboardLayout title="Campanha" subtitle="">
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!campanha) return null;

  return (
    <DashboardLayout title="Campanha de Satisfação" subtitle={campanha.titulo}>
      {/* Back + status */}
      <div className="flex items-center gap-3 mb-5">
        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => navigate("/satisfacao/campanhas")}>
          <ArrowLeft className="h-3 w-3" /> Campanhas
        </Button>
        <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${STATUS_CLASS[campanha.status]}`}>
          {STATUS_LABEL[campanha.status]}
        </span>
      </div>

      {/* Campaign info */}
      <div className="bg-card border border-border rounded-xl p-4 card-shadow mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Informações da Campanha</h3>
          {isDraft && editDirty && (
            <Button size="sm" className="h-7 text-xs" onClick={() => void saveInfo()} disabled={savingInfo}>
              {savingInfo && <Loader2 className="h-3 w-3 mr-1 animate-spin" />} Salvar
            </Button>
          )}
        </div>

        <div>
          <Label htmlFor="ci-titulo" className="text-xs text-muted-foreground">Título *</Label>
          <Input
            id="ci-titulo"
            className="mt-1.5"
            maxLength={120}
            value={editForm.titulo}
            disabled={!isDraft}
            onChange={(e) => { setEditForm((f) => ({ ...f, titulo: e.target.value })); setEditDirty(true); }}
          />
        </div>

        <div>
          <Label htmlFor="ci-desc" className="text-xs text-muted-foreground">Descrição</Label>
          <textarea
            id="ci-desc"
            rows={3}
            maxLength={500}
            disabled={!isDraft}
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-60 disabled:cursor-not-allowed"
            value={editForm.descricao}
            onChange={(e) => { setEditForm((f) => ({ ...f, descricao: e.target.value })); setEditDirty(true); }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="ci-inicio" className="text-xs text-muted-foreground">Data de início</Label>
            <Input
              id="ci-inicio"
              type="date"
              className="mt-1.5 h-9 text-sm"
              disabled={!isDraft}
              value={editForm.data_inicio}
              onChange={(e) => { setEditForm((f) => ({ ...f, data_inicio: e.target.value })); setEditDirty(true); }}
            />
          </div>
          <div>
            <Label htmlFor="ci-fim" className="text-xs text-muted-foreground">Data de fim</Label>
            <Input
              id="ci-fim"
              type="date"
              className="mt-1.5 h-9 text-sm"
              disabled={!isDraft}
              value={editForm.data_fim}
              onChange={(e) => { setEditForm((f) => ({ ...f, data_fim: e.target.value })); setEditDirty(true); }}
            />
          </div>
        </div>

        {/* Status actions */}
        <div className="flex gap-2 pt-1 border-t border-border">
          {campanha.status === "rascunho" && (
            <Button size="sm" className="h-8 text-xs bg-green-600 hover:bg-green-700" onClick={() => void handleStatusChange("publicada")}>
              Publicar
            </Button>
          )}
          {campanha.status === "publicada" && (
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => void handleStatusChange("encerrada")}>
              Encerrar
            </Button>
          )}
          {campanha.status === "encerrada" && (
            <Button size="sm" variant="outline" className="h-8 text-xs text-muted-foreground" onClick={() => void handleStatusChange("arquivada")}>
              Arquivar
            </Button>
          )}
        </div>
      </div>

      {/* Questions */}
      <div className="bg-card border border-border rounded-xl card-shadow overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            Perguntas
            {loadingQ && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            <span className="text-[11px] font-normal text-muted-foreground">({perguntas.length})</span>
          </h3>
          {isDraft && (
            <Button size="sm" className="h-7 text-xs gap-1" onClick={() => { setAddPerguntaOpen((v) => !v); setPerguntaError(null); }}>
              <Plus className="h-3.5 w-3.5" /> Adicionar
            </Button>
          )}
        </div>

        {/* Add question form */}
        {addPerguntaOpen && isDraft && (
          <div className="border-b border-border bg-muted/20 px-4 py-4 space-y-3">
            <h4 className="text-xs font-semibold text-foreground">Nova Pergunta</h4>

            <div>
              <Label htmlFor="pq-texto" className="text-xs text-muted-foreground">Texto da pergunta *</Label>
              <Input
                id="pq-texto"
                className="mt-1.5"
                placeholder="Ex.: Como você avalia o ambiente de trabalho?"
                value={perguntaForm.texto}
                onChange={(e) => setPerguntaForm((f) => ({ ...f, texto: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="pq-tipo" className="text-xs text-muted-foreground">Tipo</Label>
              <select
                id="pq-tipo"
                className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={perguntaForm.tipo}
                onChange={(e) => setPerguntaForm((f) => ({ ...f, tipo: e.target.value as PerguntaTipo }))}
              >
                <option value="escolha_unica">Escolha Única</option>
                <option value="multipla_escolha">Múltipla Escolha</option>
                <option value="texto_aberto">Texto Livre</option>
                <option value="nps">NPS (0–10)</option>
              </select>
            </div>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={perguntaForm.obrigatoria}
                  onChange={(e) => setPerguntaForm((f) => ({ ...f, obrigatoria: e.target.checked }))}
                  className="accent-primary"
                />
                Obrigatória
              </label>
              {perguntaForm.tipo !== "texto_aberto" && (
                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={perguntaForm.permite_comentario}
                    onChange={(e) => setPerguntaForm((f) => ({ ...f, permite_comentario: e.target.checked }))}
                    className="accent-primary"
                  />
                  Permitir comentário
                </label>
              )}
            </div>

            {perguntaError && <p className="text-xs text-destructive">{perguntaError}</p>}

            <div className="flex gap-2">
              <Button size="sm" className="h-8 text-xs" onClick={() => void addPergunta()} disabled={savingPergunta}>
                {savingPergunta && <Loader2 className="h-3 w-3 mr-1 animate-spin" />} Adicionar
              </Button>
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => { setAddPerguntaOpen(false); setPerguntaForm(EMPTY_PERGUNTA); }}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {/* Questions list */}
        {perguntas.length === 0 && !loadingQ ? (
          <p className="text-xs text-muted-foreground text-center py-8">
            {isDraft ? "Nenhuma pergunta ainda. Clique em \"Adicionar\" para começar." : "Nenhuma pergunta cadastrada."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {perguntas.map((p, idx) => (
              <li key={p.id} className="px-4 py-3">
                {/* Question header */}
                <div className="flex items-start gap-2">
                  <span className="text-[10px] text-muted-foreground mt-0.5 w-5 flex-shrink-0">{idx + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${TIPO_CLASS[p.tipo]}`}>
                        {TIPO_LABEL[p.tipo]}
                      </span>
                      {p.obrigatoria && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <CheckCircle2 className="h-3 w-3" /> Obrigatória
                        </span>
                      )}
                      {p.permite_comentario && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <MessageSquare className="h-3 w-3" /> Comentário
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-foreground mt-1">{p.texto}</p>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    {isDraft && (
                      <>
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0" disabled={idx === 0} onClick={() => void moverPergunta(p.id, "up")}>
                          <ChevronUp className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0" disabled={idx === perguntas.length - 1} onClick={() => void moverPergunta(p.id, "down")}>
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                    {(p.tipo === "escolha_unica" || p.tipo === "multipla_escolha") && (
                      <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2" onClick={() => toggleExpand(p.id)}>
                        {expanded[p.id] ? "Fechar" : `Opções (${p.opcoes?.length ?? 0})`}
                      </Button>
                    )}
                    {isDraft && (
                      <Button
                        size="sm" variant="ghost"
                        className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                        onClick={async () => {
                          const r = await removerPergunta(p.id);
                          if (!r.ok) toast.error(r.message ?? "Erro ao remover.");
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Options panel */}
                {expanded[p.id] && (p.tipo === "escolha_unica" || p.tipo === "multipla_escolha") && (
                  <div className="mt-3 ml-7 space-y-2">
                    <ul className="space-y-1">
                      {(p.opcoes ?? []).map((o) => (
                        <li key={o.id} className="flex items-center gap-2 text-xs text-foreground">
                          <span className="w-4 h-4 rounded border border-border flex-shrink-0" />
                          <span className="flex-1">{o.rotulo}</span>
                          {isDraft && (
                            <Button
                              size="sm" variant="ghost" className="h-5 w-5 p-0 text-muted-foreground"
                              onClick={async () => {
                                const r = await removerOpcao(o.id);
                                if (!r.ok) toast.error(r.message ?? "Erro ao remover opção.");
                              }}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                    {isDraft && (
                      <div className="flex gap-2">
                        <Input
                          className="h-7 text-xs flex-1"
                          placeholder="Nova opção..."
                          value={newOpcao[p.id] ?? ""}
                          onChange={(e) => setNewOpcao((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === "Enter") void addOpcao(p.id); }}
                        />
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => void addOpcao(p.id)}>
                          Adicionar
                        </Button>
                      </div>
                    )}
                    {isDraft && (!p.opcoes || p.opcoes.length === 0) && (
                      <p className="text-[10px] text-muted-foreground">Nenhuma opção ainda.</p>
                    )}
                  </div>
                )}

                {/* NPS info */}
                {p.tipo === "nps" && (
                  <p className="ml-7 mt-1 text-[10px] text-muted-foreground">Escala de 0 a 10 (gerada automaticamente)</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}
