<?php

namespace App\Console\Commands;

use App\Models\Aluno;
use App\Models\Associado;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class LimparAlunoTeste extends Command
{
    protected $signature = 'aluno:limpar-teste
        {identificador : ID do aluno ou CPF do aluno/responsável}
        {--force : Confirma a exclusão definitiva}';

    protected $description = 'Remove um aluno de teste e todos os registros financeiros vinculados a ele';

    public function handle(): int
    {
        $aluno = $this->resolverAluno((string) $this->argument('identificador'));

        if ($aluno === null) {
            return Command::FAILURE;
        }

        if (is_string($aluno)) {
            $this->error($aluno);
            return Command::FAILURE;
        }

        $mensalidadeIds = DB::table('mensalidades')
            ->where('aluno_id', $aluno->id)
            ->pluck('id')
            ->all();

        $pagamentos = DB::table('pagamento_transacoes')
            ->whereIn('mensalidade_id', $mensalidadeIds)
            ->count();

        $historicosPagamento = DB::table('pagamento_historico')
            ->whereIn('mensalidade_id', $mensalidadeIds)
            ->count();

        $transacoes = DB::table('transactions')
            ->where('source_type', 'mensalidade')
            ->whereIn('source_id', $mensalidadeIds)
            ->count();

        $valorRecebido = DB::table('transactions')
            ->where('source_type', 'mensalidade')
            ->whereIn('source_id', $mensalidadeIds)
            ->sum('amount');

        $associado = Associado::where('aluno_id', $aluno->id)->first();

        $this->info('Aluno encontrado:');
        $this->line("  ID: {$aluno->id}");
        $this->line("  Nome: {$aluno->nome}");
        $this->line("  CPF: {$aluno->cpf}");
        $this->line("  Responsável: {$aluno->responsavel} ({$aluno->cpf_responsavel})");
        $this->line("  Turma: {$aluno->turma} - Ano letivo: {$aluno->ano_letivo}");
        $this->newLine();

        $this->table(['Tabela', 'Registros'], [
            ['Mensalidades', count($mensalidadeIds)],
            ['Históricos do aluno', DB::table('aluno_historicos')->where('aluno_id', $aluno->id)->count()],
            ['Pagamento transações', $pagamentos],
            ['Pagamento histórico', $historicosPagamento],
            ['Transações do caixa', $transacoes],
            ['Valor recebido em caixa', 'R$ ' . number_format((float) $valorRecebido, 2, ',', '.')],
        ]);

        if ($associado) {
            $this->warn(
                "Associado vinculado #{$associado->id} ({$associado->nome}) NÃO será removido automaticamente."
            );
        }

        if (!$this->option('force')) {
            $this->warn('Pré-visualização apenas. Nada foi apagado. Use --force para confirmar.');
            return Command::SUCCESS;
        }

        DB::table('pagamento_historico')->whereIn('mensalidade_id', $mensalidadeIds)->delete();
        DB::table('pagamento_transacoes')->whereIn('mensalidade_id', $mensalidadeIds)->delete();
        DB::table('transactions')
            ->where('source_type', 'mensalidade')
            ->whereIn('source_id', $mensalidadeIds)
            ->delete();
        DB::table('mensalidades')->whereIn('id', $mensalidadeIds)->delete();
        DB::table('aluno_historicos')->where('aluno_id', $aluno->id)->delete();
        $aluno->delete();

        $this->info('Aluno de teste removido com sucesso.');
        return Command::SUCCESS;
    }

    private function resolverAluno(string $identificador): Aluno|string|null
    {
        $identificador = trim($identificador);

        if ($identificador === '') {
            return 'Informe o ID ou o CPF do aluno de teste.';
        }

        if (ctype_digit($identificador)) {
            $aluno = Aluno::find((int) $identificador);

            if ($aluno) {
                return $aluno;
            }
        }

        $digitos = preg_replace('/\D/', '', $identificador);

        if (strlen($digitos) !== 11) {
            return 'Aluno não encontrado. Informe um ID válido ou um CPF com 11 dígitos.';
        }

        $formatado = preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $digitos);

        $candidatos = Aluno::whereIn('cpf', [$digitos, $formatado])
            ->orWhereIn('cpf_responsavel', [$digitos, $formatado])
            ->orderBy('id')
            ->get();

        if ($candidatos->isEmpty()) {
            return 'Nenhum aluno encontrado para o CPF informado.';
        }

        if ($candidatos->count() > 1) {
            $this->warn('Mais de um aluno encontrado para esse CPF. Use o ID para escolher:');
            $this->table(
                ['ID', 'Nome', 'Turma', 'Ano letivo'],
                $candidatos->map(fn (Aluno $aluno) => [
                    $aluno->id,
                    $aluno->nome,
                    $aluno->turma,
                    $aluno->ano_letivo,
                ])->all(),
            );

            return 'Nada foi apagado. Repita o comando informando o ID do aluno.';
        }

        return $candidatos->first();
    }
}
