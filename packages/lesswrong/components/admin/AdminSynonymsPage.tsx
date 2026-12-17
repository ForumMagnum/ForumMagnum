"use client";

import React, { useState, useEffect, useCallback, ChangeEvent } from "react";
import { gql } from "@/lib/generated/gql-codegen";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery";
import TextField from "@/lib/vendor/@material-ui/core/src/TextField";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { useCurrentUser } from "../common/withUser";
import Error404 from "../common/Error404";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import Loading from "../vulcan-core/Loading";
import { defineStyles } from "@/components/hooks/defineStyles";
import { useStyles } from "@/components/hooks/useStyles";
import { getClassName } from '@/lib/jssStyles';
import type { styles as muiButtonStyles } from '@/lib/vendor/@material-ui/core/src/Button/Button';

const styles = defineStyles("AdminSynonymsPage", (theme: ThemeType) => ({
  root: {
    fontFamily: theme.palette.fonts.sansSerifStack,
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  buttons: {
    display: "flex",
    gap: "6px",
    [`& ${getClassName<typeof muiButtonStyles>("MuiButton", "root")}`]: {
      textTransform: "none",
    },
  },
}));

const AdminSynonymsEditor = () => {
  const classes = useStyles(styles);
  const [synonyms, setSynonyms] = useState<string[]>([]);
  const {data, loading, error} = useQuery(gql(`
    query SearchSynonyms {
      SearchSynonyms
    }
  `));
  const [updateSearchSynonyms, updateLoading] = useMutation(
    gql(`mutation UpdateSearchSynonyms($synonyms: [String!]!) {
      UpdateSearchSynonyms(synonyms: $synonyms)
    }`),
    {errorPolicy: "all"},
  );

  useEffect(() => {
    setSynonyms(data?.SearchSynonyms ?? []);
  }, [data]);

  const onEditSynonym = useCallback((index: number) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const newSynonyms = [...synonyms];
      newSynonyms[index] = event.target.value;
      setSynonyms(newSynonyms);
    };
  }, [synonyms]);

  const onAddSynonym = useCallback(() => {
    setSynonyms([...synonyms.filter((synonym) => synonym), ""]);
  }, [synonyms]);

  const onSave = useCallback(async () => {
    const validSynonyms = synonyms.filter((synonym) => synonym?.indexOf(","));
    const result = await updateSearchSynonyms({
      variables: {
        synonyms: validSynonyms,
      },
    });
    setSynonyms(result.data?.UpdateSearchSynonyms ?? []);
  }, [synonyms, updateSearchSynonyms]);

  const isLoading = loading || updateLoading?.loading;
  return (
    <SingleColumnSection className={classes.root}>
      <SectionTitle title="Search synonyms" />
      <p>
        Synonyms should be formatted as a comma-separated list of values which will be
        considered as equivalent terms when performing a search. For instance, if you
        create the synonym "cat,lion,tiger" then a search for "cat" will also match all
        documents containing the words "lion" or "tiger". Synonyms work better when
        each option is only a single word, but multiple-word synonyms are also possible.
      </p>
      {isLoading && <Loading />}
      {error && <p>Error: {error.message}</p>}
      {!isLoading && !error &&
        <>
          {synonyms.map((synonym: string, i: number) =>
            <TextField
              key={i}
              value={synonym}
              onChange={onEditSynonym(i)}
              variant="standard"
              fullWidth
            />
          )}
          <div className={classes.buttons}>
            <Button variant="outlined" onClick={onAddSynonym}>Add synonym</Button>
            <Button variant="contained" onClick={onSave}>Save</Button>
          </div>
        </>
      }
    </SingleColumnSection>
  );
}

const AdminSynonymsPage = () => {
  const currentUser = useCurrentUser();
  return currentUser?.isAdmin
    ? <AdminSynonymsEditor />
    : <Error404 />;
}

export default AdminSynonymsPage;
