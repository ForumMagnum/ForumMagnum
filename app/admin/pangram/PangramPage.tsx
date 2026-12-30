"use client";

import React, { useMemo, useState } from "react";
import classNames from "classnames";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import ContentStyles from "@/components/common/ContentStyles";
import ErrorAccessDenied from "@/components/common/ErrorAccessDenied";
import { useCurrentUser } from "@/components/common/withUser";
import { userIsAdminOrMod } from "@/lib/vulcan-users/permissions";
import { escapeHtml } from "@/lib/utils/sanitize";
import { scoreToColour } from "@/components/sunshineDashboard/helpers";
import {
  DEFAULT_PANGRAM_MODEL,
  PANGRAM_MAX_CHARS,
  PANGRAM_MODELS,
  pangramModelLabels,
  type PangramModel,
} from "@/lib/collections/automatedContentEvaluations/constants";

const RUN_PANGRAM_ON_TEXT_MUTATION = gql(`
  mutation RunPangramOnText($text: String!, $model: PangramModel) {
    runPangramOnText(text: $text, model: $model) {
      analyzedText
      pangramApiVersion
      pangramScore
      pangramMaxScore
      pangramPrediction
      pangramWindowScores {
        text
        score
        startIndex
        endIndex
      }
    }
  }
`);

interface PangramWindow {
  startIndex: number;
  endIndex: number;
  score: number;
}

/**
 * Build per-character score lookup for the submitted text. Later windows in the
 * list overwrite earlier overlapping ones (matching the existing
 * `highlightHtmlWithPangramWindowScores` semantics, where the last applied
 * background wins). Windows with score 0 are treated as "no highlight".
 */
function buildCharScores(textLength: number, windows: PangramWindow[]): (number | null)[] {
  const charScores: (number | null)[] = new Array(textLength).fill(null);
  for (const window of windows) {
    if (window.score <= 0) continue;
    const start = Math.max(0, window.startIndex);
    const end = Math.min(textLength, window.endIndex);
    for (let i = start; i < end; i++) {
      charScores[i] = window.score;
    }
  }
  return charScores;
}

/**
 * Find the [start, end) ranges of paragraphs in `text`. Paragraphs are
 * separated by blank lines (`\n` followed by optional whitespace then `\n`).
 */
function findParagraphRanges(text: string): { start: number, end: number }[] {
  const ranges: { start: number, end: number }[] = [];
  const paragraphSeparator = /\n\s*\n/g;
  let paragraphStart = 0;
  let match: RegExpExecArray | null;
  while ((match = paragraphSeparator.exec(text)) !== null) {
    ranges.push({ start: paragraphStart, end: match.index });
    paragraphStart = match.index + match[0].length;
  }
  ranges.push({ start: paragraphStart, end: text.length });
  return ranges;
}

/**
 * Render a `<span>` for a run of consecutive characters with the same score
 * (or no highlight if score is null). Escapes HTML so plain-text input can't
 * inject markup.
 */
function renderRun(text: string, runStart: number, runEnd: number, runScore: number | null): string {
  if (runEnd <= runStart) return "";
  const html = escapeHtml(text.slice(runStart, runEnd));
  if (runScore === null) return html;
  return `<span style="background-color:${scoreToColour(runScore)}" title="Score: ${runScore.toFixed(2)}">${html}</span>`;
}

/**
 * Render a single paragraph: walks `[start, end)` and emits spans of
 * consecutive same-score runs, with single newlines becoming `<br/>`.
 */
function renderParagraph(text: string, start: number, end: number, charScores: (number | null)[]): string {
  if (start >= end) return "<p></p>";
  const parts: string[] = ["<p>"];
  let runStart = start;
  let runScore: number | null = charScores[start] ?? null;
  for (let i = start; i < end; i++) {
    if (text[i] === "\n") {
      parts.push(renderRun(text, runStart, i, runScore));
      parts.push("<br/>");
      runStart = i + 1;
      runScore = i + 1 < end ? charScores[i + 1] ?? null : null;
      continue;
    }
    const ithScore = charScores[i] ?? null;
    if (ithScore !== runScore) {
      parts.push(renderRun(text, runStart, i, runScore));
      runStart = i;
      runScore = ithScore;
    }
  }
  parts.push(renderRun(text, runStart, end, runScore));
  parts.push("</p>");
  return parts.join("");
}

