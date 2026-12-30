import React, { useEffect, useState, useRef } from "react";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";;
import { useFloating, autoUpdate, offset, flip, shift } from '@floating-ui/react-dom';
import FormatDate from "@/components/common/FormatDate";
import Link from "next/link";
import { Row } from "@/components/common/Row";
import { useTheme } from "@/components/themes/useTheme";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';
import classNames from 'classnames';

const META_CLASSES = "text-[1rem] leading-[1.2] font-normal opacity-80";

export const GlobePopup = ({document, screenCoords, onClose}: {
  document: PostsList;
  screenCoords: { x: number; y: number };
  onClose: () => void;
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const popupRef = useRef<HTMLDivElement>(null);
  const [triangleStyle, setTriangleStyle] = useState<React.CSSProperties>({});
  const theme = useTheme();
  const bgColor = theme.palette.grey[200];

  const { refs, floatingStyles, placement: actualPlacement } = useFloating({
    placement: 'right',
    middleware: [offset(25), flip({ fallbackPlacements: ['left'] }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    refs.setReference({
      getBoundingClientRect: () => ({
        width: 0,
        height: 0,
        x: screenCoords.x,
        y: screenCoords.y,
        top: screenCoords.y,
        left: screenCoords.x,
        right: screenCoords.x,
        bottom: screenCoords.y,
      }),
    });
  }, [refs, screenCoords.x, screenCoords.y]);

  useEffect(() => {
    if (!popupRef.current) return;
    const placementSide = actualPlacement.split('-')[0];

    // Always center the triangle along the corresponding edge of the popup.
    const triangleConfig: Record<string, React.CSSProperties> = {
      right: {
        left: 0,
        top: '50%',
        transform: 'translateX(-100%) translateY(-50%)',
        borderWidth: '8px 10px 8px 0',
        borderColor: `transparent ${bgColor} transparent transparent`,
      },
      left: {
        left: '100%',
        top: '50%',
        transform: 'translateY(-50%)',
        borderWidth: '8px 0 8px 10px',
        borderColor: `transparent transparent transparent ${bgColor}`,
      }
    };

    setTriangleStyle({
      width: 0,
      height: 0,
      borderStyle: 'solid',
      ...triangleConfig[placementSide],
    });
  }, [actualPlacement, screenCoords.x, screenCoords.y, bgColor]);

  if (!document) return null;

  const startDate = document.startTime ? new Date(document.startTime) : null;
  const endDate = document.endTime ? new Date(document.endTime) : null;
  const areSameDay = startDate && endDate && 
    startDate.toDateString() === endDate.toDateString();
  const endTimeFormat = areSameDay ? "h:mm a" : "MMM D h:mm a";

  return (
    <div
      ref={(node) => {
        refs.setFloating(node);
        popupRef.current = node;
      }}
      style={floatingStyles}
      className={classNames(
        "relative max-w-[250px] rounded-[5px]! bg-grey-200 p-2.5 shadow-[0_6px_6px_-3px_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_10px_14px_1px_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_4px_18px_3px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))]",
        commentBodyClassName,
      )}
    >
      <div className="absolute size-0 border-solid" style={triangleStyle} />
      <Link href={postGetPageUrl(document)} className="flex flex-col gap-1 text-balance no-underline hover:opacity-100" target="_blank" rel="noopener noreferrer">
        <div>{document.title}</div>
        {(document.startTime || document.endTime) && (
          <Row justifyContent="flex-start" gap={4}>
            {document.startTime && (
              <div className={META_CLASSES}>
                <em><FormatDate tooltip={false} date={document.startTime} format="MMM D h:mm a" /></em>
              </div>
            )}
            {document.startTime && document.endTime && ' - '}
            {document.endTime && (
              <div className={META_CLASSES}>
                <em><FormatDate tooltip={false} date={document.endTime} format={endTimeFormat} /></em>
              </div>
            )}
          </Row>
        )}
        {document.location && <div className={META_CLASSES}>{document.location}</div>}
      </Link>
    </div>
  );
};
