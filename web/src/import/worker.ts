/// <reference lib="webworker" />
import { ImportError, parseFile } from './parse';

// Runs off the main thread so large exports don't freeze the page. Nothing here touches the network.
self.onmessage = async (e: MessageEvent<{ file: File }>) => {
  const { file } = e.data;
  try {
    self.postMessage({ type: 'progress', stage: 'reading' });
    const bytes = new Uint8Array(await file.arrayBuffer());
    self.postMessage({ type: 'progress', stage: 'parsing' });
    const result = parseFile(file.name, bytes);
    self.postMessage({ type: 'done', result });
  } catch (err) {
    self.postMessage({ type: 'error', message: err instanceof ImportError ? err.message : `Something went wrong reading ${file.name}. Is it the full export file?` });
  }
};
