<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * SQLite cannot use change() here: the inline UNIQUE on level creates a
     * reserved sqlite_autoindex_* name that Laravel fails to recreate.
     */
    public function up(): void
    {
        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::statement('CREATE TABLE level_data_backup AS SELECT * FROM level_data');
            Schema::drop('level_data');

            Schema::create('level_data', function (Blueprint $table) {
                $table->integer('level')->unique('level_data_level_unique');
                $table->integer('next_Level')->nullable();
                $table->integer('max_farm_workers');
                $table->integer('max_mine_workers');
                $table->integer('max_warriors');
                $table->integer('max_efficiency_level');
            });

            DB::statement('INSERT INTO level_data (level, next_Level, max_farm_workers, max_mine_workers, max_warriors, max_efficiency_level) SELECT level, next_Level, max_farm_workers, max_mine_workers, max_warriors, max_efficiency_level FROM level_data_backup');
            DB::statement('DROP TABLE level_data_backup');

            return;
        }

        Schema::table('level_data', function (Blueprint $table) {
            $table->integer('max_mine_workers')->nullable(false)->change();
            $table->integer('max_warriors')->nullable(false)->change();
            $table->integer('max_farm_workers')->nullable(false)->change();
            $table->integer('max_efficiency_level')->nullable(false)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Not reversible: the previous nullable state cannot be restored safely.
    }
};
