/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly SUBSTACK_URL?: string;
  readonly PUBLIC_SUBSTACK_URL?: string;
  readonly SITE_URL?: string;
  readonly ANALYTICS_DOMAIN?: string;
  readonly SPONSOR_ENABLED?: string;
  readonly AFFILIATES_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
