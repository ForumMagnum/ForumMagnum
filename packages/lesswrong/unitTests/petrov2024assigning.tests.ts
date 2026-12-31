import { matchPetrovUsersToCharacters } from "../server/scripts/petrov2024assigningUtils";

describe("matchPetrovUsersToCharacters", () => {
  it("matches successful signups by username and ignores users outside that signup set", () => {
    const successfullyCreatedCharacters = [
      { username: "CreatedEast", role: "eastPetrov", side: "east" },
      { username: "CreatedWest", role: "westPetrov", side: "west" },
    ];
    const fetchedUsers = [
      { _id: "west-id", username: "CreatedWest" },
      { _id: "pre-registered-id", username: "PreRegistered" },
      { _id: "east-id", username: "CreatedEast" },
    ];

    expect(matchPetrovUsersToCharacters(fetchedUsers, successfullyCreatedCharacters)).toEqual([
      { user: fetchedUsers[0], character: successfullyCreatedCharacters[1] },
      { user: fetchedUsers[2], character: successfullyCreatedCharacters[0] },
    ]);
  });
});
