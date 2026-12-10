import type { AppSnapshot } from "../types/domain.ts";
import { createDefaultSnapshot, normalizeSnapshot } from "./normalize.ts";

const DB_NAME = "sawmtrack";
const DB_VERSION = 1;
const STORE = "snapshot";
const KEY = "app";
const LOCAL_KEY = "sawmtrack-snapshot";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the local database."));
  });
}

async function readIndexedDb(): Promise<unknown> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readonly");
    const request = transaction.objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error ?? new Error("Could not read the local database."));
  });
}

async function writeIndexedDb(snapshot: AppSnapshot): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put(snapshot, KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not write the local database."));
  });
}

function readLocalStorage(): unknown {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as unknown;
}

export async function loadSnapshot(): Promise<AppSnapshot> {
  let stored: unknown = null;
  try {
    stored = await readIndexedDb();
  } catch {
    stored = null;
  }
  if (!stored) {
    try {
      stored = readLocalStorage();
    } catch {
      stored = null;
    }
  }
  return normalizeSnapshot(stored) ?? createDefaultSnapshot();
}

export async function writeSnapshot(snapshot: AppSnapshot): Promise<void> {
  let localSaved = false;
  let databaseSaved = false;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
    localSaved = true;
  } catch {
    localSaved = false;
  }
  try {
    await writeIndexedDb(snapshot);
    databaseSaved = true;
  } catch {
    databaseSaved = false;
  }
  if (!localSaved && !databaseSaved) {
    throw new Error("Could not save data on this device.");
  }
}

let queue: Promise<void> = Promise.resolve();

export function persistSnapshot(snapshot: AppSnapshot): Promise<void> {
  const write = () => writeSnapshot(snapshot);
  queue = queue.then(write, write);
  return queue;
}
