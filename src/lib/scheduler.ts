import cron from "node-cron";
import { prisma } from "./prisma";
import { publishToThreads, replyToThread } from "./threads-api";

let started = false;

export function startScheduler() {
  if (started) return;
  started = true;

  // Check every minute for scheduled posts
  cron.schedule("* * * * *", async () => {
    try {
      const posts = await prisma.post.findMany({
        where: {
          status: "SCHEDULED",
          scheduledAt: { lte: new Date() },
        },
        include: { account: true },
      });

      for (const post of posts) {
        if (!post.account.threadsUserId) {
          await prisma.post.update({
            where: { id: post.id },
            data: { status: "FAILED" },
          });
          continue;
        }

        try {
          const result = await publishToThreads(
            post.account.accessToken,
            post.account.threadsUserId,
            post.content
          );

          if (post.ctaComment && result.id) {
            await replyToThread(
              post.account.accessToken,
              post.account.threadsUserId,
              result.id,
              post.ctaComment
            );
          }

          await prisma.post.update({
            where: { id: post.id },
            data: {
              status: "PUBLISHED",
              publishedAt: new Date(),
              threadMediaId: result.id,
              permalink: result.permalink,
            },
          });

          console.log(`[scheduler] Published post ${post.id}`);
        } catch (err) {
          console.error(`[scheduler] Failed to publish post ${post.id}:`, err);
          await prisma.post.update({
            where: { id: post.id },
            data: { status: "FAILED" },
          });
        }
      }
    } catch (err) {
      console.error("[scheduler] Error:", err);
    }
  });

  console.log("[scheduler] Started");
}
