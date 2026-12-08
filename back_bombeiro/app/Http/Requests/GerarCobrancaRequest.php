<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\AuthorizesAssociadoMensalidade;
use Illuminate\Foundation\Http\FormRequest;

class GerarCobrancaRequest extends FormRequest
{
    use AuthorizesAssociadoMensalidade;

    public function rules(): array
    {
        return [
            'forma_pagamento' => 'sometimes|in:pix,bolbradesco',
        ];
    }
}
