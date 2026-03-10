import PQueue from "p-queue";

export function createQueue(concurrency = 3) {
  return new PQueue({ concurrency });
}
