<?php

namespace App\Http\Requests\Concerns;

use App\Models\Aluno;
use App\Models\Associado;

trait AuthorizesAssociadoMensalidade
{
    public function authorize(): bool
    {
        $token = $this->bearerToken();
        if (!$token) {
            return false;
        }

        $associado = Associado::where('api_token', $token)->first();
        if (!$associado) {
            return false;
        }

        $mensalidade = $this->route('mensalidade');
        if (!$mensalidade) {
            return false;
        }

        $cpfLimpo = preg_replace('/\D/', '', $associado->cpf);
        $cpfFormatado = preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $cpfLimpo);

        $alunos = Aluno::where('cpf_responsavel', $cpfLimpo)
            ->orWhere('cpf_responsavel', $cpfFormatado)
            ->pluck('id')
            ->toArray();

        return in_array($mensalidade->aluno_id, $alunos);
    }
}
