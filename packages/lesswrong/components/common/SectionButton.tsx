import React from 'react';
import classNames from 'classnames'
import { useForumType } from '@/components/hooks/useForumType';
import { Typography } from "./Typography";

const SectionButton = ({children, className, onClick}: {
  children?: React.ReactNode,
  className?: string,
  onClick?: (event: React.MouseEvent) => void,
}) => {
  const { isAF } = useForumType();

  return <Typography
    component='span'
    variant='body2'
    className={classNames(
      "flex cursor-pointer items-center text-lw-tertiary-main [&_svg]:mr-2",
      isAF && "mt-1! font-medium",
      className,
    )}
    onClick={onClick}
  >
    {children}
  </Typography>
}

export default SectionButton;


