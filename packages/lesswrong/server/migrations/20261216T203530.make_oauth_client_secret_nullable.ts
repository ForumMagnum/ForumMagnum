export const up = async ({db}: MigrationContext) => {
  await db.none(`ALTER TABLE "OAuthClients" ALTER COLUMN "hashedSecret" DROP NOT NULL`);
};

export const down = async ({db}: MigrationContext) => {
  await db.none(`ALTER TABLE "OAuthClients" ALTER COLUMN "hashedSecret" SET NOT NULL`);
};
