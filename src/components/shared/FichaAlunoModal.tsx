import type { ReactNode } from "react";
import { GraduationCap, Pencil, Printer } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/Primitives";
import { AlunoAvatar } from "@/components/shared/AlunoAvatar";
import type { Aluno } from "@/lib/mock-data";
import { brl, fmtDate, formatarCep, maskCPF, maskPhone } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FichaAlunoModalProps {
  aluno: Aluno | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (aluno: Aluno) => void;
  onRematricular?: (aluno: Aluno) => void;
}

const printStyles = `
  @media print {
    @page {
      size: A4 portrait;
      margin: 10mm 12mm 10mm 12mm;
    }
    html, body {
      background: #ffffff !important;
      color: #000000 !important;
      height: auto !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #root {
      display: none !important;
    }
    [data-radix-dialog-overlay] {
      display: none !important;
    }
    [data-radix-dialog-content] {
      position: static !important;
      inset: auto !important;
      transform: none !important;
      translate: none !important;
      scale: none !important;
      rotate: none !important;
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: none !important;
      overflow: visible !important;
      border: none !important;
      box-shadow: none !important;
      padding: 0 !important;
      margin: 0 !important;
      background: #ffffff !important;
      display: block !important;
    }
    button,
    .print\\:hidden,
    [data-radix-dialog-close] {
      display: none !important;
    }
    .print-avoid-break {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
  }
`;

function Info({
  label,
  value,
  className,
}: {
  label: string;
  value?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-0.5", className)}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="break-words text-sm font-medium text-foreground">{value || "—"}</p>
    </div>
  );
}

function FichaSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="print-avoid-break rounded-2xl border border-border bg-card p-4 print:p-3 sm:p-5">
      <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#D62828] print:mb-2">
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-x-5 gap-y-3 print:gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

