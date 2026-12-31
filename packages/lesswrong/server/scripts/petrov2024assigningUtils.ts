type UserWithUsername = { username: string | null | undefined };
type CharacterWithUsername = { username: string };

export function matchPetrovUsersToCharacters<
  User extends UserWithUsername,
  Character extends CharacterWithUsername,
>(users: readonly User[], characters: readonly Character[]) {
  const charactersByUsername = new Map<string, Character>();
  for (const character of characters) {
    charactersByUsername.set(character.username, character);
  }

  const assignments: Array<{ user: User; character: Character }> = [];
  for (const user of users) {
    if (typeof user.username !== "string") {
      continue;
    }
    const character = charactersByUsername.get(user.username);
    if (character) {
      assignments.push({ user, character });
    }
  }
  return assignments;
}
