import React from 'react';
import Button, { ButtonProps } from '@/lib/vendor/@material-ui/core/src/Button/Button';
import classNames from 'classnames';
import { useTracking } from '../../lib/analyticsEvents';

/**
 * Button component with the standard EA Forum styling
 * (see login and sign up site header buttons for example)
 */
const EAButton = ({style, variant="contained", eventProps, className, children, ...buttonProps}: {
  style?: 'primary'|'grey',
  eventProps?: Record<string, string>,
  className?: string,
  children: React.ReactNode,
} & ButtonProps) => {
  const { captureEvent } = useTracking();

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (buttonProps.href) {
      captureEvent('linkClicked', {to: buttonProps.href, ...eventProps})
    } else {
      captureEvent('buttonClicked', eventProps)
    }
    
    buttonProps.onClick?.(e)
  }

  return (
    <Button
      variant={variant}
      color="primary"
      className={classNames(
        // It's common to put a loading spinner inside a button whilst some work is
        // being done. By default, the spinner is vertically misaligned, which we
        // fix here by unsetting `height`.
        "min-w-[30px] rounded-none px-3 py-2 text-[14px] leading-5 normal-case shadow-none hover:opacity-100 [&_.Loading-spinner]:h-auto",
        className,
        variant === 'contained' && "EAButton-variantContained disabled:bg-always-primary disabled:text-always-white disabled:opacity-50",
        variant === 'contained' && (style === 'grey' ? "EAButton-greyContained bg-grey-250 text-grey-1000 hover:bg-grey-300" : "bg-always-primary text-always-white hover:bg-primary-dark"),
        variant === 'outlined' && style === 'grey' && "border border-[light-dark(#BCC1C9,#5F5F5F)] text-grey-1000 hover:border-grey-400 hover:bg-grey-200",
      )}
      {...buttonProps}
      onClick={handleClick}
    >
      {children}
    </Button>
  )
}

export default EAButton;