/**
 * Build highlighted HTML for the normalized text returned by Pangram, using the
 * window `startIndex`/`endIndex` directly. This avoids the fuzzy word-based
 * matching that `highlightHtmlWithPangramWindowScores` has to do for posts
 * (where the markdown sent to Pangram doesn't line up cleanly with the
 * stored HTML).
 */
function buildHighlightedHtmlFromIndices(text: string, windows: PangramWindow[]): string {
  if (!text) return "";
  const charScores = buildCharScores(text.length, windows);
  const paragraphRanges = findParagraphRanges(text);
  return paragraphRanges
    .map(({ start, end }) => renderParagraph(text, start, end, charScores))
    .join("");
}

function parsePangramModel(value: string): PangramModel {
  return PANGRAM_MODELS.find(pangramModel => pangramModel === value) ?? DEFAULT_PANGRAM_MODEL;
}

const PangramPage = () => {
  const currentUser = useCurrentUser();
  const [text, setText] = useState("");
  const [model, setModel] = useState<PangramModel>(DEFAULT_PANGRAM_MODEL);

  const [runPangram, { data, loading, error, reset }] = useMutation(RUN_PANGRAM_ON_TEXT_MUTATION);

  const result = data?.runPangramOnText ?? null;

  const highlightedHtml = useMemo(() => {
    if (!result) return "";
    return buildHighlightedHtmlFromIndices(result.analyzedText, result.pangramWindowScores ?? []);
  }, [result]);

  if (!userIsAdminOrMod(currentUser)) {
    return <ErrorAccessDenied />;
  }

  const trimmed = text.trim();
  const canSubmit = !!trimmed && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    reset();
    await runPangram({ variables: { text: trimmed, model } });
  };

  const handleModelChange = (value: string) => {
    reset();
    setModel(parsePangramModel(value));
  };

  return <SingleColumnSection>
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="m-0">Pangram</h2>
        <div className="mt-1 text-grey-700">
          Paste text below to run it through Pangram's AI-detection API. Results show the
          AI-involved fraction, max window score, overall prediction, and analyzed text with
          per-window scores highlighted. Pangram 4 is more accurate, but costs substantially
          more.
        </div>
      </div>

      <textarea
        className="min-h-60 w-full resize-y border border-grey-alpha/10 bg-paper px-2.5 py-2 font-sans text-[14px] text-normal outline-none"
        rows={12}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste text to evaluate..."
      />

      <div className="flex flex-wrap items-center gap-2 text-[14px] text-normal">
        <label htmlFor="pangram-model">Model:</label>
        <select
          id="pangram-model"
          className="border border-grey-alpha/10 bg-paper px-1.5 py-1 font-sans text-[14px] text-normal"
          value={model}
          disabled={loading}
          onChange={(e) => handleModelChange(e.target.value)}
        >
          {PANGRAM_MODELS.map(pangramModel => (
            <option key={pangramModel} value={pangramModel}>{pangramModelLabels[pangramModel]}</option>
          ))}
        </select>
        {model === "pangram4"
          ? <span className="text-[13px] text-grey-600">
              Pangram 4 is billed per 100 words rather than per 1000, so it costs roughly
              ten times as much. It also runs asynchronously; this page stops waiting after
              about 90 seconds.
            </span>
          : null}
      </div>

      {trimmed.length > PANGRAM_MAX_CHARS
        ? <div className="text-[13px] text-grey-600">
            Only the first {PANGRAM_MAX_CHARS.toLocaleString()} characters will be checked.
          </div>
        : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          className={classNames(
            "cursor-pointer border-none bg-transparent p-0 text-[14px] font-semibold text-primary-main",
            !canSubmit && "opacity-50",
          )}
          onClick={handleSubmit}
          disabled={!canSubmit}
        >
          {loading ? "Submitting..." : "Submit to Pangram"}
        </button>
      </div>

      {error ? <div className="text-error-dark">{error.message}</div> : null}

      {result ? <>
        <div className="text-normal">
          Model: <strong>{result.pangramApiVersion}</strong>, AI-involved fraction:{" "}
          <strong>{result.pangramScore.toFixed(2)}</strong>
          {result.pangramMaxScore !== null && result.pangramMaxScore !== undefined
            ? <>, max: <strong>{result.pangramMaxScore.toFixed(2)}</strong></>
            : null}
          {result.pangramPrediction
            ? <>, prediction: <strong>{result.pangramPrediction}</strong></>
            : null}
        </div>
        <ContentStyles contentType="comment">
          <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
        </ContentStyles>
      </> : null}
    </div>
  </SingleColumnSection>;
};

export default PangramPage;
