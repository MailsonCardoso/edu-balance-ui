<?php

namespace App\Console\Commands;

use App\Models\Mensalidade;
use App\Services\MatriculaService;
use Illuminate\Console\Command;

class LiberarMensalidadesAgendadas extends Command
{
    protected $signature = 'mensalidades:liberar-agendadas';

    protected $description = 'Libera as cotas agendadas do mes corrente e do proximo mes a partir do dia 28';

    public function handle(MatriculaService $matriculaService): int
    {
        $limite = now()->startOfMonth()->addMonths(2);

        $agendadas = Mensalidade::where('status', 'agendada')
            ->where('data_vencimento', '<', $limite)
            ->get();

        $liberadas = 0;

        foreach ($agendadas as $mensalidade) {
            $novoStatus = $matriculaService->statusParaVencimento($mensalidade->data_vencimento);

            if ($novoStatus === 'agendada') {
                continue;
            }

            $mensalidade->update(['status' => $novoStatus]);
            $liberadas++;
        }

        $this->info("Cotas liberadas: {$liberadas}");

        return Command::SUCCESS;
    }
}
