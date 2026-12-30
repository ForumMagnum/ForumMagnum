"use client";

import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import { useRefreshDbSettings } from '../hooks/useRefreshDbSettings';
import SingleColumnSection from "../common/SingleColumnSection";
import AdminMetadata from "./AdminMetadata";
import Loading from "../vulcan-core/Loading";

const LINK_CLASSES = "cursor-pointer text-primary-main hover:opacity-80";

const AdminHome = () => {
  const currentUser = useCurrentUser();
  const {refreshDbSettings, isRefreshingDbSettings} = useRefreshDbSettings();
  
  if (!userIsAdmin(currentUser)) {
    return <SingleColumnSection>
      <p>Sorry, you do not have permission to do this at this time.</p>
    </SingleColumnSection>
  }
  
  return <SingleColumnSection>
    <div>
      <h1 className="type-display3">Admin Console</h1>
      
      <h3 className="type-display1 mt-0 mb-[0.5em]">Moderation</h3>
      <ul>
        <li><Link className={LINK_CLASSES} to="/admin/supermod">Supermod</Link></li>
        <li><Link className={LINK_CLASSES} to="/moderation/altAccounts">Alt-Accounts Investigator</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/moderationTemplates">Moderation Templates</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/random-user">Random User</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/pangram">Pangram (paste text → AI-detection check)</Link></li>
        <li><Link className={LINK_CLASSES} to="/moderatorComments">Moderator Comments</Link></li>
        <li><Link className={LINK_CLASSES} to="/llmReplies">AI Replies</Link></li>
        <li><Link className={LINK_CLASSES} to="/moderation">Moderation Log</Link></li>
        <li><Link className={LINK_CLASSES} to={`/w/dashboard`}>Wikitags Dashboard</Link></li>
      </ul>

      <h3 className="type-display1 mt-0 mb-[0.5em]">Site Admin</h3>
      <ul>
        <li><Link className={LINK_CLASSES} to="/spotlights">Spotlights</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/emailSender">Email Sender</Link></li>
        <li><Link className={LINK_CLASSES} to="/reviewAdmin">Review Admin (current year)</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/migrations">Migrations</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/synonyms">Search Synonyms</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/tagMerge">Wikitag Merging Tool</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/googleServiceAccount">Google Doc import service account</Link></li>
        <li><span className={LINK_CLASSES} onClick={refreshDbSettings}>Refresh DB Settings</span></li>
        {isRefreshingDbSettings && <Loading />}
      </ul>
      
      <h3 className="type-display1 mt-0 mb-[0.5em]">Debug Tools</h3>
      <ul>
        <li><Link className={LINK_CLASSES} to="/debug/linkPreview">Link Preview Tester</Link></li>
        <li><Link className={LINK_CLASSES} to="/debug/emailHistory">Email History</Link></li>
        <li><Link className={LINK_CLASSES} to="/debug/notificationEmailPreview">Notification Email Preview</Link></li>
        <li><Link className={LINK_CLASSES} to="/searchTest">Search Test</Link></li>
        <li><Link className={LINK_CLASSES} to="/postListEditorTest">Post List Editor Test</Link></li>
        <li><Link className={LINK_CLASSES} to="/imageUpload">Image Upload Test</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/recommendationsSample">Recommendations Explorer</Link></li>
        <li><Link className={LINK_CLASSES} to="/admin/debugDatabaseDifferences">Debug database differences</Link></li>
      </ul>

      <h3 className="type-display1 mt-0 mb-[0.5em]">Server Information</h3>
      <AdminMetadata/>
    </div>
  </SingleColumnSection>
}

export default AdminHome;


