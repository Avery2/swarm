import type { LLMProvider } from './engine';
import { WebLLMProvider } from './web-llm-provider';
import { CompatibilityLayer } from './compatibility-layer';

/** Single shared LLMProvider instance (WebLLMProvider wrapped with CompatibilityLayer) */
let instance: LLMProvider | null = null;

export function getSharedProvider(): LLMProvider {
  if (!instance) {
    instance = new CompatibilityLayer(new WebLLMProvider());
  }
  return instance;
}
