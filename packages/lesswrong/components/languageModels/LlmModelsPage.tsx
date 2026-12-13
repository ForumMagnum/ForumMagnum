"use client";

import React from "react";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import SectionTitle from "@/components/common/SectionTitle";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import { Link } from "@/lib/reactRouterWrapper";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { LLM_FAMILIES } from "@/lib/languageModels/llmRegistry";

const styles = defineStyles("LlmModelsPage", (theme: ThemeType) => ({
  root: {
    ...theme.typography.body2,
    maxWidth: 620,
    "& ul": { padding: 0, listStyle: "none" },
    "& a": {
      display: "block",
      padding: "12px 4px",
      color: theme.palette.primary.main,
      borderTop: theme.palette.border.faint,
    },
  },
}));

const LlmModelsPage = () => {
  const classes = useStyles(styles);
  return <SingleColumnSection>
    <SectionTitle title="AI Models" />
    <div className={classes.root}>
      <p>Type @ followed by a model’s name in a comment to get a reply from that model.</p>
      <ul>
        {LLM_FAMILIES.flatMap((family) => family.versions
          .filter((version) => !version.retired)
          .map((version) => <li key={version.name}>
            <Link to={userGetProfileUrlFromSlug(family.accountSlug)}>{version.fullName}</Link>
          </li>),
        )}
      </ul>
    </div>
  </SingleColumnSection>;
};

export default LlmModelsPage;
