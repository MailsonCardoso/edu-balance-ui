<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('mensalidades:liberar-agendadas')
    ->dailyAt('00:05')
    ->withoutOverlapping();
