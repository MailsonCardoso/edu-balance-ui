<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(
            "ALTER TABLE ouvidorias MODIFY COLUMN status ENUM('pendente','em_andamento','respondido','finalizado') NOT NULL DEFAULT 'pendente'"
        );
    }

    public function down(): void
    {
        DB::table('ouvidorias')->where('status', 'finalizado')->update(['status' => 'respondido']);

        DB::statement(
            "ALTER TABLE ouvidorias MODIFY COLUMN status ENUM('pendente','em_andamento','respondido') NOT NULL DEFAULT 'pendente'"
        );
    }
};
