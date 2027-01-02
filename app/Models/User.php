<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * App\Models\User
 *
 * @property int $id
 * @property string $username
 * @property string $email
 * @property string|null $email_verified_at
 * @property string $password
 * @property string|null $pending_email
 * @property string|null $remember_token
 * @property \Carbon\CarbonInterface|null $created_at
 * @property \Carbon\CarbonInterface|null $updated_at
 * @property-read \App\Models\Hunger $hunger
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\Inventory> $inventory
 * @property-read int|null $inventory_count
 * @property-read \App\Models\UserData $player
 * @property-read \App\Models\UserData $userData
 * @property-read \App\Models\UserLevels $userLevels
 *
 * @method static \Database\Factories\UserFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereEmail($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereEmailVerifiedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User wherePassword($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereRememberToken($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereUsername($value)
 *
 * @mixin \Eloquent
 */
class User extends Authenticatable implements MustVerifyEmail
{
    /**
     * @use HasFactory<\Database\Factories\UserFactory>
     */
    use HasFactory, Notifiable;

    protected $fillable = ['username', 'password'];

    public $timestamps = false;

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'is_admin'   => 'boolean',
    ];

    /**
     * A pending email address is what gets verified, until it is confirmed.
     */
    public function getEmailForVerification(): string
    {
        return $this->pending_email ?? $this->email;
    }

    public function hasVerifiedEmail(): bool
    {
        return $this->pending_email === null && $this->email_verified_at !== null;
    }

    public function markEmailAsVerified(): bool
    {
        if ($this->pending_email !== null) {
            $this->email = $this->pending_email;
            $this->pending_email = null;
        }

        return $this->forceFill(['email_verified_at' => $this->freshTimestamp()])->save();
    }

    public function routeNotificationForMail(): string
    {
        return $this->getEmailForVerification();
    }

    /**
     * @return HasOne<UserData, $this>
     */
    public function userData(): HasOne
    {
        return $this->hasOne(UserData::class, 'username', 'username')->withDefault();
    }

    /**
     * @return HasOne<UserData, $this>
     */
    public function player(): HasOne
    {
        return $this->hasOne(UserData::class, 'username', 'username')->withDefault();
    }

    /**
     * @return HasOne<UserLevels, $this>
     */
    public function userLevels(): HasOne
    {
        return $this->hasOne(UserLevels::class)->withDefault();
    }

    /**
     * @return HasMany<Inventory, $this>
     */
    public function inventory(): HasMany
    {
        return $this->hasMany(Inventory::class);
    }

    /**
     * @return \Illuminate\Database\Eloquent\Relations\HasOne<\App\Models\Hunger, $this>
     */
    public function hunger(): HasOne
    {
        return $this->hasOne(Hunger::class)->withDefault();
    }
}
