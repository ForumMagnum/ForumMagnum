import React, { useEffect, useState } from 'react';
import classNames from 'classnames';
import { Link } from '@/lib/reactRouterWrapper';
import LinkIcon from '@/lib/vendor/@material-ui/icons/src/Link';
import CheckIcon from '@/lib/vendor/@material-ui/icons/src/Check';

const ICON_CLASSES = "absolute text-[18px] transition-[opacity,transform,translate,rotate,scale,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";
const STATUS_CLASSES = "absolute size-px overflow-hidden [clip-path:inset(50%)]";

type CopyStatus = 'idle' | 'copied' | 'error';

const copyStatusMessages: Record<CopyStatus, string> = {
  idle: '',
  copied: 'Link copied',
  error: 'Could not copy link. Try again or right-click the result to copy its link.',
};

interface SearchResultLinkProps {
  href: string,
  label: string,
}

export default function SearchResultLink({href, label}: SearchResultLinkProps) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  useEffect(() => {
    if (status !== 'copied') return;
    const timeout = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timeout);
  }, [status]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.href).href);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  };

  return <>
    <Link to={href} className="absolute inset-0 z-1 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-grey-500"><span className={STATUS_CLASSES}>{label}</span></Link>
    <button type="button" className="absolute top-[min(4px,calc(50%_-_20px))] right-1 z-2 grid size-10 cursor-pointer place-items-center rounded-sm border-none bg-transparent p-0 text-grey-600 opacity-0 transition-[color] duration-150 before:absolute before:inset-1.5 before:rounded-sm before:bg-paper before:transition-[background-color] before:duration-150 hover:text-grey-700 hover:before:bg-grey-300 focus-visible:text-grey-700 focus-visible:opacity-100 focus-visible:before:bg-grey-300 max-md:hidden [@media_(hover:none)]:hidden [[data-selected]_&]:opacity-100" onClick={copyLink}
      aria-label={status === 'copied' ? 'Link copied' : 'Copy link'}
      title={status === 'copied' ? 'Link copied' : 'Copy link'}>
      <LinkIcon className={classNames(
        ICON_CLASSES,
        status === 'copied' ? "scale-25 opacity-0 blur-[4px]" : "scale-100 opacity-100 blur-[0px]",
      )} />
      <CheckIcon className={classNames(
        ICON_CLASSES,
        status === 'copied' ? "scale-100 opacity-100 blur-[0px]" : "scale-25 opacity-0 blur-[4px]",
      )} />
    </button>
    <span role="status" className={status === 'error' ? "relative text-[12px] text-grey-700" : STATUS_CLASSES}>
      {copyStatusMessages[status]}
    </span>
  </>;
}
