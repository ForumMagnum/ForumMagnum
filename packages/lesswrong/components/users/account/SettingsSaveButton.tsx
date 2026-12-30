import React from 'react';
import Loading from '../../vulcan-core/Loading';

const SettingsSaveButton = ({saving, onClick}: {
  saving: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      className="cursor-pointer rounded-[6px] border border-primary-main bg-transparent px-4 py-2 font-sans text-[13px] font-medium whitespace-nowrap text-primary-main transition-[background-color,color] duration-150 hover:bg-primary-main hover:text-always-white disabled:cursor-not-allowed disabled:opacity-50"
      onClick={onClick}
      disabled={saving}
    >
      {saving ? <Loading /> : 'Save'}
    </button>
  );
};

export default SettingsSaveButton;
