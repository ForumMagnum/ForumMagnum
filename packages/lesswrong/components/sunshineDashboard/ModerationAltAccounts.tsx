"use client";

import React, {useState} from 'react';
import { useLocation } from '../../lib/routeUtil';
import { useCurrentUser } from '../common/withUser';
import { useQuery } from "@/lib/crud/useQuery";
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import { gql } from "@/lib/generated/gql-codegen";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import { MenuItem } from "../common/Menus";
import ContentStyles from "../common/ContentStyles";
import Loading from "../vulcan-core/Loading";
import FormatDate from "../common/FormatDate";
import UsersNameDisplay from "../users/UsersNameDisplay";

const ModeratorClientIDInfoMultiQuery = gql(`
  query multiClientIdModerationAltAccountsQuery($selector: ClientIdSelector, $limit: Int, $enableTotal: Boolean) {
    clientIds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ModeratorClientIDInfo
      }
      totalCount
    }
  }
`);

const UserAltAccountsFragmentMultiQuery = gql(`
  query multiUserModerationAltAccountsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UserAltAccountsFragment
      }
      totalCount
    }
  }
`);


const UserAltAccountsFragmentQuery = gql(`
  query ModerationAltAccounts($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UserAltAccountsFragment
      }
    }
  }
`);

const CLOSED_LIST_ITEM_CLASSES = "cursor-pointer list-[disclosure-closed]";

const accountIdentifierTypes = [
  { key: "slug", label: "User-slug" },
  { key: "userId", label: "User ID" },
  { key: "clientId", label: "Client ID" },
  { key: "ip", label: "IP Address" },
];

