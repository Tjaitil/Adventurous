<x-mail::message>
# Verify your new email

Hi {{ $username }}, click the button to confirm this address for your Adventurous account. The link expires in 60 minutes.

<x-mail::button :url="$verificationUrl">
Verify email
</x-mail::button>

If you did not request this change, ignore this email.
</x-mail::message>
