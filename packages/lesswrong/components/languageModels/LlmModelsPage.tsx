"use client";

import React from "react";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import SectionTitle from "@/components/common/SectionTitle";
import { Link } from "@/lib/reactRouterWrapper";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { LLM_FAMILIES } from "@/lib/languageModels/llmRegistry";

const LlmModelsPage = () => {
  return <SingleColumnSection>
    <SectionTitle title="AI Models" />
    <div className="type-body2">
      <p>These are the AI models you can mention in a comment: type @ followed by a model's name, and it will reply to your comment.</p>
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