const ModerationAltAccounts = () => {
  const currentUser = useCurrentUser();
  
  const { query } = useLocation();
  const { slug,clientId,userId,ip } = query;
  const {initialAccountIdentifierType, initialAccountIdentifier} = (
       (userId   ? {initialAccountIdentifierType: "userId",   initialAccountIdentifier: userId} : null)
    ?? (slug     ? {initialAccountIdentifierType: "slug",     initialAccountIdentifier: slug} : null)
    ?? (clientId ? {initialAccountIdentifierType: "clientId", initialAccountIdentifier: clientId} : null)
    ?? (ip       ? {initialAccountIdentifierType: "ip",       initialAccountIdentifier: ip} : null)
    ?? ({initialAccountIdentifierType: "slug", initialAccountIdentifier: ""})
  );
  const [startingIdentifierType,setStartingIdentifierType] = useState<string>(initialAccountIdentifierType);
  const [startingIdentifier,setStartingIdentifier] = useState(initialAccountIdentifier);

  if(!currentUser || !currentUser.isAdmin) {
    return <SingleColumnSection>
      You must be logged in as an admin to use this page.
    </SingleColumnSection>
  }
  
  return <SingleColumnSection>
    <SectionTitle title="Alt-Accounts Finder" />

    <ContentStyles contentType="comment">
      <p>This is a moderation tool for identifying users with alternate accounts,
      to help with investigating cases of suspected ban-evasion, sockpuppet
      downvoting, and similar issues.</p>

      <p><i>Please be conservative in your use of this tool.</i> The intended
      purpose is to identify users who are evading bans, or coordinating large
      numbers of accounts to vote abusively. Try to view the minimum amount of
      information necessary to confirm (or rule out) that an account is
      violating site rules, and only proceed look at identifying information
      after a rule-violation is confirmed. Mere criticism is not abusive
      behavior, even if it's wrong!</p>
      
      <p>Accounts that are linked by clientID logged in from the same browser,
      without clearing cookies in between; they are very unlikely to be different
      people (though it's possible if they have shared a device). Accounts linked
      by IP address are more likely to be different people; they could share an
      office, group house, or (less likely but still possible) an ISP or a VPN
      provider.</p>
    </ContentStyles>

    <div className="m-4">
      <Select
        className="mr-2"
        value={startingIdentifierType}
        onChange={ev => {
          setStartingIdentifierType(ev.target.value);
        }}
      >
        {accountIdentifierTypes.map(selection => <MenuItem
          key={selection.key}
          value={selection.key}
        >{selection.label}</MenuItem>)}
      </Select>
      <Input value={startingIdentifier} onChange={ev => {
        setStartingIdentifier(ev.currentTarget.value);
      }}/>
    </div>
    
    <div className="m-4 [&_ul]:pl-5">
      {startingIdentifierType==="slug" && <AltAccountsNodeUserBySlug slug={startingIdentifier} />}
      {startingIdentifierType==="userId" && <AltAccountsNodeUserByID userId={startingIdentifier} />}
      {startingIdentifierType==="clientId" && <AltAccountsNodeClientID clientId={startingIdentifier} />}
      {startingIdentifierType==="ip" && <AltAccountsNodeIPAddress ipAddress={startingIdentifier} />}
    </div>
  </SingleColumnSection>
}

const AltAccountsNodeUserBySlug = ({slug}: {
  slug: string,
}) => {
  const { data, loading } = useQuery(UserAltAccountsFragmentMultiQuery, {
    variables: {
      selector: { usersProfile: { slug } },
      limit: 10,
      enableTotal: false,
    },
    skip: !slug,
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.users?.results;
  const user = results?.[0];
  if (!slug) {
    return <ContentStyles contentType="comment"><i>Select a user to continue</i></ContentStyles>
  }
  if (loading) {
    return <Loading/>
  }
  if (!user) {
    return <ContentStyles contentType="comment">No users found with slug {slug}</ContentStyles>
  }
  
  return <div>
    <AltAccountsNodeUser user={user} />
  </div>
}

const AltAccountsNodeUserByID = ({userId}: {
  userId: string,
}) => {
  const { loading, data } = useQuery(UserAltAccountsFragmentQuery, {
    variables: { documentId: userId },
  });
  const user = data?.user?.result;
  
  if (loading) return <Loading/>;
  if (!user) return <>{`Couldn't find user with ID ${userId}`}</>
  return <AltAccountsNodeUser user={user} />
}

const AltAccountsNodeUser = ({user}: {
  user: UserAltAccountsFragment,
}) => {
  const [expandedClientIDs, setExpandedClientIDs] = useState(false);
  const [expandedIPs, setExpandedIPs] = useState(false);

  return <div>
    <div><CensoredUserName user={user} /></div>
    
    <ul>
      <li>Vote count: {user.voteCount} (small downvotes: {user.smallDownvoteCount}; big downvotes: {user.bigDownvoteCount})</li>
      {expandedClientIDs
        ? <li className="list-[disclosure-open]">
            <div>Client IDs</div>
            <ul>
              {user.associatedClientIds?.map(clientId => <li key={clientId.clientId}>
                <AltAccountsNodeClientID clientId={clientId.clientId!} />
              </li>)}
            </ul>
          </li>
        : <li onClick={() => setExpandedClientIDs(true)} className={CLOSED_LIST_ITEM_CLASSES}>
            Client IDs: {user.associatedClientIds?.map(clientId => clientId.clientId).join(", ")}
          </li>
      }
      {expandedIPs
        ? <li className="list-[disclosure-open]">
            <div>IP Addresses</div>
            <ul>
              {user.IPs?.map(ip => <li key={ip}>
                <AltAccountsNodeIPAddress ipAddress={ip} />
              </li>)}
            </ul>
          </li>
        : <li onClick={() => setExpandedIPs(true)} className={CLOSED_LIST_ITEM_CLASSES}>
            IP addresses: {user.IPs?.length}x (click to expand)
          </li>
      }
    </ul>
  </div>
}

const AltAccountsNodeClientID = ({clientId}: {
  clientId: string,
}) => {
  const [expanded,setExpanded] = useState(false);
  
  const { data: dataModeratorClientIDInfo, loading } = useQuery(ModeratorClientIDInfoMultiQuery, {
    variables: {
      selector: { getClientId: { clientId } },
      limit: 10,
      enableTotal: false,
    },
    skip: !clientId,
    notifyOnNetworkStatusChange: true,
  });

  const results = dataModeratorClientIDInfo?.clientIds?.results;
  const clientIdInfo = (results?.length===1 ? results[0] : null);
  
  return <div>
    ClientID {clientId}
    {loading && <Loading/>}
    {clientIdInfo && <div>
      <div>First seen referrer: {clientIdInfo.firstSeenReferrer}</div>
      <div>First seen landing page: {clientIdInfo.firstSeenLandingPage}</div>
      <div>First seen: <FormatDate date={clientIdInfo.createdAt!}/></div>
      <ul>
        {expanded
          ? <li className="list-[disclosure-open]">
              <div>Associated users</div>
              <ul>
                {clientIdInfo.users?.map(u => <li key={u._id}>
                  <AltAccountsNodeUserByID userId={u._id} />
                </li>)}
              </ul>
            </li>
          : <li className={CLOSED_LIST_ITEM_CLASSES} onClick={() => setExpanded(true)}>
              {`Associated users: ${clientIdInfo.users?.length}x (click to reveal)`}
            </li>
        }
      </ul>
    </div>}
  </div>
}

const AltAccountsNodeIPAddress = ({ipAddress}: {
  ipAddress: string,
}) => {
  const [expanded,setExpanded] = useState(false);
  const {data, loading} = useQuery(gql(`
    query ModeratorIPAddressInfo($ipAddress: String!) {
      moderatorViewIPAddress(ipAddress: $ipAddress) {
        ip
        userIds
      }
    }
  `), {
    variables: {ipAddress}
  });
  
  if (loading || !data?.moderatorViewIPAddress)
    return <Loading/>

  const {userIds} = data.moderatorViewIPAddress;
  const ipReputationCheckUrl = `https://www.ipqualityscore.com/free-ip-lookup-proxy-vpn-test/lookup/${ipAddress}`;

  return <div>
    <div>IP Address {ipAddress}</div>
    <div>
      <a target="_blank" rel="noreferrer" href={ipReputationCheckUrl} className="text-primary-main underline">
        Check IP address reputation
      </a>
    </div>
    
    <ul>
      {expanded
        ? <li className="list-[disclosure-open]">
            <div>Associated users</div>
            <ul>
              {userIds.map((userId: string) => <li key={userId}>
                <AltAccountsNodeUserByID userId={userId} />
              </li>)}
            </ul>
          </li>
        : <li className={CLOSED_LIST_ITEM_CLASSES} onClick={() => setExpanded(true)}>
            {`${userIds.length} users (click to reveal)`}
          </li>
      }
    </ul>
  </div>
}

const CensoredUserName = ({user}: {
  user: UserAltAccountsFragment,
}) => {
  const [revealName,setRevealName] = useState(false);
  
  if (revealName) {
    return <UsersNameDisplay user={user} color={true}/>
  } else {
    return <span className="cursor-pointer text-primary-main underline" onClick={() => setRevealName(true)}>{user._id}</span>
  }
}

export default ModerationAltAccounts


