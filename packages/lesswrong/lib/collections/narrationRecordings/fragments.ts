import { gql } from "@/lib/generated/gql-codegen";

export const NarrationRecordingFragment = gql(`
  fragment NarrationRecordingFragment on NarrationRecording {
    _id
    audioUrl
    durationMs
  }
`);
