import { mount } from "svelte";
import App from "./App.svelte";
import "./styles.css";
import { app, startRouting } from "./lib/app.svelte.ts";
import { askForPersistentStorage, indexedDbStore } from "./lib/db.ts";
import { connectWith, startSession, takeLinkFromAddress, watchForLinks } from "./lib/session.ts";
import { registerServiceWorker } from "./lib/sw-client.ts";
import { startTheme } from "./lib/theme.svelte.ts";

const target = document.getElementById("app");
if (!target) throw new Error("Missing #app in index.html");

startTheme();
const link = takeLinkFromAddress();
startRouting();
watchForLinks();
void askForPersistentStorage();
void startSession(indexedDbStore()).then(() => {
  if (!link) return;
  app.settingsOpen = true;
  void connectWith(link);
});
if (import.meta.env.PROD) {
  void registerServiceWorker(() => {
    app.updateReady = true;
  });
}

mount(App, { target });
