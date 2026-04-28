import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function getBindings() {
  const { env } = await getCloudflareContext({ async: true });

  return env;
}

export function getRequiredBinding<T>(value: T | undefined, name: string): T {
  if (!value) {
    throw new Error(`${name} is not configured.`);
  }

  return value;
}
