import Users from "@/server/collections/users/collection";
import UsersRepo from "../repos/UsersRepo";
import { reindexContentCreditingUser } from "../callbacks/userCallbackFunctions";

export const reindexDeletedUserContent = async () => {
  const usersRepo = new UsersRepo();
  const deletedUsers = await Users.find({deleted: true}, {}, {_id: 1}).fetch();
  for (const [i, {_id}] of deletedUsers.entries()) {
    // eslint-disable-next-line no-console
    console.log(`Reindexing the content of deleted user ${i + 1} of ${deletedUsers.length}...`);
    await reindexContentCreditingUser(_id, usersRepo);
  }
}
