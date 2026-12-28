<?php

namespace Tests\Feature\Controllers;

use App\Models\HealingItem;
use App\Models\Item;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

class BakeryControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
    }

    public function test_can_get_bakery()
    {
        $this->actingAs($this->RandomUser)
            ->get('/bakery')
            ->assertStatus(200);
    }

    public function test_retrieve_store_items()
    {
        $response = $this->actingAs($this->RandomUser)
            ->get('/bakery/store');

        $response->assertStatus(200);
        $response->json();
    }

    public function test_every_bakery_item_exists_as_item()
    {
        $bakeryItemNames = HealingItem::where('bakery_item', 1)->pluck('item');

        $missingNames = $bakeryItemNames->diff(Item::pluck('name'));

        $this->assertSame([], $missingNames->values()->all());
    }

    #[Group('store-purchase')]
    public function test_buy_bakery_item()
    {
        $HealingItem = HealingItem::where('item', 'bread')->firstOrFail();

        $RequiredItems = $HealingItem->requiredItems;

        $amount = 5;

        foreach ($RequiredItems as $key => $RequiredItem) {
            $this->insertItemToInventory($this->RandomUser, $RequiredItem->required_item, ($RequiredItem->amount * $amount) + 2);
        }

        $this->insertCurrencyToInventory($this->RandomUser, $HealingItem->price * $amount);

        $response = $this->actingAs($this->RandomUser)->post('/bakery/make', [
            'item' => $HealingItem->item,
            'amount' => $amount,
        ]);

        $response->assertStatus(200);
        $response->json();

        $this->assertDatabaseHas('inventory', [
            'user_id' => $this->RandomUser->id,
            'item_id' => Item::where('name', $HealingItem->item)->value('item_id'),
            'amount' => $amount,
        ]);

        foreach ($RequiredItems as $key => $RequiredItem) {
            $this->assertDatabaseHas('inventory', [
                'user_id' => $this->RandomUser->id,
                'item_id' => Item::where('name', $RequiredItem->required_item)->value('item_id'),
                'amount' => 2,
            ]);
        }
    }
}
