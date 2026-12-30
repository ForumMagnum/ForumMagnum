"use client";

import React from 'react';
import { userIsAdmin } from '../../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../../common/withUser';
import { useQuery } from "@/lib/crud/useQuery";
import MigrationsDashboardRow from './MigrationsDashboardRow';
import SingleColumnSection from "../../common/SingleColumnSection";
import Loading from "../../vulcan-core/Loading";
import SectionTitle from "../../common/SectionTitle";
import { gql } from '@/lib/generated/gql-codegen';

const MigrationsDashboard = () => {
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
    <div className="mb-1 flex border-b-2 border-grey-alpha text-[17px] font-bold">
      <span className="mr-2.5 grow">Name</span>
      <span className="mr-2.5 min-w-[100px]">Date Written</span>
      <span className="mr-2.5 min-w-[100px]">Status</span>
      <span className="min-w-[140px]">Last Run (Started)</span>
    </div>
    {data?.MigrationsDashboard?.migrations && data.MigrationsDashboard.migrations.map((migration: AnyBecauseTodo) =>
      <MigrationsDashboardRow key={migration.name} migration={migration}/>)}
  </SingleColumnSection>;
}

export default MigrationsDashboard;


