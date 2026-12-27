<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('miner_workforce', function (Blueprint $table) {
            $table->integer('efficiency_level')->nullable(false)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('miner_workforce', function (Blueprint $table) {
            $table->integer('efficiency_level')->nullable()->change();
        });
    }
};
