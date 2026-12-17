import { createHash, timingSafeEqual } from 'node:crypto';

export const LIQPAY_CHECKOUT_URL = 'https://www.liqpay.ua/api/3/checkout';

export interface LiqPayCheckoutParams {
  version: 3;
  public_key: string;
  action: 'pay';
  amount: number;
  currency: 'UAH';
  description: string;
  order_id: string;
  result_url: string;
  server_url: string;
  language?: 'uk' | 'en';
  sandbox?: 1;
}

export interface LiqPayCallbackPayload {
  order_id: string;
  status: string;
  amount: number;
  currency: string;
  payment_id?: number;
  err_code?: string;
  err_description?: string;
}

export function encodeLiqPayData(params: LiqPayCheckoutParams): string {
  return Buffer.from(JSON.stringify(params), 'utf8').toString('base64');
}

export function decodeLiqPayData(base64Data: string): LiqPayCallbackPayload {
  const json = Buffer.from(base64Data, 'base64').toString('utf8');
  return JSON.parse(json) as LiqPayCallbackPayload;
}

export function signLiqPayData(base64Data: string, privateKey: string): string {
  return createHash('sha1')
    .update(`${privateKey}${base64Data}${privateKey}`, 'utf8')
    .digest('base64');
}

export function verifyLiqPaySignature(
  base64Data: string,
  incomingSignature: string,
  privateKey: string,
): boolean {
  const expected = signLiqPayData(base64Data, privateKey);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const incomingBuf = Buffer.from(incomingSignature, 'utf8');

  if (expectedBuf.length !== incomingBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, incomingBuf);
}
