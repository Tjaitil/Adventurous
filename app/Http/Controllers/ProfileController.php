<?php

namespace App\Http\Controllers;

use App\Http\Requests\ResetPasswordRequest;
use App\Http\Requests\UpdateEmailRequest;
use App\Http\Resources\ProfileResource;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ProfileController extends Controller
{
    public function show(Request $request): InertiaResponse
    {
        return Inertia::render('ProfilePage', [
            'profile' => ProfileResource::make($this->authenticatedUser($request)),
            'status' => $request->session()->get('status'),
        ]);
    }

    public function requestEmailChange(UpdateEmailRequest $request): RedirectResponse
    {
        $User = $this->authenticatedUser($request);
        $User->pending_email = $request->string('email')->toString();

        $User->sendEmailVerificationNotification();

        $User->save();

        return back()->with('status', 'verification-sent');
    }

    public function resendEmailVerification(Request $request): RedirectResponse
    {
        $this->authenticatedUser($request)->sendEmailVerificationNotification();

        return back()->with('status', 'verification-sent');
    }

    public function verifyEmail(EmailVerificationRequest $request): RedirectResponse
    {
        $request->fulfill();

        return redirect()->route('profile')->with('status', 'email-updated');
    }

    public function sendPasswordResetLink(Request $request): RedirectResponse
    {
        $status = Password::sendResetLink(['email' => $this->authenticatedUser($request)->email]);

        if ($status !== Password::RESET_LINK_SENT) {
            return back()->withErrors(['password' => __($status)]);
        }

        return back()->with('status', 'reset-link-sent');
    }

    public function showResetPassword(Request $request, string $token): InertiaResponse
    {
        return Inertia::render('ResetPasswordPage', [
            'token' => $token,
            'email' => $request->query('email', ''),
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): RedirectResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $User, string $password) {
                $User->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($User));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            return back()->withErrors(['email' => __('passwords.token')]);
        }

        return redirect()->route('login');
    }

    private function authenticatedUser(Request $request): User
    {
        $User = $request->user();

        if (! $User instanceof User) {
            abort(401);
        }

        return $User;
    }
}
