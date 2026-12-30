import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';

export const ManageSubscriptionsLink = () => {
  return (
    <div className="px-0 py-2.5">
      <Link to="/account?tab=subscriptions" className="inline-block rounded-[6px] border border-primary-main px-3.5 py-1.5 text-[13px] font-medium text-primary-main no-underline transition-[background-color,color] duration-150 hover:bg-primary-main hover:text-always-white">
        Manage Active Subscriptions
      </Link>
    </div>
  );
};
