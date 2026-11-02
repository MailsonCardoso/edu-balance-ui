import { useEffect, useState } from "react";
import { GraduationCap, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared/CurrencyInput";
import { updateAluno } from "@/lib/api/alunos";
import { turmas } from "@/lib/mock-data";
import type { Aluno } from "@/lib/mock-data";
import { toast } from "sonner";

interface RematriculaModalProps {
  aluno: Aluno | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (aluno: Aluno) => void;
}

export function RematriculaModal({ aluno, open, onOpenChange, onSuccess }: RematriculaModalProps) {
  const [turma, setTurma] = useState("");
  const [anoLetivo, setAnoLetivo] = useState("");
  const [valorMensalidade, setValorMensalidade] = useState(0);
  const [diaVencimento, setDiaVencimento] = useState(10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!aluno || !open) return;
    setTurma(aluno.turma || "");
    setAnoLetivo(aluno.anoLetivo || String(new Date().getFullYear()));
    setValorMensalidade(aluno.valorMensalidade ?? 0);
    setDiaVencimento(aluno.diaVencimento || 10);
  }, [aluno, open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!aluno) return;
    if (!turma) {
      toast.error("Selecione a nova turma");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAluno(aluno.id, {
        ...aluno,
        turma,
        anoLetivo,
        valorMensalidade,
        diaVencimento,
        status: "ativo",
      });
      toast.success("Rematrícula realizada com sucesso!");
      onSuccess?.(updated);
      onOpenChange(false);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || "Erro ao rematricular aluno");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <GraduationCap className="size-5 text-emerald-600" />
            Rematrícula
          </DialogTitle>
          <DialogDescription>
            Atualize a turma e os dados financeiros de{" "}
            <strong className="text-foreground">{aluno?.nome}</strong> para o novo ano letivo.
          </DialogDescription>
        </DialogHeader>

        <form id="rematricula-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Nova turma
            </label>
            <Select value={turma} onValueChange={setTurma}>
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Selecione a turma..." />
              </SelectTrigger>
              <SelectContent>
                {turmas.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Ano letivo
              </label>
              <Input
                className="h-10"
                placeholder="2026"
                maxLength={4}
                value={anoLetivo}
                onChange={(e) => setAnoLetivo(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Dia de vencimento
              </label>
              <Input
                className="h-10"
                type="number"
                min={1}
                max={31}
                value={diaVencimento || ""}
                onChange={(e) =>
                  setDiaVencimento(Math.min(31, Math.max(1, Number(e.target.value) || 1)))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Cota mensal (R$)
            </label>
            <CurrencyInput
              className="h-10"
              value={valorMensalidade}
              onChange={setValorMensalidade}
            />
          </div>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="rematricula-form"
            disabled={saving}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <GraduationCap className="size-4" />
            )}
            {saving ? "Rematriculando..." : "Confirmar rematrícula"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
