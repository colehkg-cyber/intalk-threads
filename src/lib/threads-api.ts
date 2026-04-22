import { decrypt } from "./crypto";

const THREADS_API_BASE = "https://graph.threads.net/v1.0";

interface PublishResult {
  id: string;
  permalink?: string;
}

export async function publishToThreads(
  encryptedToken: string,
  threadsUserId: string,
  text: string
): Promise<PublishResult> {
  const accessToken = decrypt(encryptedToken);

  // Step 1: Create media container
  const createRes = await fetch(
    `${THREADS_API_BASE}/${threadsUserId}/threads`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        media_type: "TEXT",
        text,
        access_token: accessToken,
      }),
    }
  );

  if (!createRes.ok) {
    const err = await createRes.json();
    throw new Error(`Container creation failed: ${JSON.stringify(err)}`);
  }

  const { id: containerId } = await createRes.json();

  // Wait for container to be ready
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Step 2: Publish
  const publishRes = await fetch(
    `${THREADS_API_BASE}/${threadsUserId}/threads_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: containerId,
        access_token: accessToken,
      }),
    }
  );

  if (!publishRes.ok) {
    const err = await publishRes.json();
    throw new Error(`Publish failed: ${JSON.stringify(err)}`);
  }

  const { id: mediaId } = await publishRes.json();

  // Get permalink
  const infoRes = await fetch(
    `${THREADS_API_BASE}/${mediaId}?fields=permalink&access_token=${accessToken}`
  );
  const info = await infoRes.json();

  return { id: mediaId, permalink: info.permalink };
}

export async function replyToThread(
  encryptedToken: string,
  threadsUserId: string,
  parentId: string,
  text: string
): Promise<string> {
  const accessToken = decrypt(encryptedToken);

  const createRes = await fetch(
    `${THREADS_API_BASE}/${threadsUserId}/threads`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        media_type: "TEXT",
        text,
        reply_to_id: parentId,
        access_token: accessToken,
      }),
    }
  );

  const { id: containerId } = await createRes.json();
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const publishRes = await fetch(
    `${THREADS_API_BASE}/${threadsUserId}/threads_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: containerId,
        access_token: accessToken,
      }),
    }
  );

  const { id } = await publishRes.json();
  return id;
}

export async function fetchThreadInsights(
  encryptedToken: string,
  mediaId: string
) {
  const accessToken = decrypt(encryptedToken);
  const metrics = "views,likes,replies,reposts,quotes,shares";

  const res = await fetch(
    `${THREADS_API_BASE}/${mediaId}/insights?metric=${metrics}&access_token=${accessToken}`
  );

  if (!res.ok) return null;

  const { data } = await res.json();
  const result: Record<string, number> = {};
  for (const metric of data || []) {
    result[metric.name] = metric.values?.[0]?.value ?? 0;
  }
  return result;
}

export async function fetchUserInsights(
  encryptedToken: string,
  threadsUserId: string
) {
  const accessToken = decrypt(encryptedToken);
  const metrics = "views,likes,replies,followers_count";

  const res = await fetch(
    `${THREADS_API_BASE}/${threadsUserId}/threads_insights?metric=${metrics}&access_token=${accessToken}`
  );

  if (!res.ok) return null;

  const { data } = await res.json();
  const result: Record<string, number> = {};
  for (const metric of data || []) {
    result[metric.name] = metric.total_value?.value ?? metric.values?.[0]?.value ?? 0;
  }
  return result;
}
