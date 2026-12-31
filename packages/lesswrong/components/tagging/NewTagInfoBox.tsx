import React from "react";
import { AnalyticsContext } from "@/lib/analyticsEvents";
import { Link } from "@/lib/reactRouterWrapper";

const wikiFaqLink = "/topics/ea-wiki-faq";

const NewTagInfoBox = () => {
  const tag = "wikitag";
  return (
    <AnalyticsContext pageElementContext="newTagInfoBox">
      <div className="relative mt-[60px] mr-0 mb-0 -ml-[60px] w-[280px] bg-primary-translucent p-5 font-sans text-primary-alert max-[1401px]:w-[220px] max-lg:hidden">
        <div className="pb-1.5 text-[16px] font-bold">
          Your {tag} may be rejected if:
        </div>
        <div className="-mt-1.5 text-[14px] leading-[140%] font-medium [&_a]:font-semibold [&_a]:text-primary-main [&_a]:underline! [&_a]:hover:no-underline! [&_li]:-ml-4 [&_li]:not-last:mb-2">
          <ol>
            <li>
              A similar {tag} already exists.
            </li>
            <li>
              The {tag} isn’t applied to three relevant posts by different
              authors (not counting your own) after you create it.
            </li>
            <li>
              You haven’t included at least a sentence defining the {tag}.
            </li>
          </ol>
          <p>
            Check out the <Link to={wikiFaqLink}>Wiki FAQ</Link> for more tips
            and explanations.
          </p>
        </div>
      </div>
    </AnalyticsContext>
  );
}

export default NewTagInfoBox;
