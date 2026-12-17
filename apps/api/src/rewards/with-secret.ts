/**
 * Fetches a secret for one operation only. Errors are replaced so that a message which happens
 * to include the secret cannot reach the logs.
 */
export async function withSecret<T>(
  load: () => Promise<string>,
  use: (secret: string) => Promise<T>,
): Promise<T> {
  const secret = await load();
  try {
    return await use(secret);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(message.replaceAll(secret, '[redacted]'));
  }
}
