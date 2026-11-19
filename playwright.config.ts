import { defineConfig, devices } from "@playwright/test";

const remoteURL = process.env.VOICEPATH_BASE_URL;
const baseURL = remoteURL || "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 1 : undefined,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: remoteURL ? undefined : {
    command: "npm start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
  },
});
