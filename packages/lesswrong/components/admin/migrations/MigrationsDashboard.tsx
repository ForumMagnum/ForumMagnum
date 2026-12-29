"use client";

import React from 'react';
import { userIsAdmin } from '../../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../../common/withUser';
import { useQuery } from "@/lib/crud/useQuery";
import MigrationsDashboardRow, { migrationsRowStyles } from './MigrationsDashboardRow';
import SingleColumnSection from "../../common/SingleColumnSection";
import Loading from "../../vulcan-core/Loading";
import SectionTitle from "../../common/SectionTitle";
import { gql } from '@/lib/generated/gql-codegen';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { greyBorder } from '@/themes/colorUtil';

const styles = defineStyles("MigrationsDashboard", (theme: ThemeType) => ({
  row: {
    display: 'flex',
    fontWeight: 'bold',
    fontSize: 17,
    borderBottom: greyBorder("2px", 1.0),
    marginBottom: 4,
  }
}));

const MigrationsDashboard = () => {
  const classes = useStyles(styles);
  const rowClasses = useStyles(migrationsRowStyles);
  const currentUser = useCurrentUser();
  const { data, loading } = useQuery(gql(`
    query MigrationsDashboardQuery {
      MigrationsDashboard {
        migrations {
          name
          dateWritten
          runs { name started finished succeeded }
          lastRun
        }
      }
    }
  `), { ssr: true });
  
  if (!userIsAdmin(currentUser)) {
    return <SingleColumnSection>Sorry, you need to be logged in as an admin to use this page.</SingleColumnSection>;
  }
  
  return <SingleColumnSection>
    <SectionTitle title="Migrations" />
    {loading && <Loading/>}
    <div className={classes.row}>
      <span className={rowClasses.name}>Name</span>
      <span className={rowClasses.middleColumn}>Date Written</span>
      <span className={rowClasses.middleColumn}>Status</span>
      <span className={rowClasses.lastRun}>Last Run (Started)</span>
    </div>
    {data?.MigrationsDashboard?.migrations && data.MigrationsDashboard.migrations.map((migration: AnyBecauseTodo) =>
      <MigrationsDashboardRow key={migration.name} migration={migration}/>)}
  </SingleColumnSection>;
}

export default MigrationsDashboard;


