<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(
            "ALTER TABLE mensalidades MODIFY COLUMN status ENUM('pendente','pago','atrasado','agendada','cancelada') NOT NULL DEFAULT 'pendente'"
        );
    }

    public function down(): void
    {
        DB::table('mensalidades')->where('status', 'agendada')->update(['status' => 'pendente']);
        DB::table('mensalidades')->where('status', 'cancelada')->update(['status' => 'atrasado']);

        DB::statement(
            "ALTER TABLE mensalidades MODIFY COLUMN status ENUM('pendente','pago','atrasado') NOT NULL DEFAULT 'pendente'"
        );
    }
};
