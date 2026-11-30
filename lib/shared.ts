export const appName = 'ps-lando';
export const tagline = 'Local PrestaShop sandboxes in 6 minutes';
export const description =
  'Spin up local PrestaShop 8 & 9 sandboxes in 6 minutes with ps-lando — a Lando-based CLI. Hooks, recipes, db reset/dump/restore, theme + modules ready.';
export const author = 'Eduardo Calvo';
export const twitterHandle = '@educlopez';
export const keywords = [
  'ps-lando',
  'PrestaShop',
  'PrestaShop 8',
  'PrestaShop 9',
  'Lando',
  'local development',
  'sandbox',
  'CLI',
  'Docker',
  'PrestaShop modules',
  'PrestaShop themes',
  'developer tools',
  'PrestaShop developer',
  'database reset',
  'recipes',
] as const;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ps-lando.educalvolopez.com';

export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';
export const docsContentRoute = '/llms.mdx/docs';

/** Public GitHub repo for this documentation site (the CLI repo is private). */
export const gitConfig = {
  user: 'educlopez',
  repo: 'ps-lando-docs',
  branch: 'main',
};

export const npmPackage = 'ps-lando';
export const npmUrl = `https://www.npmjs.com/package/${npmPackage}`;
export const docsRepoUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;
