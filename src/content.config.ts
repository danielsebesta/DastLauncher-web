import { defineCollection } from 'astro:content';
import { privacyPolicy } from './lib/privacy';

const policies = defineCollection({
  loader: {
    name: 'privacy-policy',
    async load({ store, renderMarkdown }) {
      const body = await privacyPolicy();
      store.set({ id: 'privacy', data: {}, body, rendered: await renderMarkdown(body) });
    },
  },
});

export const collections = { policies };
