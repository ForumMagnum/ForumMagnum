import React from 'react';
import classNames from 'classnames';

type VariantString = "display4"|"display3"|"display2"|"display1"|"headline"|"title"|"subheading"|"body2"|"body1"

const variantClassNames: Record<VariantString, string> = {
  display4: "type-display4",
  display3: "type-display3",
  display2: "type-display2",
  display1: "type-display1",
  headline: "type-headline",
  title: "type-title",
  subheading: "type-subheading",
  body2: "type-body2",
  body1: "type-body1",
};

const variantToDefaultComponent: Record<VariantString, string> = {
  display4: 'h1',
  display3: 'h1',
  display2: 'h1',
  display1: 'h1',
  headline: 'h1',
  title: 'h2',
  subheading: 'h3',
  body2: 'aside',
  body1: 'p',
};

export const Typography = ({children, variant, component, className, onClick, gutterBottom=false, id, htmlFor}: {
  children: React.ReactNode,
  variant: VariantString,
  component?: "div"|"span"|"label"|"aside"|"p",
  className?: string,
  onClick?: any,
  gutterBottom?: boolean,
  id?: string,
  htmlFor?: string,
}) => {
  const Component: any = component || variantToDefaultComponent[variant] || "span";

  return (
    <Component
      id={id}
      htmlFor={htmlFor}
      className={classNames(
        "m-0 block",
        variantClassNames[variant],
        className,
        gutterBottom && "mb-[0.35em]",
      )}
      onClick={onClick}
    >
      {children}
    </Component>
  );
}
