import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Search, ChevronRight, Trash2, Send } from "lucide-react";
import { useCampanhas, type CampanhaInput } from "@/hooks/useCampanhas";
import { toast } from "sonner";
import type { Campanha, CampanhaStatus } from "@/types/rh";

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

const ALL_STATUSES: CampanhaStatus[] = ["rascunho", "publicada", "encerrada", "arquivada"];

const EMPTY_FORM: CampanhaInput = { titulo: "", descricao: "", data_inicio: null, data_fim: null };

export default function SatisfacaoPage() {
  const navigate = useNavigate();
  const { campanhas, loading, criarCampanha, mudarStatus, removerCampanha } = useCampanhas();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<CampanhaStatus | "todas">("todas");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CampanhaInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return campanhas.filter((c) => {
      const matchSearch = c.titulo.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === "todas" || c.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [campanhas, search, filterStatus]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const save = async () => {
    const titulo = form.titulo.trim();
    if (!titulo) { setErrorMsg("Título é obrigatório."); return; }
    if (titulo.length > 120) { setErrorMsg("Título deve ter no máximo 120 caracteres."); return; }
    if (form.descricao && form.descricao.length > 500) { setErrorMsg("Descrição deve ter no máximo 500 caracteres."); return; }
    if (form.data_inicio && form.data_fim && form.data_fim < form.data_inicio) {
      setErrorMsg("Data de fim deve ser igual ou posterior à data de início.");
      return;
    }
    setSaving(true);
    const result = await criarCampanha({
      titulo,
      descricao: form.descricao || null,
      data_inicio: form.data_inicio || null,
      data_fim: form.data_fim || null,
    });
    setSaving(false);
    if (!result.ok) { setErrorMsg(result.message ?? "Erro ao criar campanha."); return; }
    toast.success("Campanha criada com sucesso.");
    setFormOpen(false);
    setForm(EMPTY_FORM);
  };

  const publicar = async (c: Campanha) => {
    const result = await mudarStatus(c.id, "publicada");
    if (!result.ok) toast.error(result.message ?? "Erro ao publicar campanha.");
    else toast.success(`Campanha "${c.titulo}" publicada.`);
  };

  const excluir = async (c: Campanha) => {
    if (!confirm(`Excluir a campanha "${c.titulo}"? Esta ação não pode ser desfeita.`)) return;
    const result = await removerCampanha(c.id);
    if (!result.ok) toast.error(result.message ?? "Erro ao excluir campanha.");
    else toast.success("Campanha excluída.");
  };

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("pt-BR") : "—";

  return (
    <DashboardLayout title="Satisfação" subtitle="Gestão de campanhas de pesquisa de satisfação">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            Campanhas
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{campanhas.length} campanhas cadastradas</p>
        </div>
        <Button size="sm" className="h-8 text-xs gap-1.5" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Nova Campanha
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4 card-shadow mb-4 space-y-3">
        <div>
          <Label htmlFor="campanha-search" className="text-xs text-muted-foreground">Buscar campanha</Label>
          <div className="relative mt-1.5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="campanha-search"
              placeholder="Digite o título da campanha"
              className="pl-9 h-9 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilterStatus("todas")}
            className={`text-xs px-3 py-1 rounded-full border transition-colors ${filterStatus === "todas" ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border hover:bg-muted/80"}`}
          >
            Todas
          </button>
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${filterStatus === s ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border hover:bg-muted/80"}`}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Create form */}
      {formOpen && (
        <div className="bg-card border border-border rounded-xl p-4 card-shadow mb-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Nova Campanha</h3>

          <div>
            <Label htmlFor="c-titulo" className="text-xs text-muted-foreground">Título *</Label>
            <Input
              id="c-titulo"
              className="mt-1.5"
              placeholder="Ex.: Pesquisa de clima Q1 2026"
              maxLength={120}
              value={form.titulo}
              onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
            />
            <p className="text-[10px] text-muted-foreground mt-0.5 text-right">{form.titulo.length}/120</p>
          </div>

          <div>
            <Label htmlFor="c-descricao" className="text-xs text-muted-foreground">Descrição</Label>
            <textarea
              id="c-descricao"
              rows={3}
              maxLength={500}
              placeholder="Descreva o objetivo desta campanha"
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              value={form.descricao ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
            />
            <p className="text-[10px] text-muted-foreground mt-0.5 text-right">{(form.descricao ?? "").length}/500</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="c-inicio" className="text-xs text-muted-foreground">Data de início</Label>
              <Input
                id="c-inicio"
                type="date"
                className="mt-1.5 h-9 text-sm"
                value={form.data_inicio ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, data_inicio: e.target.value || null }))}
              />
            </div>
            <div>
              <Label htmlFor="c-fim" className="text-xs text-muted-foreground">Data de fim</Label>
              <Input
                id="c-fim"
                type="date"
                className="mt-1.5 h-9 text-sm"
                value={form.data_fim ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, data_fim: e.target.value || null }))}
              />
            </div>
          </div>

          {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}

          <div className="flex gap-2 pt-1">
            <Button size="sm" className="h-8 text-xs" onClick={() => void save()} disabled={saving}>
              {saving && <Loader2 className="h-3 w-3 mr-1 animate-spin" />} Salvar
            </Button>
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-card border border-border rounded-xl card-shadow overflow-hidden">
        {filtered.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-muted-foreground">Nenhuma campanha encontrada.</p>
            {campanhas.length === 0 && (
              <Button size="sm" variant="outline" className="mt-3 h-8 text-xs gap-1.5" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" /> Criar primeira campanha
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs" aria-label="Campanhas de satisfação">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Título</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Início</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Fim</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={c.id} className={i % 2 === 0 ? "" : "bg-muted/5"}>
                    <td className="px-4 py-3 font-medium text-foreground max-w-xs truncate">{c.titulo}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_CLASS[c.status]}`}>
                        {STATUS_LABEL[c.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(c.data_inicio)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(c.data_fim)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] gap-1"
                          onClick={() => navigate(`/satisfacao/campanhas/${c.id}`)}
                        >
                          Ver <ChevronRight className="h-3 w-3" />
                        </Button>
                        {c.status === "rascunho" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] gap-1 text-green-700 hover:text-green-700"
                              onClick={() => void publicar(c)}
                            >
                              <Send className="h-3 w-3" /> Publicar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] gap-1 text-destructive hover:text-destructive"
                              onClick={() => void excluir(c)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
