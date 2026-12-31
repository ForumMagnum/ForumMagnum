import React, { ReactNode } from 'react';
import EAButton from "../../ea-forum/EAButton";
import Loading from "../../vulcan-core/Loading";

type ActionButtonSectionProps = {
  buttonText: string;
  buttonProps: Partial<Omit<ComponentProps<typeof EAButton>, "onClick">>;
  description: ReactNode;
  loading?: boolean;
  onClick: () => void;
};

const ActionButtonSection = ({
  buttonText,
  buttonProps,
  description,
  loading = false,
  onClick,
}: ActionButtonSectionProps) => {
  return (
    <div>
      <div className="mb-4 text-[14px] leading-5 font-medium text-grey-800">{description}</div>
      <EAButton {...buttonProps} onClick={onClick}>
        {!loading ? buttonText : <Loading />}
      </EAButton>
    </div>
  );
};

export default ActionButtonSection;


