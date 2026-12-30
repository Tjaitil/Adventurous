<template>
  <AppLayout>
    <Head :title="t('Profile')" />
    <div class="mx-auto flex max-w-xl flex-col gap-6 p-6 text-white">
      <h1 class="text-2xl font-bold">{{ t('Profile') }}</h1>

      <UAlert
        v-if="resetLinkError"
        color="error"
        variant="solid"
        :description="resetLinkError"
      />
      <UAlert
        v-if="statusMessage"
        color="success"
        variant="solid"
        :description="statusMessage"
      />

      <dl class="flex flex-col divide-y divide-stone-600">
        <div class="flex items-center justify-between gap-4 py-3">
          <dt class="font-bold">{{ t('Username') }}</dt>
          <dd>{{ profile.username }}</dd>
        </div>

        <div class="flex flex-col gap-3 py-3">
          <div class="flex items-center justify-between gap-4">
            <dt class="font-bold">{{ t('Email') }}</dt>
            <dd class="flex items-center gap-2">
              <span>{{ profile.email }}</span>
              <UButton
                v-if="!isEditingEmail"
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                size="sm"
                :aria-label="t('Edit email')"
                @click="isEditingEmail = true"
              />
            </dd>
          </div>

          <div
            v-if="profile.pending_email && !isEditingEmail"
            class="flex items-center justify-between gap-2 text-sm text-white/70"
          >
            <span>
              {{ t('Pending') }}: {{ profile.pending_email }},
              {{ t('check your inbox') }}
            </span>
            <UButton
              size="xs"
              color="neutral"
              variant="outline"
              :loading="resendForm.processing"
              @click="resendForm.post('/email/verification-notification')"
            >
              {{ t('Resend') }}
            </UButton>
          </div>

          <form
            v-if="isEditingEmail"
            class="flex flex-col gap-3"
            @submit.prevent="submitEmail"
          >
            <UFormField :label="t('New email')" :error="emailForm.errors.email">
              <UInput
                v-model="emailForm.email"
                type="email"
                class="w-full"
                autocomplete="email"
              />
            </UFormField>
            <UFormField
              :label="t('Current password')"
              :error="emailForm.errors.current_password"
            >
              <UInput
                v-model="emailForm.current_password"
                type="password"
                class="w-full"
                autocomplete="current-password"
              />
            </UFormField>
            <div class="flex gap-2">
              <UButton type="submit" :loading="emailForm.processing">
                {{ t('Send verification') }}
              </UButton>
              <UButton color="neutral" variant="ghost" @click="cancelEmail">
                {{ t('Cancel') }}
              </UButton>
            </div>
          </form>
        </div>

        <div class="flex items-center justify-between gap-4 py-3">
          <dt class="font-bold">{{ t('Password') }}</dt>
          <dd>
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="sm"
              style="anchor-name: --password-reset"
              :aria-label="t('Change password')"
              @click="passwordPopover?.togglePopover()"
            />
            <div
              ref="passwordPopover"
              popover="auto"
              role="dialog"
              :aria-label="t('Change password')"
              class="m-0 w-72 rounded-md border-2 border-stone-600 bg-stone-700 p-3 text-white"
              style="
                position-anchor: --password-reset;
                inset: auto;
                top: anchor(bottom);
                right: anchor(right);
              "
              @toggle="
                isPopoverOpen = ($event as ToggleEvent).newState === 'open'
              "
            >
              <template v-if="isPopoverOpen">
                <p class="mb-3">
                  {{ t('Send reset link to') }} {{ profile.email }}?
                </p>
                <div class="flex gap-2">
                  <UButton
                    autofocus
                    size="sm"
                    :loading="resetLinkForm.processing"
                    @click="sendResetLink"
                  >
                    {{ t('Send') }}
                  </UButton>
                  <UButton
                    size="sm"
                    color="neutral"
                    variant="outline"
                    @click="passwordPopover?.hidePopover()"
                  >
                    {{ t('Cancel') }}
                  </UButton>
                </div>
              </template>
            </div>
          </dd>
        </div>
      </dl>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Head, useForm } from '@inertiajs/vue3';
import { useI18n } from 'vue-i18n';
import AppLayout from '../components/layout/AppLayout.vue';

interface Props {
  profile: {
    username: string;
    email: string;
    pending_email: string | null;
  };
  status: string | null;
}

const { profile, status } = defineProps<Props>();

const { t } = useI18n();

const isEditingEmail = ref(false);
const isPopoverOpen = ref(false);
const passwordPopover = useTemplateRef<HTMLElement>('passwordPopover');

const emailForm = useForm({ email: '', current_password: '' });
const resendForm = useForm({});
const resetLinkForm = useForm({});

const statusMessages: Record<string, string> = {
  'verification-sent': 'Verification email sent. Check your inbox.',
  'email-updated': 'Your email has been updated.',
  'reset-link-sent': 'Password reset link sent. Check your inbox.',
};

const statusMessage = computed(() => {
  const message = statusMessages[status ?? ''];
  return message && t(message);
});

const resetLinkError = computed(() => resetLinkForm.errors.password);

const submitEmail = () => {
  emailForm.post('/profile/email', {
    onSuccess: () => {
      isEditingEmail.value = false;
      emailForm.reset();
    },
    onFinish: () => emailForm.reset('current_password'),
  });
};

const cancelEmail = () => {
  isEditingEmail.value = false;
  emailForm.reset();
  emailForm.clearErrors();
};

const sendResetLink = () => {
  resetLinkForm.post('/profile/password/reset-link', {
    onSuccess: () => passwordPopover.value?.hidePopover(),
  });
};
</script>
