<?php

use App\Models\Crop;
use App\Models\Item;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * SQLite ignores foreign key toggling inside a transaction.
     *
     * @var bool
     */
    public $withinTransaction = false;

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->rename('oranges seed', 'orange seeds');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->rename('orange seeds', 'oranges seed');
    }

    /**
     * crops_data.seed_item references items.name, so both change together.
     */
    private function rename(string $from, string $to): void
    {
        Schema::withoutForeignKeyConstraints(function () use ($from, $to): void {
            Item::where('name', $from)->update(['name' => $to]);
            Crop::where('seed_item', $from)->update(['seed_item' => $to]);
        });
    }
};
