import { gql } from "@/lib/generated/gql-codegen";

export const NarrationRecordingAlignmentFragment = gql(`
  fragment NarrationRecordingAlignmentFragment on NarrationRecordingAlignment {
    _id
    timingsUrl
  }
`);
