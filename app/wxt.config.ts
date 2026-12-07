import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: 'WebWrapped',
    description: 'A private, on-device recap of how you use the web. Nothing leaves your computer.',
    minimum_chrome_version: '120',
    incognito: 'not_allowed',
    permissions: ['storage', 'alarms', 'idle'],
    optional_permissions: ['history', 'tabs'],
    action: { default_title: 'WebWrapped' },
    web_accessible_resources: [],
  },
});
