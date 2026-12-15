import { expect, test as base } from "@playwright/test";

const LOCAL_TEST_HOSTS = new Set(["127.0.0.1", "localhost"]);

/**
 * Release-browser tests audit only the locally exported site. Abort every
 * external HTTP(S) request so analytics, ads, embeds, and remote media can
 * never contact third parties while the suite runs.
 */
export const test = base.extend<{ blockExternalRequests: void }>({
  blockExternalRequests: [
    async ({ context }, use) => {
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        const isNetworkRequest =
          url.protocol === "http:" || url.protocol === "https:";

        if (!isNetworkRequest || LOCAL_TEST_HOSTS.has(url.hostname)) {
          await route.continue();
          return;
        }
        await route.abort("blockedbyclient");
      });

      await use();
    },
    { auto: true },
  ],
});

export { expect };
export type { Page } from "@playwright/test";
