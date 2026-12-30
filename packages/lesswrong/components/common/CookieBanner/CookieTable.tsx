import React from "react";
import classNames from 'classnames';
import { CookieSignature, CookieType, CookiesTable } from "../../../lib/cookies/utils";
import { Typography } from "../Typography";

const TH_CLASSES = classNames(
  "border-b border-b-grey-800 bg-primary-main p-2 text-left text-[1rem] text-primary-contrast-text",
  // hack to make borders line up
  "border-r border-r-primary-main",
  // hack to make borders line up
  "border-l border-l-primary-main",
);

const CookieTable = ({
  type,
  thirdPartyName,
  className,
}: {
  type: CookieType;
  thirdPartyName?: string;
  className?: string;
}) => {
  const filteredCookies = Object.values(CookiesTable).filter(
    (cookie: CookieSignature) => cookie.type === type && cookie.thirdPartyName === thirdPartyName
  );

  return (
    <div className={className}>
      <Typography variant="body1" className="CookieTable-heading my-2 p-0 text-[1.2rem] font-semibold">
        Set by {thirdPartyName ?? "us"}
      </Typography>
      <div className="mb-2 overflow-hidden">
        <table className="w-full border-collapse font-normal">
          <thead>
            <tr>
              <th className={TH_CLASSES}>Name</th>
              <th className={TH_CLASSES}>Description</th>
            </tr>
          </thead>
          <tbody>
            {filteredCookies.map((cookie) => (
              <tr key={cookie.name} className="border border-grey-300">
                <td className="w-[40%] p-2 text-[1rem] break-all">{cookie.name}</td>
                <td className="w-[60%] p-2 text-[1rem]">{cookie.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CookieTable;


