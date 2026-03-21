import { WebLLMProvider } from './web-llm-provider';

/** Single shared WebLLMProvider instance used across the app */
let instance: WebLLMProvider | null = null;

export function getSharedProvider(): WebLLMProvider {
  if (!instance) {
    instance = new WebLLMProvider();
  }
  return instance;
}
