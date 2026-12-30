"use client";

import React, { useState } from "react";
import classNames from "classnames";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import ContentStyles from "@/components/common/ContentStyles";
import ErrorAccessDenied from "@/components/common/ErrorAccessDenied";
import { useCurrentUser } from "@/components/common/withUser";
import { userIsAdminOrMod } from "@/lib/vulcan-users/permissions";
import PangramAnnotatedText from "@/components/sunshineDashboard/PangramAnnotatedText";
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
      pangramApiVersion
      pangramScore
      pangramMaxScore
      pangramPrediction
      pangramWindowScores {
        text
        score
        label
        confidence
      }
    }
  }
`);

function parsePangramModel(value: string): PangramModel {
  return PANGRAM_MODELS.find(pangramModel => pangramModel === value) ?? DEFAULT_PANGRAM_MODEL;
}

const PangramPage = () => {
  const currentUser = useCurrentUser();
  const [text, setText] = useState("");
  const [model, setModel] = useState<PangramModel>(DEFAULT_PANGRAM_MODEL);

  const [runPangram, { data, loading, error, reset }] = useMutation(RUN_PANGRAM_ON_TEXT_MUTATION);

  const result = data?.runPangramOnText ?? null;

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
          <PangramAnnotatedText windows={result.pangramWindowScores ?? []} />
        </ContentStyles>
      </> : null}
    </div>
  </SingleColumnSection>;
};

export default PangramPage;
