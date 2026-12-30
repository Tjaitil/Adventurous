<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ProfileControllerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/profile')->assertRedirect('/login');
    }

    public function test_profile_page_renders_username_and_email(): void
    {
        $this->actingAs($this->RandomUser)
            ->get('/profile')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('ProfilePage')
                ->where('profile.username', $this->RandomUser->username)
                ->where('profile.email', $this->RandomUser->email)
                ->where('profile.pending_email', null));
    }

    public function test_email_change_sends_verification_to_new_address(): void
    {
        Notification::fake();

        $this->actingAs($this->RandomUser)
            ->post('/profile/email', ['email' => 'new@example.com', 'current_password' => 'password'])
            ->assertSessionHasNoErrors();

        Notification::assertSentTo($this->RandomUser, VerifyEmail::class, fn ($n, $channels, $notifiable) => $notifiable->routeNotificationFor('mail') === 'new@example.com');
        $this->assertSame('new@example.com', $this->RandomUser->fresh()->pending_email);
        $this->assertNotSame('new@example.com', $this->RandomUser->fresh()->email);
    }

    public function test_email_change_rejects_wrong_password(): void
    {
        Notification::fake();

        $this->actingAs($this->RandomUser)
            ->post('/profile/email', ['email' => 'new@example.com', 'current_password' => 'wrong'])
            ->assertSessionHasErrors('current_password');

        Notification::assertNothingSent();
    }

    public function test_email_change_rejects_taken_email(): void
    {
        $Other = User::factory()->create();

        $this->actingAs($this->RandomUser)
            ->post('/profile/email', ['email' => $Other->email, 'current_password' => 'password'])
            ->assertSessionHasErrors('email');
    }

    public function test_resend_sends_verification_again(): void
    {
        Notification::fake();
        $this->RandomUser->forceFill(['pending_email' => 'new@example.com'])->save();

        $this->actingAs($this->RandomUser)->post('/email/verification-notification');

        Notification::assertSentToTimes($this->RandomUser, VerifyEmail::class, 1);
    }

    public function test_signed_link_swaps_email(): void
    {
        $this->RandomUser->forceFill(['pending_email' => 'new@example.com'])->save();

        $this->actingAs($this->RandomUser)
            ->get($this->verificationUrl($this->RandomUser, 'new@example.com'))
            ->assertRedirect(route('profile'));

        $User = $this->RandomUser->fresh();
        $this->assertSame('new@example.com', $User->email);
        $this->assertNull($User->pending_email);
    }

    public function test_unsigned_link_is_rejected(): void
    {
        $this->RandomUser->forceFill(['pending_email' => 'new@example.com'])->save();

        $this->actingAs($this->RandomUser)
            ->get('/email/verify/'.$this->RandomUser->id.'/'.sha1('new@example.com'))
            ->assertForbidden();
    }

    public function test_expired_link_is_rejected(): void
    {
        $this->RandomUser->forceFill(['pending_email' => 'new@example.com'])->save();
        $Url = URL::temporarySignedRoute('verification.verify', now()->subMinute(), [
            'id' => $this->RandomUser->id,
            'hash' => sha1('new@example.com'),
        ]);

        $this->actingAs($this->RandomUser)->get($Url)->assertForbidden();
    }

    public function test_link_for_stale_pending_email_is_rejected(): void
    {
        $this->RandomUser->forceFill(['pending_email' => 'newer@example.com'])->save();

        $this->actingAs($this->RandomUser)
            ->get($this->verificationUrl($this->RandomUser, 'old@example.com'))
            ->assertForbidden();
    }

    public function test_password_reset_link_is_sent_and_throttled(): void
    {
        Notification::fake();

        $this->actingAs($this->RandomUser);
        $this->post('/profile/password/reset-link')->assertSessionHas('status', 'reset-link-sent');

        Notification::assertSentTo($this->RandomUser, ResetPassword::class);

        for ($i = 0; $i < 3; $i++) {
            $Response = $this->post('/profile/password/reset-link');
        }
        $Response->assertStatus(429);
    }

    public function test_password_reset_link_reports_broker_throttle(): void
    {
        Notification::fake();

        $this->actingAs($this->RandomUser);
        $this->post('/profile/password/reset-link');

        $this->post('/profile/password/reset-link')->assertSessionHasErrors('password');
    }

    public function test_reset_page_renders_for_guest(): void
    {
        $this->get('/reset-password/abc?email=a@b.com')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('ResetPasswordPage')
                ->where('token', 'abc')
                ->where('email', 'a@b.com'));
    }

    public function test_password_can_be_reset_with_valid_token(): void
    {
        $Token = Password::createToken($this->RandomUser);

        $this->post('/reset-password', [
            'token' => $Token,
            'email' => $this->RandomUser->email,
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertRedirect(route('login'));

        $this->assertTrue(Hash::check('new-password-1', $this->RandomUser->fresh()->password));
    }

    public function test_password_reset_rejects_invalid_token(): void
    {
        $this->post('/reset-password', [
            'token' => 'invalid',
            'email' => $this->RandomUser->email,
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertSessionHasErrors('email');
    }

    public function test_password_reset_rejects_short_password(): void
    {
        $Token = Password::createToken($this->RandomUser);

        $this->post('/reset-password', [
            'token' => $Token,
            'email' => $this->RandomUser->email,
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertSessionHasErrors('password');
    }

    private function verificationUrl(User $User, string $PendingEmail): string
    {
        return URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
            'id' => $User->id,
            'hash' => sha1($PendingEmail),
        ]);
    }
}
