<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\AuthorizesAssociadoMensalidade;
use Illuminate\Foundation\Http\FormRequest;

class StatusPagamentoRequest extends FormRequest
{
    use AuthorizesAssociadoMensalidade;

    public function rules(): array
    {
        return [];
    }
}
