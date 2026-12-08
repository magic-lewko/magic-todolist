import { mount } from "svelte";
import App from "./App.svelte";
import "./styles.css";
import { app, loadData, startRouting } from "./lib/app.svelte.ts";
import { askForPersistentStorage, indexedDbStore } from "./lib/db.ts";
import { DemoBackend } from "./lib/demo-backend.ts";
import { registerServiceWorker } from "./lib/sw-client.ts";

const target = document.getElementById("app");
if (!target) throw new Error("Missing #app in index.html");

startRouting();
void askForPersistentStorage();
void loadData(new DemoBackend(indexedDbStore()));
if (import.meta.env.PROD) {
  void registerServiceWorker(() => {
    app.updateReady = true;
  });
}

mount(App, { target });
