import React, { useState, useEffect, useRef } from "react";
import { getEnvKeystrokeText } from "@/lib/vendor/ckeditor5-util/keyboard";
import { Typography } from "./Typography";
import classNames from "classnames";
import LWTooltip from "./LWTooltip";

export interface CommandPaletteItem {
  label: string;
  keystroke: string;
  isDisabled: () => boolean;
  disabledHelperText?: string;
  execute: () => void;
}

function getDisplayedKeystrokes(keystroke: string): string[] {
  const envKeystroke = getEnvKeystrokeText(keystroke);
  // Non-standard key combinations, like triple-backtick for code blocks (`+`+`),
  // aren't well-handled by ckEditor's keystroke parser, and it returns a string with
  // the value "undefined".  In those cases assume we're dealing with one of our own
  // custom key combinations and split the keystroke string manually.
  if (envKeystroke === 'undefined') {
    return keystroke.split('+');
  }
  return envKeystroke.split('');
}

const CommandListItem = ({ command, commandIndex: index, selectedIndex, onClose }: {
  command: CommandPaletteItem;
  commandIndex: number;
  selectedIndex: number;
  onClose: () => void;
}) => {
  const disabled = command.isDisabled();
  const selected = index === selectedIndex;
  const hasTooltip = !!command.disabledHelperText;
  const menuItemClassName = classNames(
    "flex cursor-pointer items-center justify-between px-4 py-2",
    selected && "bg-default text-grey-600",
    !selected && !disabled && "hover:bg-grey-100",
    // the text itself gets a bit more opacity than the background,
    // which would otherwise be too opaque when disabled
    disabled && "pointer-events-none opacity-60 *:first:opacity-50",
  );

  const menuItem = (
    <span
      className={menuItemClassName}
      onClick={() => {
        if (disabled) return;
        onClose();
        setTimeout(() => command.execute(), 50);
      }}
    >
      <Typography variant="body2">
        {command.label}
      </Typography>
      <div className="flex items-center gap-1">
        {getDisplayedKeystrokes(command.keystroke).map((char, idx) =>
          <div key={`${char}-${idx}`} className="flex size-[22px] items-center justify-center rounded-[4px] border border-grey-300 bg-grey-100 text-[12px] text-grey-600">
            {char}
          </div>
        )}
      </div>
    </span>
  );

  if (hasTooltip) {
    return (
      <LWTooltip
        key={`${command.keystroke}-${command.label}`}
        title={command.disabledHelperText}
        forceOpen={selected}
        renderWithoutHover={true}
        className="h-full w-full"
      >
        {menuItem}
      </LWTooltip>
    );
  }

  return menuItem;
};

const CommandPalette = ({ commands, large, hideDisabledCommands, onClose }: {
  commands: CommandPaletteItem[];
  large?: boolean;
  hideDisabledCommands?: boolean;
  onClose: () => void;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const commandListRef = useRef<HTMLDivElement>(null);

  const filteredCommands = commands.filter(({ label, isDisabled }) => {
    if (hideDisabledCommands && isDisabled()) return false;
    if (!searchQuery) return true;
    return label.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => prev === filteredCommands.length - 1 ? 0 : prev + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev === 0 ? filteredCommands.length - 1 : prev - 1);
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          const command = filteredCommands[selectedIndex];
          if (command.isDisabled()) {
            return;
          }
          onClose();
          setTimeout(() => command.execute(), 50);
        }
        break;
      case 'Escape':
        e.preventDefault();
        onClose();
        break;
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Focus the search input when the command palette is opened
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Reset selected index when search query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Scroll selected item into view when it changes
  useEffect(() => {
    const selectedElement = commandListRef.current?.children[selectedIndex] as HTMLElement;
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  return (
    <div className={classNames(
      "fixed inset-x-0 bottom-0 z-command-palette flex items-start justify-center",
      large ? "top-[10vh]" : "top-[20vh]",
    )} onClick={handleOverlayClick}>
      <div className="flex max-h-[700px] w-[500px] flex-col overflow-hidden rounded-sm bg-paper shadow-[0_1px_8px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_3px_4px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_3px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))]">
        <input
          key="command-palette-search-input"
          ref={searchInputRef}
          className="border-none bg-transparent px-4 py-3 text-[16px] outline-none"
          type="text"
          placeholder="Search commands..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className={classNames("overflow-y-auto", large ? "max-h-[600px]" : "max-h-[300px]")} ref={commandListRef}>
          {filteredCommands.length > 0 ? (
            filteredCommands.map((command, index) => {
              return <CommandListItem
                key={`${command.keystroke}-${command.label}`}
                command={command}
                commandIndex={index}
                selectedIndex={selectedIndex}
                onClose={onClose}
              />;
            })
          ) : (
            <div className="p-4 text-center text-[14px] text-grey-600">
              {searchQuery ? 'No commands found' : 'No commands available'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
