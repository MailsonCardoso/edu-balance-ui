<?php

namespace App\Http\Controllers;

use App\Models\Aluno;
use App\Models\AlunoHistorico;
use App\Models\Associado;
use App\Services\MatriculaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AlunoController extends Controller
{
    public function __construct(
        private readonly MatriculaService $matriculaService,
    ) {}

    public function checkCpf(string $cpf, Request $request): JsonResponse
    {
        $query = Aluno::where('cpf', $cpf);
        if ($ignoreId = $request->query('ignore_id')) {
            $query->where('id', '!=', $ignoreId);
        }
        return response()->json(['exists' => $query->exists()]);
    }

    public function index()
    {
        return Aluno::with('historicos')->orderBy('created_at', 'desc')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nome' => 'required|string|max:120',
            'sexo' => 'required|in:masculino,feminino',
            'cpf' => 'nullable|string|max:14|unique:alunos,cpf',
            'data_nascimento' => 'required|string|max:10',
            'telefone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'cep' => 'required|string|max:9',
            'logradouro' => 'required|string|max:255',
            'numero' => 'required|string|max:20',
            'bairro' => 'required|string|max:255',
            'cidade' => 'required|string|max:255',
            'uf' => 'required|string|max:2',
            'nome_pai' => 'nullable|string|max:120',
            'nome_mae' => 'nullable|string|max:120',
            'responsavel' => 'required|string|max:255',
            'cpf_responsavel' => 'nullable|string|max:14',
            'telefone_responsavel' => 'nullable|string|max:20',
            'email_responsavel' => 'nullable|email|max:255',
            'turma' => 'required|string|max:50',
            'status' => 'required|in:ativo,inativo',
            'situacao' => 'required|in:em_dia,em_atraso,inadimplente',
            'valor_mensalidade' => 'nullable|numeric|min:0',
            'dia_vencimento' => 'nullable|integer|min:1|max:31',
            'ano_letivo' => 'nullable|string|max:4',
        ]);

        $aluno = DB::transaction(function () use ($validated) {
            if (empty($validated['ano_letivo'])) {
                $validated['ano_letivo'] = (string) now()->year;
            }

            $aluno = Aluno::create($validated);
            $ano = (int) $aluno->ano_letivo;

            $this->matriculaService->criarCotaMatricula(
                $aluno,
                MatriculaService::TIPO_MATRICULA,
                $ano,
            );

            AlunoHistorico::create([
                'aluno_id' => $aluno->id,
                'tipo' => 'matricula',
                'turma_nova' => $aluno->turma,
                'ano_letivo_novo' => (string) $ano,
                'valor_novo' => $aluno->valor_mensalidade,
            ]);

            return $aluno;
        });

        $this->sincronizarAssociado($aluno);

        return $aluno->load(['mensalidades', 'historicos']);
    }

    public function show(Aluno $aluno)
    {
        return $aluno->load([
            'historicos',
            'mensalidades' => fn ($query) => $query
                ->where('status', '!=', 'cancelada')
                ->orderBy('data_vencimento', 'desc'),
        ]);
    }

    public function update(Request $request, Aluno $aluno)
    {
        $validated = $request->validate([
            'nome' => 'sometimes|string|max:120',
            'sexo' => 'sometimes|in:masculino,feminino',
            'cpf' => 'nullable|string|max:14|unique:alunos,cpf,' . $aluno->id,
            'data_nascimento' => 'sometimes|string|max:10',
            'telefone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'cep' => 'sometimes|required|string|max:9',
            'logradouro' => 'sometimes|required|string|max:255',
            'numero' => 'sometimes|required|string|max:20',
            'bairro' => 'sometimes|required|string|max:255',
            'cidade' => 'sometimes|required|string|max:255',
            'uf' => 'sometimes|required|string|max:2',
            'nome_pai' => 'nullable|string|max:120',
            'nome_mae' => 'nullable|string|max:120',
            'responsavel' => 'sometimes|string|max:255',
            'cpf_responsavel' => 'nullable|string|max:14',
            'telefone_responsavel' => 'nullable|string|max:20',
            'email_responsavel' => 'nullable|email|max:255',
            'turma' => 'sometimes|string|max:50',
            'status' => 'sometimes|in:ativo,inativo',
            'situacao' => 'sometimes|in:em_dia,em_atraso,inadimplente',
            'valor_mensalidade' => 'nullable|numeric|min:0',
            'dia_vencimento' => 'nullable|integer|min:1|max:31',
            'ano_letivo' => 'nullable|string|max:4',
        ]);

        $cpfResponsavelAnterior = $aluno->cpf_responsavel;

        $aluno->update($validated);
        $this->sincronizarAssociado($aluno, $cpfResponsavelAnterior);
        return $aluno;
    }

    public function extrato(Aluno $aluno): JsonResponse
    {
        $mensalidades = $aluno->mensalidades()
            ->where('status', '!=', 'cancelada')
            ->orderBy('data_vencimento', 'desc')
            ->get();

        $totalPago = $mensalidades->where('status', 'pago')->sum('valor');
        $totalPendente = $mensalidades->whereIn('status', ['pendente', 'atrasado'])->sum('valor');
        $totalAgendado = $mensalidades->where('status', 'agendada')->sum('valor');

        return response()->json([
            'aluno' => $aluno->load('historicos'),
            'mensalidades' => $mensalidades,
            'total_pago' => $totalPago,
            'total_pendente' => $totalPendente,
            'total_agendado' => $totalAgendado,
            'qtd_pagas' => $mensalidades->where('status', 'pago')->count(),
            'qtd_pendentes' => $mensalidades->whereIn('status', ['pendente', 'atrasado'])->count(),
            'qtd_agendadas' => $mensalidades->where('status', 'agendada')->count(),
        ]);
    }

    public function rematricular(Request $request, Aluno $aluno): JsonResponse
    {
        if (preg_match('/^\s*9\s*[º°o]/iu', (string) $aluno->turma)) {
            return response()->json([
                'message' => 'Aluno concluinte do 9º Ano (Ensino Fundamental finalizado).',
            ], 422);
        }

        $validated = $request->validate([
            'turma' => 'required|string|max:50',
            'ano_letivo' => 'required|digits:4',
            'valor_mensalidade' => 'required|numeric|min:0',
            'dia_vencimento' => 'nullable|integer|min:1|max:31',
        ]);

        $novoAno = (int) $validated['ano_letivo'];
        $anoAtual = (int) ($aluno->ano_letivo ?: now()->year);

        if ($novoAno <= $anoAtual) {
            return response()->json([
                'message' => 'O novo ano letivo deve ser posterior ao ano atual.',
            ], 422);
        }

        $turmaAnterior = $aluno->turma;
        $anoAnterior = $aluno->ano_letivo;
        $valorAnterior = $aluno->valor_mensalidade;

        $resultado = DB::transaction(function () use ($aluno, $validated, $novoAno, $turmaAnterior, $anoAnterior, $valorAnterior) {
            $canceladas = $this->matriculaService->cancelarPendenciasAnteriores($aluno, $novoAno);

            $aluno->update([
                'turma' => $validated['turma'],
                'ano_letivo' => (string) $novoAno,
                'valor_mensalidade' => $validated['valor_mensalidade'],
                'dia_vencimento' => $validated['dia_vencimento'] ?? $aluno->dia_vencimento ?? 10,
                'status' => 'ativo',
                'situacao' => 'em_dia',
            ]);

            $cota = $this->matriculaService->criarCotaMatricula(
                $aluno->refresh(),
                MatriculaService::TIPO_REMATRICULA,
                $novoAno,
            );

            AlunoHistorico::create([
                'aluno_id' => $aluno->id,
                'tipo' => 'rematricula',
                'turma_anterior' => $turmaAnterior,
                'turma_nova' => $aluno->turma,
                'ano_letivo_anterior' => $anoAnterior,
                'ano_letivo_novo' => (string) $novoAno,
                'valor_anterior' => $valorAnterior,
                'valor_novo' => $aluno->valor_mensalidade,
            ]);

            return [
                'canceladas' => $canceladas,
                'cota' => $cota,
            ];
        });

        return response()->json([
            'aluno' => $aluno->load([
                'historicos',
                'mensalidades' => fn ($query) => $query
                    ->where('status', '!=', 'cancelada')
                    ->orderBy('data_vencimento', 'desc'),
            ]),
            'canceladas' => $resultado['canceladas'],
            'cota_rematricula' => $resultado['cota'],
            'message' => "Rematrícula registrada. Cota de {$resultado['cota']->mes_referencia} gerada.",
        ]);
    }

    public function destroy(Aluno $aluno)
    {
        $aluno->historicos()->delete();
        $aluno->delete();
        return response()->noContent();
    }

    private function sincronizarAssociado(Aluno $aluno, ?string $cpfResponsavelAnterior = null): void
    {
        $cpfAtual = preg_replace('/\D/', '', (string) $aluno->cpf_responsavel);
        $cpfAnterior = preg_replace('/\D/', '', (string) $cpfResponsavelAnterior);

        if ($cpfAtual === '' && $cpfAnterior === '') return;

        $associado = Associado::where('aluno_id', $aluno->id)->first();

        if (!$associado) {
            $cpfsBusca = array_values(array_unique(array_filter([$cpfAnterior, $cpfAtual])));

            if (!empty($cpfsBusca)) {
                $associado = Associado::whereIn('cpf', $cpfsBusca)->first();
            }
        }

        if (!$associado) return;

        $dados = [];

        if (!empty($aluno->responsavel) && $associado->nome !== $aluno->responsavel) {
            $dados['nome'] = $aluno->responsavel;
        }

        if ($cpfAtual !== '' && $associado->cpf !== $cpfAtual) {
            $cpfEmUso = Associado::where('cpf', $cpfAtual)
                ->where('id', '!=', $associado->id)
                ->exists();

            if (!$cpfEmUso) {
                $dados['cpf'] = $cpfAtual;

                $cpfAntigo = preg_replace('/\D/', '', (string) $associado->cpf);

                if ($cpfAntigo !== '' && $this->senhaDerivadaDoCpf($associado->password, $cpfAntigo)) {
                    $dados['password'] = $cpfAtual;
                }
            }
        }

        $email = $aluno->email_responsavel ?? $aluno->email;

        if (!empty($email) && $associado->email !== $email) {
            $emailEmUso = Associado::where('email', $email)
                ->where('id', '!=', $associado->id)
                ->exists();

            if (!$emailEmUso) {
                $dados['email'] = $email;
            }
        }

        if (!empty($dados)) {
            $associado->forceFill($dados)->save();
        }
    }

    private function senhaDerivadaDoCpf(?string $hash, string $cpf): bool
    {
        if (empty($hash)) {
            return false;
        }

        if (Hash::check($cpf, $hash)) {
            return true;
        }

        return strlen($cpf) >= 6 && Hash::check(substr($cpf, 0, 6), $hash);
    }
}
