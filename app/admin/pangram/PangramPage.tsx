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
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import PangramAnnotatedText from "@/components/sunshineDashboard/PangramAnnotatedText";
import {
  DEFAULT_PANGRAM_MODEL,
  PANGRAM_MAX_CHARS,
  PANGRAM_MODELS,
  pangramModelLabels,
  type PangramModel,
} from "@/lib/collections/automatedContentEvaluations/constants";

const styles = defineStyles("PangramPage", (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  header: {
    margin: 0,
  },
  intro: {
    color: theme.palette.grey[700],
    marginTop: 4,
  },
  textareaEl: {
    width: "100%",
    border: theme.palette.border.faint,
    padding: "8px 10px",
    fontSize: 14,
    background: theme.palette.background.paper,
    color: theme.palette.text.normal,
    outline: "none",
    fontFamily: theme.typography.fontFamily,
    minHeight: 240,
    resize: "vertical",
  },
  submitRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  modelRow: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    fontSize: 14,
    color: theme.palette.text.normal,
  },
  modelSelect: {
    border: theme.palette.border.faint,
    background: theme.palette.background.paper,
    color: theme.palette.text.normal,
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    padding: "4px 6px",
  },
  modelNote: {
    color: theme.palette.grey[600],
    fontSize: 13,
  },
  button: {
    background: "none",
    border: "none",
    color: theme.palette.primary.main,
    padding: 0,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  errorMessage: {
    color: theme.palette.error.dark,
  },
  scoreLine: {
    color: theme.palette.text.normal,
  },
}));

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
  const classes = useStyles(styles);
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
    <div className={classes.root}>
      <div>
        <h2 className={classes.header}>Pangram</h2>
        <div className={classes.intro}>
          Paste text below to run it through Pangram's AI-detection API. Results show the
          AI-involved fraction, max window score, overall prediction, and analyzed text with
          per-window scores highlighted. Pangram 4 is more accurate, but costs substantially
          more.
        </div>
      </div>

      <textarea
        className={classes.textareaEl}
        rows={12}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste text to evaluate..."
      />

      <div className={classes.modelRow}>
        <label htmlFor="pangram-model">Model:</label>
        <select
          id="pangram-model"
          className={classes.modelSelect}
          value={model}
          disabled={loading}
          onChange={(e) => handleModelChange(e.target.value)}
        >
          {PANGRAM_MODELS.map(pangramModel => (
            <option key={pangramModel} value={pangramModel}>{pangramModelLabels[pangramModel]}</option>
          ))}
        </select>
        {model === "pangram4"
          ? <span className={classes.modelNote}>
              Pangram 4 is billed per 100 words rather than per 1000, so it costs roughly
              ten times as much. It also runs asynchronously; this page stops waiting after
              about 90 seconds.
            </span>
          : null}
      </div>

      {trimmed.length > PANGRAM_MAX_CHARS
        ? <div className={classes.modelNote}>
            Only the first {PANGRAM_MAX_CHARS.toLocaleString()} characters will be checked.
          </div>
        : null}

      <div className={classes.submitRow}>
        <button
          type="button"
          className={classNames(classes.button, !canSubmit && classes.buttonDisabled)}
          onClick={handleSubmit}
          disabled={!canSubmit}
        >
          {loading ? "Submitting..." : "Submit to Pangram"}
        </button>
      </div>

      {error ? <div className={classes.errorMessage}>{error.message}</div> : null}

      {result ? <>
        <div className={classes.scoreLine}>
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
