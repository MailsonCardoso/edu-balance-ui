import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  GraduationCap,
  Loader2,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";
import { PageHeader, StatusBadge, EmptyState } from "@/components/shared/Primitives";
import { AlunoSheet } from "@/components/shared/AlunoSheet";
import { AlunoAvatar } from "@/components/shared/AlunoAvatar";
import { FichaAlunoModal } from "@/components/shared/FichaAlunoModal";
import { RematriculaModal } from "@/components/shared/RematriculaModal";
import { maskPhone } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { turmas } from "@/lib/mock-data";
import type { Aluno } from "@/lib/mock-data";
import { toast } from "sonner";
import { fetchAlunos, createAluno, updateAluno, deleteAluno } from "@/lib/api/alunos";
import { cadastrarAssociado } from "@/lib/api/associado";

export const Route = createFileRoute("/alunos/")({
  component: AlunosList,
});

function AlunosList() {
  const [data, setData] = useState<Aluno[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [turma, setTurma] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fichaAluno, setFichaAluno] = useState<Aluno | null>(null);
  const [rematriculaAluno, setRematriculaAluno] = useState<Aluno | null>(null);
  const [sheetAluno, setSheetAluno] = useState<Aluno | null>(null);
  const [sheetMode, setSheetMode] = useState<"view" | "edit" | "create">("view");
  const [deleteTarget, setDeleteTarget] = useState<Aluno | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);

  useEffect(() => {
    fetchAlunos()
      .then(setData)
      .catch(() => toast.error("Erro ao carregar alunos"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () =>
      data.filter(
        (a) =>
          (!q ||
            a.nome.toLowerCase().includes(q.toLowerCase()) ||
            a.responsavel.toLowerCase().includes(q.toLowerCase())) &&
          (turma === "all" || a.turma === turma) &&
          (statusFilter === "all" || a.status === statusFilter),
      ),
    [data, q, turma, statusFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paged = useMemo(
    () => filtered.slice((page - 1) * perPage, page * perPage),
    [filtered, page, perPage],
  );

  useEffect(() => {
    setPage(1);
  }, [q, turma, statusFilter]);

  const handleSave = async (aluno: Aluno): Promise<Aluno | void> => {
    try {
      if (sheetMode === "create") {
        const created = await createAluno(aluno);
        setData((d) => [...d, created]);

        const cpfLimpo = (aluno.cpfResponsavel || "").replace(/\D/g, "");
        if (aluno.responsavel && cpfLimpo) {
          try {
            await cadastrarAssociado({
              nome: aluno.responsavel,
              cpf: cpfLimpo,
              email: aluno.email,
              telefone: aluno.telefoneResponsavel,
              nome_aluno: aluno.nome,
              password: cpfLimpo,
            });
            toast.success("Aluno e responsável cadastrados com sucesso!");
          } catch (assocErr: unknown) {
            const apiErr = assocErr as {
              response?: { data?: { message?: string; errors?: Record<string, string[]> } };
            };
            const assocMsg =
              apiErr.response?.data?.message ||
              apiErr.response?.data?.errors?.cpf?.[0] ||
              apiErr.response?.data?.errors?.email?.[0] ||
              "erro desconhecido";
            console.error("Erro ao criar associado:", assocErr);
            toast.error(
              `Aluno criado, mas falha ao cadastrar responsável como associado: ${assocMsg}`,
            );
          }
        } else {
          toast.warning(
            "Aluno cadastrado, mas responsável não virou associado: informe o CPF do responsável.",
          );
        }

        setSheetAluno(null);
        setSheetMode("view");
        return created;
      } else {
        const updated = await updateAluno(aluno.id, aluno);
        setData((d) => d.map((a) => (a.id === updated.id ? updated : a)));
        toast.success("Aluno atualizado com sucesso!");
        setSheetAluno(updated);
        return updated;
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { errors?: Record<string, string[]> } } };
      const msg = apiErr.response?.data?.errors?.cpf?.[0] || "Erro ao salvar aluno";
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAluno(deleteTarget.id);
      setData((d) => d.filter((a) => a.id !== deleteTarget.id));
      if (fichaAluno?.id === deleteTarget.id) setFichaAluno(null);
      if (rematriculaAluno?.id === deleteTarget.id) setRematriculaAluno(null);
      toast.success("Aluno removido");
      setDeleteTarget(null);
    } catch {
      toast.error("Erro ao excluir aluno");
    }
  };

  return (
    <>
      <PageHeader
        title="Alunos"
        description={`${filtered.length} aluno(s) encontrado(s)`}
        actions={
          <Button
            onClick={() => {
              setSheetAluno(null);
              setSheetMode("create");
            }}
          >
            <Plus className="size-4" /> Novo aluno
          </Button>
        }
      />

      <div className="bg-card rounded-xl border border-border">
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-border">
          <div className="relative flex-1">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome ou responsável..."
              className="pl-9 h-10"
            />
          </div>
          <Select value={turma} onValueChange={setTurma}>
            <SelectTrigger className="w-44 h-10">
              <SelectValue placeholder="Todas as turmas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {turmas.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 h-10">
              <SelectValue placeholder="Todos os status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Nenhum aluno encontrado"
              description="Ajuste os filtros ou cadastre um novo aluno."
            />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 sm:gap-5">
              {paged.map((a) => (
                <div
                  key={a.id}
                  className="bg-card rounded-2xl border border-border p-4 hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between group relative"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <AlunoAvatar
                        foto={a.fotoUrl || a.foto}
                        nome={a.nome}
                        subtitulo={
                          a.turma
                            ? `Turma: ${a.turma}${a.anoLetivo ? ` · Ano ${a.anoLetivo}` : ""}`
                            : undefined
                        }
                        size="lg"
                        className="transition-transform group-hover:scale-105 shrink-0"
                      />
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <StatusBadge status={a.status} />
                      </div>
                    </div>

                    <Link
                      to="/alunos/$id"
                      params={{ id: a.id }}
                      className="block font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-1 capitalize"
                      title={a.nome}
                    >
                      {a.nome}
                    </Link>

                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground/90 leading-none">
                        {a.turma || "—"}
                      </span>
                      {a.anoLetivo && (
                        <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-muted text-foreground leading-none border border-border/60">
                          {a.anoLetivo}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-border/60 text-xs text-muted-foreground space-y-1.5">
                      <div className="flex items-center gap-2 truncate">
                        <User className="size-3.5 shrink-0 text-muted-foreground/70" />
                        <span className="truncate capitalize" title={a.responsavel}>
                          {a.responsavel}
                        </span>
                      </div>
                      {a.telefoneResponsavel && (
                        <div className="flex items-center gap-2 truncate">
                          <Phone className="size-3.5 shrink-0 text-muted-foreground/70" />
                          <span>{maskPhone(a.telefoneResponsavel)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border/80 flex items-center justify-between gap-2 w-full min-w-0">
                    <button
                      type="button"
                      onClick={() => setFichaAluno(a)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-[#D62828] text-[#D62828] hover:text-white border border-red-200/80 font-bold text-xs whitespace-nowrap shrink-0 transition-all shadow-xs active:scale-95 cursor-pointer"
                    >
                      <FileText className="size-3.5 shrink-0" />
                      <span className="whitespace-nowrap">Ficha do Aluno</span>
                    </button>
                    <div className="flex items-center justify-end gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRematriculaAluno(a)}
                        className="size-7 rounded-lg flex items-center justify-center hover:bg-emerald-50 text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                        title="Rematricular Aluno"
                      >
                        <GraduationCap className="size-4 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSheetAluno(a);
                          setSheetMode("edit");
                        }}
                        className="size-7 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Editar"
                      >
                        <Pencil className="size-3.5 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(a)}
                        className="size-7 rounded-lg flex items-center justify-center hover:bg-destructive/10 text-destructive transition-colors cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="size-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!loading && filtered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>
                Exibindo {(page - 1) * perPage + 1}-{Math.min(page * perPage, filtered.length)} de{" "}
                {filtered.length}
              </span>
              <Select
                value={String(perPage)}
                onValueChange={(v) => {
                  setPerPage(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-20 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[20, 50, 100].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}/pág
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const p = start + i;
                if (p > totalPages) return null;
                return (
                  <Button
                    key={p}
                    variant={p === page ? "default" : "outline"}
                    size="sm"
                    className="w-9"
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Próximo
              </Button>
            </div>
          </div>
        )}
      </div>

      <AlunoSheet
        key={sheetMode + (sheetAluno?.id ?? "new")}
        open={!!sheetAluno || sheetMode === "create"}
        onOpenChange={(open) => {
          if (!open) {
            setSheetAluno(null);
            setSheetMode("view");
          }
        }}
        aluno={sheetAluno}
        mode={sheetMode}
        onSave={handleSave}
        onFotoChange={(updated) => {
          setData((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
          if (fichaAluno?.id === updated.id) setFichaAluno(updated);
        }}
      />

      <FichaAlunoModal
        aluno={fichaAluno}
        open={!!fichaAluno}
        onOpenChange={(open) => {
          if (!open) setFichaAluno(null);
        }}
        onEdit={(aluno) => {
          setFichaAluno(null);
          setSheetAluno(aluno);
          setSheetMode("edit");
        }}
        onRematricular={(aluno) => {
          setFichaAluno(null);
          setRematriculaAluno(aluno);
        }}
      />

      <RematriculaModal
        aluno={rematriculaAluno}
        open={!!rematriculaAluno}
        onOpenChange={(open) => {
          if (!open) setRematriculaAluno(null);
        }}
        onSuccess={(updated) => {
          setData((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
          if (fichaAluno?.id === updated.id) {
            setFichaAluno(updated);
          }
        }}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir aluno</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteTarget?.nome}</strong>? Esta ação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sim, excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
