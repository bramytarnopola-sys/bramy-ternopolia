import { createClient, type SanityClient } from '@sanity/client';

const PROJECT_ID = 'rbsuzu4c';
const DATASET = 'production';
const API_VERSION = '2025-02-19';

export function getSanityServerClient(): SanityClient {
  const token = process.env.SANITY_API_WRITE_TOKEN;

  if (!token) {
    throw new Error('Missing SANITY_API_WRITE_TOKEN environment variable');
  }

  return createClient({
    projectId: PROJECT_ID,
    dataset: DATASET,
    apiVersion: API_VERSION,
    useCdn: false,
    token,
  });
}
