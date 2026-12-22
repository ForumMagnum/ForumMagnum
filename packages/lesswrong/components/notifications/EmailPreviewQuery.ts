import { gql } from "@/lib/generated/gql-codegen";

export const EmailPreviewQuery = gql(`
      query EmailPreviewQuery($notificationIds: [String], $postId: String) {
        EmailPreview(notificationIds: $notificationIds, postId: $postId) { to subject html text }
      }
  `);
