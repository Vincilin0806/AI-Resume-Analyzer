export type StoredResume = {
  id: string;
  name: string;
  format: "PDF" | "DOCX";
  size: number;
  uploadedAt: string;
  blob: Blob;
};

// Backend integration point: replace this browser adapter with authenticated multipart API calls when endpoints are available.
const DATABASE_NAME = "nextstep-resumes";
const DATABASE_VERSION = 1;
const STORE_NAME = "resumes";

function openResumeDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser does not support local resume storage."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open resume storage."));
    request.onblocked = () =>
      reject(new Error("Resume storage is blocked by another open tab."));
  });
}

function closeOnComplete(transaction: IDBTransaction, database: IDBDatabase) {
  transaction.addEventListener("complete", () => database.close(), { once: true });
  transaction.addEventListener("abort", () => database.close(), { once: true });
  transaction.addEventListener("error", () => database.close(), { once: true });
}

export async function listResumes(): Promise<StoredResume[]> {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    closeOnComplete(transaction, database);
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () =>
      resolve(
        (request.result as StoredResume[]).sort(
          (left, right) =>
            new Date(right.uploadedAt).getTime() -
            new Date(left.uploadedAt).getTime(),
        ),
      );
    request.onerror = () =>
      reject(request.error ?? new Error("Could not load uploaded resumes."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not load uploaded resumes."));
  });
}

export async function saveResumes(resumes: StoredResume[]): Promise<void> {
  if (resumes.length === 0) return;
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    closeOnComplete(transaction, database);
    const store = transaction.objectStore(STORE_NAME);
    for (const resume of resumes) store.add(resume);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not save uploaded resumes."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not save uploaded resumes."));
  });
}

export async function deleteResume(id: string): Promise<void> {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    closeOnComplete(transaction, database);
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not delete the resume."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not delete the resume."));
  });
}
