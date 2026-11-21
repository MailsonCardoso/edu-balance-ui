export type AlunoStatus = "ativo" | "inativo";
export type SituacaoFinanceira = "em_dia" | "em_atraso" | "inadimplente";
export type MensalidadeStatus = "pendente" | "pago" | "atrasado" | "agendada" | "cancelada";
export type FormaPagamento = "pix" | "debito" | "credito";
export type OrigemPagamento =
  | "mercadopago"
  | "caixa"
  | "admin"
  | "pix_manual"
  | "dinheiro"
  | "transferencia";

export interface Aluno {
  id: string;
  nome: string;
  sexo: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  email: string;
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  uf: string;
  nomePai?: string;
  nomeMae?: string;
  responsavel: string;
  cpfResponsavel: string;
  telefoneResponsavel: string;
  turma: string;
  status: "ativo" | "inativo";
  valorMensalidade: number;
  diaVencimento: number;
  anoLetivo?: string;
  situacao?: "em_dia" | "em_atraso" | "inadimplente";
  foto?: string;
  fotoUrl?: string;
  historicoTurmas?: { turma: string; anoLetivo?: string }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Mensalidade {
  id: string;
  alunoId: string;
  mesReferencia: string;
  valor: number;
  valorCobrado?: number | null;
  dataVencimento: string;
  dataPagamento: string | null;
  status: MensalidadeStatus;
  formaPagamento: FormaPagamento | null;
  origem: OrigemPagamento | null;
  alunoNome?: string;
  alunoResponsavel?: string;
  alunoSexo?: string;
  alunoTurma?: string | null;
  alunoAnoLetivo?: string | null;
}

const romanos = ["1º", "2º", "3º", "4º", "5º", "6º", "7º", "8º", "9º"];
const letrasTurma = ["A", "B", "C"];

export const turmas: string[] = romanos.flatMap((romano) =>
  letrasTurma.map((letra) => `${romano} Ano ${letra}`),
);

const referenciaMatriculaRegex = /^(Matrícula|Rematrícula)\//i;
const serieTurmaRegex = /^\s*(\d+)\s*[º°o]?\s*Ano\s*([A-Za-z])/i;

export function ehCotaDeMatricula(mesReferencia: string): boolean {
  return referenciaMatriculaRegex.test(mesReferencia);
}

export function anoDaReferencia(mesReferencia: string): number {
  const match = mesReferencia.match(/(\d{4})\s*$/);
  return match ? Number(match[1]) : 0;
}

export function mesDaReferencia(mesReferencia: string): number {
  const match = mesReferencia.match(/^(\d{1,2})\//);
  return match ? Number(match[1]) : 0;
}

export function calcularProximaTurma(turma?: string | null): string {
  if (!turma) return "";
  const match = turma.match(serieTurmaRegex);
  if (!match) return "";
  const serie = Number(match[1]);
  const letra = match[2].toUpperCase();
  if (serie >= 9) return "";
  return `${serie + 1}º Ano ${letra}`;
}

export function ordenarCotas<T extends { mesReferencia: string }>(cotas: T[]): T[] {
  return [...cotas].sort((a, b) => {
    const aMatricula = ehCotaDeMatricula(a.mesReferencia);
    const bMatricula = ehCotaDeMatricula(b.mesReferencia);
    if (aMatricula !== bMatricula) return aMatricula ? -1 : 1;

    const diferencaAno = anoDaReferencia(b.mesReferencia) - anoDaReferencia(a.mesReferencia);
    if (diferencaAno !== 0) return diferencaAno;

    return mesDaReferencia(b.mesReferencia) - mesDaReferencia(a.mesReferencia);
  });
}
