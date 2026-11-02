import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Plus, Pencil, Trash2, Search, X, CheckCircle2, Info } from "lucide-react";
import { PageHeader, EmptyState, StatusBadge } from "@/components/shared/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { brl, fmtDate, todayStr } from "@/lib/format";
import { toast } from "sonner";
import {
  fetchRevenues,
  createRevenue,
  updateRevenue,
  deleteRevenue,
  type Revenue,
} from "@/lib/api/revenues";
import {
  fetchExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  type Expense,
} from "@/lib/api/expenses";
import { fetchCategories, type FinancialCategory } from "@/lib/api/financial-categories";

export const Route = createFileRoute("/financeiro/receita-despesa")({
  component: ReceitaDespesaPage,
});

type Tab = "receitas" | "despesas";

const statusLabelReceita: Record<string, string> = { pendente: "Pendente", recebido: "Recebido" };

function ReceitaDespesaPage() {
  const [tab, setTab] = useState<Tab>("receitas");

  return (
    <>
      <PageHeader title="Receita / Despesa" description="Controle de receitas e despesas avulsas" />

      <div className="flex items-center gap-1 mb-6 border-b border-border pb-2">
        {[
          { key: "receitas" as Tab, label: "Receitas" },
          { key: "despesas" as Tab, label: "Despesas" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium rounded-t-md transition-colors ${
              tab === t.key
                ? "text-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "receitas" ? <ReceitasSection /> : <DespesasSection />}
    </>
  );
}

function mensagemErroApi(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string; errors?: Record<string, string[]> } };
  };
  const errors = err.response?.data?.errors;
  if (errors) return Object.values(errors).flat().join(", ");
  return err.response?.data?.message || "Erro ao salvar";
}

type ReceitaForm = {
  descricao: string;
  valor: number;
  data: string;
  status: "pendente" | "recebido";
  financial_category_id: string;
  observacao: string;
};

function ReceitasSection() {
  const [data, setData] = useState<Revenue[]>([]);
  const [cats, setCats] = useState<FinancialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Revenue | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Revenue | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ReceitaForm>({
    descricao: "",
    valor: 0,
    data: "",
    status: "pendente",
    financial_category_id: "",
    observacao: "",
  });

  const carregar = async () => {
    try {
      const [r, c] = await Promise.all([fetchRevenues(), fetchCategories()]);
      setData(r);
      setCats(c.filter((x) => x.tipo === "receita"));
    } catch {
      toast.error("Erro ao carregar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const filtered = data.filter((r) => !q || r.descricao.toLowerCase().includes(q.toLowerCase()));

  const abrirForm = (item?: Revenue) => {
    if (item) {
      setForm({
        descricao: item.descricao,
        valor: item.valor,
        data: item.data,
        status: item.status,
        financial_category_id: String(item.financial_category_id || ""),
        observacao: item.observacao || "",
      });
      setSelected(item);
    } else {
      setForm({
        descricao: "",
        valor: 0,
        data: todayStr(),
        status: "pendente",
        financial_category_id: "",
        observacao: "",
      });
      setSelected(null);
    }
    setFormOpen(true);
  };

  const salvar = async () => {
    try {
      const payload = {
        ...form,
        valor: Number(form.valor),
        financial_category_id: form.financial_category_id
          ? Number(form.financial_category_id)
          : null,
      };
      let saved;
      if (selected) {
        saved = await updateRevenue(selected.id, payload);
      } else {
        saved = await createRevenue(payload);
      }

      toast.success(selected ? "Receita atualizada!" : "Receita criada!");
      setFormOpen(false);
      setSelected(null);
      await carregar();
    } catch (e: unknown) {
      toast.error(mensagemErroApi(e));
    }
  };

  const confirmarExclusao = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRevenue(deleteTarget.id);
      toast.success("Receita excluída");
      setDeleteTarget(null);
      await carregar();
    } catch {
      toast.error("Erro ao excluir");
    }
  };

  const totals = {
    pendente: filtered.filter((r) => r.status === "pendente").reduce((s, r) => s + r.valor, 0),
    recebido: filtered.filter((r) => r.status === "recebido").reduce((s, r) => s + r.valor, 0),
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Recebido</p>
          <p className="text-2xl font-semibold mt-1 text-success">{brl(totals.recebido)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Pendente</p>
          <p className="text-2xl font-semibold mt-1 text-warning">{brl(totals.pendente)}</p>
        </div>
      </div>
      <div className="bg-card rounded-xl border border-border">
        <div className="p-4 flex gap-3 border-b border-border">
          <div className="relative flex-1">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar..."
              className="pl-9 h-10"
            />
          </div>
          <Button onClick={() => abrirForm()}>
            <Plus className="size-4" /> Nova receita
          </Button>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="Sem receitas" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Categoria</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{r.descricao}</td>
                    <td className="px-4 py-3">{brl(r.valor)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.data)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.category?.nome || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${r.status === "recebido" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}
                      >
                        {statusLabelReceita[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => abrirForm(r)}
                        className="p-1.5 rounded hover:bg-accent"
                      >
                        <Pencil className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-4 sm:p-6">
          <SheetHeader className="pr-8">
            <SheetTitle>{selected ? "Editar" : "Nova"} receita</SheetTitle>
            <SheetDescription>Preencha os dados da receita</SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Descrição
              </label>
              <Input
                className="h-10"
                value={form.descricao}
                onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Valor (R$)
              </label>
              <Input
                type="number"
                step="0.01"
                className="h-10"
                value={form.valor || ""}
                onChange={(e) => setForm((f) => ({ ...f, valor: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Data
              </label>
              <Input
                type="date"
                className="h-10"
                value={form.data}
                onChange={(e) => setForm((f) => ({ ...f, data: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Status
              </label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, status: v as "pendente" | "recebido" }))
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="recebido">Recebido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.status === "recebido" && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-info/5 border border-info/20 text-xs text-info">
                <Info className="size-4 mt-0.5 shrink-0" />
                <span>
                  Ao salvar como <strong>Recebido</strong>, será registrada uma{" "}
                  <strong>entrada</strong> no Fluxo de Caixa automaticamente.
                </span>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Categoria
              </label>
              <Select
                value={form.financial_category_id}
                onValueChange={(v) => setForm((f) => ({ ...f, financial_category_id: v }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Sem categoria" />
                </SelectTrigger>
                <SelectContent>
                  {cats.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Observação
              </label>
              <Input
                className="h-10"
                value={form.observacao}
                onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
              />
            </div>
          </div>
          <div className="sticky bottom-0 pt-4 pb-2 bg-background border-t border-border mt-6 flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              <X className="size-4" /> Cancelar
            </Button>
            <Button onClick={salvar}>{selected ? "Salvar" : "Criar"}</Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir receita</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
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

type DespesaForm = {
  descricao: string;
  valor: number;
  data_vencimento: string;
  status: "pendente" | "pago" | "atrasado";
  financial_category_id: string;
  observacao: string;
};

function DespesasSection() {
  const [data, setData] = useState<Expense[]>([]);
  const [cats, setCats] = useState<FinancialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DespesaForm>({
    descricao: "",
    valor: 0,
    data_vencimento: "",
    status: "pendente",
    financial_category_id: "",
    observacao: "",
  });

  const carregar = async () => {
    try {
      const [r, c] = await Promise.all([fetchExpenses(), fetchCategories()]);
      setData(r);
      setCats(c.filter((x) => x.tipo === "despesa"));
    } catch {
      toast.error("Erro ao carregar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const filtered = data.filter((r) => !q || r.descricao.toLowerCase().includes(q.toLowerCase()));

  const abrirForm = (item?: Expense) => {
    if (item) {
      setForm({
        descricao: item.descricao,
        valor: item.valor,
        data_vencimento: item.data_vencimento,
        status: item.status,
        financial_category_id: String(item.financial_category_id || ""),
        observacao: item.observacao || "",
      });
      setSelected(item);
    } else {
      setForm({
        descricao: "",
        valor: 0,
        data_vencimento: todayStr(),
        status: "pendente",
        financial_category_id: "",
        observacao: "",
      });
      setSelected(null);
    }
    setFormOpen(true);
  };

  const salvar = async () => {
    try {
      const payload = {
        ...form,
        valor: Number(form.valor),
        financial_category_id: form.financial_category_id
          ? Number(form.financial_category_id)
          : null,
      };
      if (selected) {
        await updateExpense(selected.id, payload);
      } else {
        await createExpense(payload);
      }

      toast.success(selected ? "Despesa atualizada!" : "Despesa criada!");
      setFormOpen(false);
      setSelected(null);
      await carregar();
    } catch (e: unknown) {
      toast.error(mensagemErroApi(e));
    }
  };

  const pagar = async (e: Expense) => {
    try {
      await updateExpense(e.id, { status: "pago", data_pagamento: todayStr() });
      toast.success("Despesa paga!");
      await carregar();
    } catch {
      toast.error("Erro ao pagar");
    }
  };

  const confirmarExclusao = async () => {
    if (!deleteTarget) return;
    try {
      await deleteExpense(deleteTarget.id);
      toast.success("Excluída");
      setDeleteTarget(null);
      await carregar();
    } catch {
      toast.error("Erro ao excluir");
    }
  };

  const totals = {
    pago: data.filter((r) => r.status === "pago").reduce((s, r) => s + r.valor, 0),
    pendente: data.filter((r) => r.status !== "pago").reduce((s, r) => s + r.valor, 0),
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Pago</p>
          <p className="text-2xl font-semibold mt-1 text-success">{brl(totals.pago)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">A pagar</p>
          <p className="text-2xl font-semibold mt-1 text-warning">{brl(totals.pendente)}</p>
        </div>
      </div>
      <div className="bg-card rounded-xl border border-border">
        <div className="p-4 flex gap-3 border-b border-border">
          <div className="relative flex-1">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar..."
              className="pl-9 h-10"
            />
          </div>
          <Button onClick={() => abrirForm()}>
            <Plus className="size-4" /> Nova despesa
          </Button>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="Sem despesas" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium">Vencimento</th>
                  <th className="px-4 py-3 font-medium">Categoria</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{r.descricao}</td>
                    <td className="px-4 py-3">{brl(r.valor)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {fmtDate(r.data_vencimento)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{r.category?.nome || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {r.status !== "pago" && (
                          <button
                            onClick={() => pagar(r)}
                            className="p-1.5 rounded hover:bg-accent text-success"
                            title="Pagar"
                          >
                            <CheckCircle2 className="size-4" />
                          </button>
                        )}
                        <button
                          onClick={() => abrirForm(r)}
                          className="p-1.5 rounded hover:bg-accent"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(r)}
                          className="p-1.5 rounded hover:bg-accent text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-4 sm:p-6">
          <SheetHeader className="pr-8">
            <SheetTitle>{selected ? "Editar" : "Nova"} despesa</SheetTitle>
            <SheetDescription>Preencha os dados da despesa</SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Descrição
              </label>
              <Input
                className="h-10"
                value={form.descricao}
                onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Valor (R$)
              </label>
              <Input
                type="number"
                step="0.01"
                className="h-10"
                value={form.valor || ""}
                onChange={(e) => setForm((f) => ({ ...f, valor: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Data vencimento
              </label>
              <Input
                type="date"
                className="h-10"
                value={form.data_vencimento}
                onChange={(e) => setForm((f) => ({ ...f, data_vencimento: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Status
              </label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, status: v as "pendente" | "pago" | "atrasado" }))
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="atrasado">Atrasado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.status === "pago" && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-info/5 border border-info/20 text-xs text-info">
                <Info className="size-4 mt-0.5 shrink-0" />
                <span>
                  Ao salvar como <strong>Pago</strong>, será registrada uma <strong>saída</strong>{" "}
                  no Fluxo de Caixa automaticamente.
                </span>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Categoria
              </label>
              <Select
                value={form.financial_category_id}
                onValueChange={(v) => setForm((f) => ({ ...f, financial_category_id: v }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Sem categoria" />
                </SelectTrigger>
                <SelectContent>
                  {cats.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Observação
              </label>
              <Input
                className="h-10"
                value={form.observacao}
                onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
              />
            </div>
          </div>
          <div className="sticky bottom-0 pt-4 pb-2 bg-background border-t border-border mt-6 flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              <X className="size-4" /> Cancelar
            </Button>
            <Button onClick={salvar}>{selected ? "Salvar" : "Criar"}</Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir despesa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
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
