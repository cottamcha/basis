import { monte } from "./math";
self.onmessage = ({ data }) => {
  try {
    postMessage(monte(data));
  } catch (e) {
    postMessage({ error: (e as Error).message });
  }
};
