<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AlunoHistorico extends Model
{
    protected $fillable = [
        'aluno_id',
        'tipo',
        'turma_anterior',
        'turma_nova',
        'ano_letivo_anterior',
        'ano_letivo_novo',
        'valor_anterior',
        'valor_novo',
    ];

    protected function casts(): array
    {
        return [
            'valor_anterior' => 'decimal:2',
            'valor_novo' => 'decimal:2',
        ];
    }

    public function aluno(): BelongsTo
    {
        return $this->belongsTo(Aluno::class);
    }
}
