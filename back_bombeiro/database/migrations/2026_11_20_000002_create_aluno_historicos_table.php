<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aluno_historicos', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('aluno_id');
            $table->index('aluno_id');
            $table->string('tipo', 20);
            $table->string('turma_anterior', 50)->nullable();
            $table->string('turma_nova', 50)->nullable();
            $table->string('ano_letivo_anterior', 4)->nullable();
            $table->string('ano_letivo_novo', 4)->nullable();
            $table->decimal('valor_anterior', 10, 2)->nullable();
            $table->decimal('valor_novo', 10, 2)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aluno_historicos');
    }
};
