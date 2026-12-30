<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class VerifyNewEmail extends Mailable
{
    public function __construct(public string $username, public string $verificationUrl) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Verify your new email address');
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.verify-new-email');
    }
}
