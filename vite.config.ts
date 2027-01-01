/// <reference types="vite/client" />
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import ui from '@nuxt/ui/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());

  return {
    server: {
      port: Number(env.VITE_PORT),
      strictPort: true,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./resources/js/mocks/setup.ts'],
      include: ['./resources/js/**/*.test.ts'],
      exclude: ['.claude/**'],
      coverage: {
        exclude: ['vendor/**'],
        reporter: ['text', 'json', 'html'],
      },
    },
    resolve: {
      alias: {
        vue: 'vue/dist/vue.esm-bundler.js',
        '@': path.resolve(import.meta.dirname, './resources/js'),
      },
    },
    plugins: [
      tailwindcss(),
      vue({
        template: {
          transformAssetUrls: {
            base: null,
            includeAbsolute: false,
          },
        },
      }),
      ui({
        inertia: true,
        colorMode: false,
        ui: {
          button: {
            slots: {
              base: 'relative rounded px-3 py-2.5 pixelated-corners-sm pixelated-focus-shadow-ring',
            },
            variants: {
              size: {
                md: {
                  base: 'px-3 py-2.5',
                },
              },
              variant: {
                outline:
                  '[--pixelated-border-color:color-mix(in_oklab,currentColor_50%,transparent)]',
                subtle:
                  '[--pixelated-border-color:color-mix(in_oklab,currentColor_25%,transparent)]',
              },
              color: {
                primary: 'border-amber-900',
              },
            },
          },
          card: {
            slots: {
              root: `card relative overflow-visible after:border-primary-700 after:pointer-events-none after:absolute after:top-0 after:left-0 after:h-full after:w-full after:border-4 after:border-solid
              before:pixelated-corners before:pointer-events-none before:absolute before:top-[-8px] before:left-[-8px] before:h-[calc(100%+16px)] before:w-[calc(100%+16px)] before:border-8 before:border-solid before:content-['']
              [[data-highlighted]>&]:before:border-(--ui-card-focus-border-color)
              `,
            },
            variants: {
              variant: {
                outline: {
                  root: 'bg-(--ui-card-bg) text-(--ui-card-color) before:border-(--ui-card-outer-border-color) after:border-(--ui-card-inner-border-color)',
                  body: 'p-4 sm:p-4',
                },
                soft: {
                  root: 'bg-(--ui-card-soft-bg) text-(--ui-card-soft-color) before:border-(--ui-card-soft-outer-border-color) after:border-(--ui-card-soft-inner-border-color) [--selected-bg-color:var(--color-primary-400)]',
                  body: 'p-4 sm:p-4',
                },
                /**
                 * This uses a opacity background. Adjust when needed a variant
                 */
                subtle: {
                  root: 'before:border-(--ui-card-subtle-outer-border-color) text-(--ui-card-color)',
                  body: 'p-4 sm:p-4',
                },
                solid: {
                  root: 'bg-(--ui-card-solid-bg) text-(color:--ui-card-solid-color) before:border-(--ui-card-solid-outer-border-color) after:border-(--ui-card-solid-inner-border-color)',
                  body: 'p-4 sm:p-4',
                },
              },
            },
          },
          colors: {
            primary: 'primary',
            secondary: 'secondary',
            tertiary: 'indigo',
            emerald: 'emerald',
            dark: 'indigo',
            neutral: 'stone',
            success: 'emerald',
          },
        },
        theme: {
          colors: [
            'primary',
            'secondary',
            'tertiary',
            'info',
            'success',
            'warning',
            'error',
            'emerald',
            'neutral',
          ],
        },
      }),
      laravel({
        input: [
          'resources/js/ui/inertia.app.ts',
          'resources/js/app.js',
          'resources/js/clientScripts/inventory.ts',
          'resources/css/app.css',
        ],
        refresh: false,
      }),
    ],
    build: {
      target: 'ES2022',
      cssMinify: 'esbuild',
    },
  };
});
