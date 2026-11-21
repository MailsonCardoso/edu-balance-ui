<?php

namespace App\Services;

use App\Models\Aluno;
use App\Models\Mensalidade;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class MatriculaService
{
    public const TIPO_MATRICULA = 'Matrícula';
    public const TIPO_REMATRICULA = 'Rematrícula';

    public function criarCotaMatricula(Aluno $aluno, string $tipo, int $ano): Mensalidade
    {
        $mesReferencia = "{$tipo}/{$ano}";
        $valor = (float) ($aluno->valor_mensalidade ?? 0);
        $vencimento = now()->startOfDay();

        $existente = Mensalidade::where('aluno_id', $aluno->id)
            ->where('mes_referencia', $mesReferencia)
            ->first();

        if ($existente?->isPago()) {
            return $existente;
        }

        $dados = [
            'valor' => $valor,
            'valor_cobrado' => $valor,
            'data_vencimento' => $vencimento->format('Y-m-d'),
            'data_pagamento' => null,
            'status' => $this->statusParaVencimento($vencimento),
            'forma_pagamento' => null,
            'origem' => null,
        ];

        if ($existente) {
            $existente->update($dados);

            return $existente->refresh();
        }

        return Mensalidade::create($dados + [
            'aluno_id' => $aluno->id,
            'mes_referencia' => $mesReferencia,
        ]);
    }

    public function cancelarPendenciasAnteriores(Aluno $aluno, int $ano): int
    {
        $canceladas = 0;

        $pendencias = $aluno->mensalidades()
            ->where('status', '!=', 'pago')
            ->where('status', '!=', 'cancelada')
            ->get();

        foreach ($pendencias as $mensalidade) {
            $anoReferencia = $this->anoDaReferencia($mensalidade->mes_referencia);

            if ($anoReferencia === null || $anoReferencia >= $ano) {
                continue;
            }

            $mensalidade->update(['status' => 'cancelada']);
            $canceladas++;
        }

        Log::info('Matricula: pendencias anteriores canceladas', [
            'aluno_id' => $aluno->id,
            'novo_ano' => $ano,
            'canceladas' => $canceladas,
        ]);

        return $canceladas;
    }

    public function gerarCotasDoAno(Aluno $aluno, int $ano, int $mesInicio = 1): int
    {
        $mesInicio = max(1, min(12, $mesInicio));
        $valor = (float) ($aluno->valor_mensalidade ?? 0);
        $dia = (int) ($aluno->dia_vencimento ?: 10);
        $criadas = 0;

        for ($mes = $mesInicio; $mes <= 12; $mes++) {
            $mm = str_pad((string) $mes, 2, '0', STR_PAD_LEFT);
            $mesReferencia = "{$mm}/{$ano}";
            $ultimoDia = (int) Carbon::create($ano, $mes, 1)->daysInMonth;
            $diaVencimento = min($dia, $ultimoDia);
            $vencimento = Carbon::create($ano, $mes, $diaVencimento)->startOfDay();

            $existente = Mensalidade::where('aluno_id', $aluno->id)
                ->where('mes_referencia', $mesReferencia)
                ->first();

            if ($existente?->isPago()) {
                continue;
            }

            $dados = [
                'valor' => $valor,
                'valor_cobrado' => $valor,
                'data_vencimento' => $vencimento->format('Y-m-d'),
                'data_pagamento' => null,
                'status' => $this->statusParaVencimento($vencimento),
                'forma_pagamento' => null,
                'origem' => null,
            ];

            if ($existente) {
                $existente->update($dados);
                continue;
            }

            Mensalidade::create($dados + [
                'aluno_id' => $aluno->id,
                'mes_referencia' => $mesReferencia,
            ]);
            $criadas++;
        }

        Log::info('Matricula: cotas do ano geradas', [
            'aluno_id' => $aluno->id,
            'ano' => $ano,
            'mes_inicio' => $mesInicio,
            'criadas' => $criadas,
        ]);

        return $criadas;
    }

    public function posPagamento(Mensalidade $mensalidade): void
    {
        if (!$mensalidade->isPago()) {
            return;
        }

        $info = $this->parseReferenciaMatricula($mensalidade->mes_referencia);

        if (!$info) {
            return;
        }

        $aluno = $mensalidade->aluno;

        if (!$aluno) {
            return;
        }

        $mesInicio = $info['tipo'] === self::TIPO_MATRICULA
            ? $this->mesInicioMatricula($aluno, $info['ano'], $mensalidade)
            : 1;

        $this->gerarCotasDoAno($aluno, $info['ano'], $mesInicio);
    }

    public function statusParaVencimento(Carbon $vencimento): string
    {
        $hoje = now()->startOfDay();
        $vencimento = $vencimento->copy()->startOfDay();

        if ($vencimento->lt($hoje)) {
            return 'atrasado';
        }

        $mesVencimento = $vencimento->copy()->startOfMonth();
        $mesAtual = $hoje->copy()->startOfMonth();

        if ($mesVencimento->lte($mesAtual)) {
            return 'pendente';
        }

        $mesSeguinte = $mesAtual->copy()->addMonth();

        if ($mesVencimento->equalTo($mesSeguinte) && $hoje->day >= 28) {
            return 'pendente';
        }

        return 'agendada';
    }

    public function anoDaReferencia(string $mesReferencia): ?int
    {
        if (preg_match('/(\d{4})\s*$/', $mesReferencia, $matches)) {
            return (int) $matches[1];
        }

        return null;
    }

    /**
     * @return array{tipo: string, ano: int}|null
     */
    public function parseReferenciaMatricula(string $mesReferencia): ?array
    {
        if (preg_match('/^(Matrícula|Rematrícula)\/(\d{4})$/u', $mesReferencia, $matches)) {
            return ['tipo' => $matches[1], 'ano' => (int) $matches[2]];
        }

        return null;
    }

    private function mesInicioMatricula(Aluno $aluno, int $ano, Mensalidade $matricula): int
    {
        $referencia = $matricula->created_at ?? now();

        if ((int) $referencia->year === $ano) {
            return (int) $referencia->month;
        }

        $criadoAluno = $aluno->created_at;

        if ($criadoAluno && (int) $criadoAluno->year === $ano) {
            return (int) $criadoAluno->month;
        }

        return 1;
    }
}