export function FichaAlunoModal({
  aluno,
  open,
  onOpenChange,
  onEdit,
  onRematricular,
}: FichaAlunoModalProps) {
  if (!aluno) return null;

  const endereco = [aluno.logradouro, aluno.numero].filter(Boolean).join(", ");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[95vw] overflow-y-auto rounded-3xl border border-border bg-background p-4 shadow-2xl sm:max-w-4xl sm:p-6 lg:max-w-5xl lg:p-7">
        <style>{printStyles}</style>

        <DialogTitle className="sr-only">Ficha do aluno {aluno.nome}</DialogTitle>
        <DialogDescription className="sr-only">
          Prontuário individual e ficha cadastral do aluno.
        </DialogDescription>

        <div className="mb-4 hidden items-center justify-between border-b-2 border-slate-800 pb-3 print:mb-3 print:flex">
          <div className="flex items-center gap-3">
            <img
              src="/logotipo.jpeg"
              alt="Logo"
              className="size-14 rounded-full border border-slate-300 object-cover"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Associação de Pais e Amigos das Escolas Militares de Paço do Lumiar
              </p>
              <h1 className="text-base font-extrabold leading-tight text-slate-900">
                Colégio Militar 2 de Julho — CMCB XII
              </h1>
              <p className="text-xs font-semibold text-slate-700">
                Prontuário Individual e Ficha Cadastral do Aluno
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] font-medium text-slate-500">
            <p>
              Ano Letivo: <strong>{aluno.anoLetivo || "—"}</strong>
            </p>
            <p>Data de Emissão: {new Date().toLocaleDateString("pt-BR")}</p>
            <p>CNPJ: 70.437.115/0001-23</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-gradient-to-r from-[#D62828]/10 via-transparent to-transparent p-4 print:p-3">
          <AlunoAvatar
            foto={aluno.fotoUrl || aluno.foto}
            nome={aluno.nome}
            size="xl"
            className="shrink-0"
          />
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold capitalize text-foreground">{aluno.nome}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {aluno.turma || "—"}
              {aluno.anoLetivo ? ` · Ano ${aluno.anoLetivo}` : ""}
            </p>
            <div className="mt-2">
              <StatusBadge status={aluno.status} />
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-3 print:mt-3 print:space-y-2">
          <FichaSection title="1. Dados do Aluno">
            <Info label="CPF" value={aluno.cpf ? maskCPF(aluno.cpf) : undefined} />
            <Info
              label="Nascimento"
              value={aluno.dataNascimento ? fmtDate(aluno.dataNascimento) : undefined}
            />
            <Info
              label="Gênero"
              value={
                aluno.sexo === "feminino"
                  ? "Feminino"
                  : aluno.sexo === "masculino"
                    ? "Masculino"
                    : aluno.sexo
              }
            />
            <Info
              label="Telefone do Aluno"
              value={aluno.telefone ? maskPhone(aluno.telefone) : undefined}
            />
            <Info label="E-mail" value={aluno.email} />
          </FichaSection>

          <FichaSection title="2. Filiação e Responsável Legal">
            <Info label="Responsável Legal" value={aluno.responsavel} />
            <Info
              label="CPF"
              value={aluno.cpfResponsavel ? maskCPF(aluno.cpfResponsavel) : undefined}
            />
            <Info
              label="Telefone"
              value={aluno.telefoneResponsavel ? maskPhone(aluno.telefoneResponsavel) : undefined}
            />
            <Info label="Nome da Mãe" value={aluno.nomeMae} />
            <Info label="Nome do Pai" value={aluno.nomePai} />
          </FichaSection>

          <FichaSection title="3. Situação Escolar & Cota Associativa">
            <Info label="Turma Atual" value={aluno.turma} />
            <Info label="Ano Letivo" value={aluno.anoLetivo} />
            <Info
              label="Cota Mensal"
              value={
                <span className="font-bold text-emerald-600">
                  {brl(aluno.valorMensalidade || 0)}
                </span>
              }
            />
            <Info label="Vencimento da Cota" value={`Dia ${aluno.diaVencimento || 10}`} />
            {aluno.historicoTurmas && aluno.historicoTurmas.length > 0 && (
              <Info
                label="Histórico de Turmas"
                value={aluno.historicoTurmas
                  .map((h) => `${h.turma}${h.anoLetivo ? ` (${h.anoLetivo})` : ""}`)
                  .join(" · ")}
                className="sm:col-span-2 lg:col-span-3"
              />
            )}
          </FichaSection>

          <FichaSection title="4. Endereço Residencial">
            <Info
              label="Logradouro e Número"
              value={endereco}
              className="sm:col-span-2 lg:col-span-1"
            />
            <Info label="Bairro" value={aluno.bairro} />
            <Info label="Cidade/UF" value={[aluno.cidade, aluno.uf].filter(Boolean).join("/")} />
            <Info label="CEP" value={aluno.cep ? formatarCep(aluno.cep) : undefined} />
          </FichaSection>
        </div>

        <div className="mt-3 flex flex-col-reverse items-center justify-between gap-3 border-t border-border pt-4 print:hidden sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-9 w-full gap-1.5 rounded-xl px-4 text-xs hover:bg-muted sm:w-auto"
          >
            <Printer className="size-3.5" />
            <span>Imprimir Ficha</span>
          </Button>

          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            {onRematricular && (
              <Button
                type="button"
                size="sm"
                onClick={() => onRematricular(aluno)}
                className="h-9 w-full gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-95 sm:w-auto"
              >
                <GraduationCap className="size-3.5" />
                <span>Rematricular</span>
              </Button>
            )}

            {onEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(aluno);
                }}
                className="h-9 w-full gap-1.5 rounded-xl border-slate-300 px-4 text-xs text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                <Pencil className="size-3.5" />
                <span>Editar Cadastro</span>
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 w-full rounded-xl bg-slate-900 px-5 text-xs text-white hover:bg-slate-800 sm:w-auto"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
