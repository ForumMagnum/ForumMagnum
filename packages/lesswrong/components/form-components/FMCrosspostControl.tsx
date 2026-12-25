import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from "react";
import {
  fmCrosspostSiteNameSetting,
  fmCrosspostBaseUrlSetting,
} from "../../lib/instanceSettings";
import { useForeignApolloClient } from "../hooks/useForeignApolloClient";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import LoginIcon from "@/lib/vendor/@material-ui/icons/src/LockOpen"
import UnlinkIcon from "@/lib/vendor/@material-ui/icons/src/RemoveCircle";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { useOnFocusTab } from "../hooks/useOnFocusTab";
import { combineUrls } from "../../lib/vulcan-lib/utils";
import { useCurrentUser } from "../common/withUser";
import { gql } from "@/lib/generated/gql-codegen";
import { generateTokenRoute } from "@/lib/fmCrosspost/routes";
import { TypedFieldApi } from "@/components/tanstack-form-components/BaseAppForm";
import { defineStyles, useStyles } from "../hooks/useStyles";
import Loading from "../vulcan-core/Loading";
import { ToggleSwitch } from "../common/ToggleSwitch";

const UsersCrosspostInfoQuery = gql(`
  query FMCrosspostControl($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UsersCrosspostInfo
      }
    }
  }
`);

const styles = defineStyles('FMCrosspostControl', (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    ...theme.typography.commentStyle,
    fontSize: 13,
  },
  toggleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "11px 0",
    cursor: "pointer",
    userSelect: "none",
    color: theme.palette.greyAlpha(0.68),
    "&:hover": {
      color: theme.palette.greyAlpha(0.87),
    },
  },
  account: {
    marginBottom: 12,
  },
  link: {
    color: theme.palette.primary.main,
  },
  crosspostMessage: {
    marginBottom: 12,
  },
  button: {
    background: theme.palette.buttons.imageUpload.background,
    "&:hover": {
      background: theme.palette.buttons.imageUpload.hoverBackground,
    },
    color: theme.palette.text.invertedBackgroundText,
    fontSize: 13,
    textTransform: "none",
  },
  buttonIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  error: {
    color: theme.palette.error.main,
    margin: "8px 0",
  },
}));

/**
 * FMCrosspostAccount displays the user's account on the other platform after
 * it's already been authorized
 */
const FMCrosspostAccount = ({fmCrosspostUserId}: {
  fmCrosspostUserId: string,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const apolloClient = useForeignApolloClient();
  const { loading, data } = useQuery(UsersCrosspostInfoQuery, {
    variables: { documentId: fmCrosspostUserId },
    client: apolloClient,
  });
  const document = data?.user?.result;

  const link = `${fmCrosspostBaseUrlSetting.get(forumType)}users/${document?.slug}`;
  if (!document || loading) {
    return <Loading/>
  }
  return <div className={classes.crosspostMessage}>
    This post will be crossposted to {fmCrosspostSiteNameSetting.get(forumType)} by
    your account <a className={classes.link} href={link} target="_blank" rel="noreferrer">
      {document.username}
    </a>
  </div>
}

/**
 * FMCrosspostAuth shows the user their account if they've already set up crossposting along
 * with an option to remove the account to perhaps add another, or, if they've not set up an
 * account yet they'll be prompted to do so.
 */
const FMCrosspostAuth = ({fmCrosspostUserId, loading, onClickLogin, onClickUnlink}: {
  fmCrosspostUserId?: string,
  loading: boolean,
  onClickLogin: () => void,
  onClickUnlink: () => void,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);

  if (loading) {
    return (
      <Loading />
    );
  }

  return fmCrosspostUserId
    ? (
      <div>
        <FMCrosspostAccount fmCrosspostUserId={fmCrosspostUserId} />
        <Button onClick={onClickUnlink} className={classes.button}>
          <UnlinkIcon className={classes.buttonIcon} />
          Unlink this account
        </Button>
      </div>
    )
    :(
      <div>
        <Button onClick={onClickLogin} className={classes.button}>
          <LoginIcon className={classes.buttonIcon} />
          Login to {fmCrosspostSiteNameSetting.get(forumType)} to enable crossposting
        </Button>
      </div>
    );
}

/**
 * FMCrosspostControl is the main form component for setting up crossposts
 * It allows the user to choose whether or not to make this post a crosspost,
 * and it also allows them to connect or disconnect their account on the other
 * platform.
 */
export const FMCrosspostControl = ({ field }: {
  field: TypedFieldApi<{ isCrosspost: boolean, hostedHere?: boolean | null, foreignPostId?: string | null } | null | undefined>
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const {isCrosspost} = field.state.value ?? {};
  if (!currentUser) throw new Error("FMCrosspostControl should only appear when logged in");

  const [unlink, {loading: loadingUnlink}] = useMutation(gql(`
    mutation unlinkCrossposter {
      unlinkCrossposter
    }
  `), {errorPolicy: "all"});
  const { refetch, loading: loadingDocument, data } = useQuery(UsersCrosspostInfoQuery, {
    variables: { documentId: currentUser._id },
    notifyOnNetworkStatusChange: true,
  });
  const document = data?.user?.result;
  const [error, setError] = useState<string | null>(null);

  const loading = loadingUnlink || loadingDocument;

  useOnFocusTab(() => {
    if (!loading && !document?.fmCrosspostUserId) {
      void refetch();
    }
  });

  const onClickLogin = async () => {
    try {
      const {token} = await generateTokenRoute.makeRequest({}, forumType);
      if (token) {
        const url = combineUrls(fmCrosspostBaseUrlSetting.get(forumType) ?? "", `crosspostLogin?token=${token}`);
        window.open(url, "_blank")?.focus();
      } else {
        setError("Couldn't create login token");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create login token");
    }
  }

  const onToggle = () => {
    field.handleChange({
      ...field.state.value,
      isCrosspost: !isCrosspost,
      hostedHere: true,
    });
  }

  const onClickUnlink = async () => {
    await unlink();
    await refetch();
  }

  return (
    <div className={classes.root}>
      <div className={classes.toggleRow} onClick={onToggle}>
        <span>Crosspost to {fmCrosspostSiteNameSetting.get(forumType)}</span>
        <ToggleSwitch value={!!isCrosspost} smallVersion />
      </div>
      {error && <div className={classes.error}>Error: {error}</div>}
      {!error && isCrosspost &&
        <div className={classes.account}>
          <FMCrosspostAuth
            fmCrosspostUserId={document?.fmCrosspostUserId ?? undefined}
            loading={loading}
            onClickLogin={onClickLogin}
            onClickUnlink={onClickUnlink}
          />
        </div>
      }
    </div>
  );
};

