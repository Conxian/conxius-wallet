import { registerPlugin } from '@capacitor/core';

/**
 * Standard FDC3 intents that the Android bridge is allowed to carry.
 *
 * The bridge is not a Desktop Agent. It moves an already-resolved intent and
 * context to a co-operating Android app. A real FDC3 Desktop Agent API
 * (`@finos/fdc3`) belongs in the Conxian Connector, not in a mobile WebView.
 */
export const STANDARD_FDC3_INTENTS = [
  'ViewInstrument',
  'ViewQuote',
  'StartPayment',
  'ViewOrders',
  'ViewHoldings',
  'ViewAnalysis',
  'ViewContact',
  'ViewProfile',
] as const;

export type StandardFdc3Intent = (typeof STANDARD_FDC3_INTENTS)[number];

export interface FDC3Context {
  type: string;
  name?: string;
  id?: Record<string, string>;
  [key: string]: unknown;
}

export interface Fdc3BridgeEnvelope {
  schema: 'conxian.fdc3.bridge.v1';
  intent?: StandardFdc3Intent;
  context: FDC3Context;
}

interface NativeFdc3Bridge {
  raiseIntent(options: Fdc3BridgeEnvelope): Promise<void>;
  broadcast(options: { context: FDC3Context }): Promise<void>;
}

const Fdc3 = registerPlugin<NativeFdc3Bridge>('Fdc3');

export class Fdc3BridgeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'Fdc3BridgeError';
  }
}

export function isStandardFdc3Intent(intent: string): intent is StandardFdc3Intent {
  return (STANDARD_FDC3_INTENTS as readonly string[]).includes(intent);
}

export function assertStandardFdc3Context(context: FDC3Context): void {
  if (!context || typeof context.type !== 'string') {
    throw new Fdc3BridgeError('FDC3 context.type is required');
  }
  if (!context.type.startsWith('fdc3.') && !context.type.startsWith('conxian.')) {
    throw new Fdc3BridgeError(`unsupported FDC3 context type: ${context.type}`);
  }
  if (context.id) {
    for (const [key, value] of Object.entries(context.id)) {
      if (!key.trim() || typeof value !== 'string' || !value.trim()) {
        throw new Fdc3BridgeError('FDC3 context.id must contain non-empty string values');
      }
    }
  }
}

export const fdc3Service = {
  /**
   * Raise a standard intent through the native Android bridge.
   */
  raiseIntent: async (intent: StandardFdc3Intent, context: FDC3Context): Promise<void> => {
    if (!isStandardFdc3Intent(intent)) {
      throw new Fdc3BridgeError(`unsupported FDC3 intent: ${intent}`);
    }
    assertStandardFdc3Context(context);
    return Fdc3.raiseIntent({
      schema: 'conxian.fdc3.bridge.v1',
      intent,
      context,
    });
  },

  /**
   * Broadcast a standard context to an app that holds the signature-protected
   * `com.conxius.wallet.permission.FDC3_CONTEXT` permission.
   */
  broadcast: async (context: FDC3Context): Promise<void> => {
    assertStandardFdc3Context(context);
    return Fdc3.broadcast({ context });
  },
};
