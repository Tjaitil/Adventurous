<template>
  <Head :title="t('Reset password')" />
  <div class="flex h-screen w-screen items-center justify-center">
    <UContainer
      class="bg-primary-400 w-full max-w-md rounded-lg p-6 text-white shadow-lg shadow-black"
    >
      <h1 class="mb-4 text-2xl font-bold">{{ t('Reset password') }}</h1>
      <form class="flex flex-col gap-3" @submit.prevent="submit">
        <UFormField :label="t('Email')" :error="form.errors.email">
          <UInput v-model="form.email" type="email" class="w-full" readonly />
        </UFormField>
        <UFormField :label="t('New password')" :error="form.errors.password">
          <UInput
            v-model="form.password"
            type="password"
            class="w-full"
            autocomplete="new-password"
          />
        </UFormField>
        <UFormField :label="t('Confirm password')">
          <UInput
            v-model="form.password_confirmation"
            type="password"
            class="w-full"
            autocomplete="new-password"
          />
        </UFormField>
        <UButton
          type="submit"
          :loading="form.processing"
          class="w-full justify-center"
        >
          {{ t('Reset password') }}
        </UButton>
      </form>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { Head, useForm } from '@inertiajs/vue3';
import { useI18n } from 'vue-i18n';

interface Props {
  token: string;
  email: string;
}

const { token, email } = defineProps<Props>();

const { t } = useI18n();

const form = useForm({
  token,
  email,
  password: '',
  password_confirmation: '',
});

const submit = () => {
  form.post('/reset-password', {
    onFinish: () => form.reset('password', 'password_confirmation'),
  });
};
</script>
