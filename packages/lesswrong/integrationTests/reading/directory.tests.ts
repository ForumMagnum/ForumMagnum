import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { createDummyPost, createDummyTag, createDummyUser } from "../utils";
import { createAdminContext, createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { createSequence } from "@/server/collections/sequences/mutations";
import { POST } from "../../../../app/api/v1/fetch/route";

async function fetchItems(items: unknown[]) {
  const request = new NextRequest("https://www.lesswrong.com/api/v1/fetch?agent=directory-test", {
    method: "POST", body: JSON.stringify(items),
  });
  return (await POST(request)).json();
}

describe("Public document lookup", () => {
  it("resolves current and old slugs and disambiguates only among guest-visible profiles", async () => {
    const {Users} = createAnonymousContext();
    const first = await createDummyUser();
    const second = await createDummyUser();
    const removed = await createDummyUser();
    const name = "Common name";
    await Users.rawUpdateOne({_id: first._id}, {$set: {displayName: name, oldSlugs: ["older-name"]}});
    await Users.rawUpdateOne({_id: second._id}, {$set: {displayName: name}});
    await Users.rawUpdateOne({_id: removed._id}, {$set: {displayName: name, deleted: true}});
    const ref = `user:${first._id}`;
    const [duplicate, profile, canonical, alias, unavailable, ...invalid] = await fetchItems([
      {type: "user", name}, {type: "user", slug: first.slug}, {ref},
      {ref: "/api/user/older-name", fields: ["name"]}, {ref: `user:${removed._id}`},
      {ref, name}, {name}, {type: "user", slug: first.slug, name}, {type: "sequence", slug: first.slug},
    ]);
    expect(duplicate.status).toBe("ambiguous");
    expect(duplicate.candidates).toHaveLength(2);
    expect(duplicate.candidates).toEqual(expect.arrayContaining([
      {ref, slug: first.slug, name}, {ref: `user:${second._id}`, slug: second.slug, name},
    ]));
    expect(profile).toMatchObject({status: "ok", ref, name, title: name, slug: first.slug, body: ""});
    expect(canonical).toEqual(profile);
    expect(alias).toEqual({status: "ok", ref, name});
    expect(unavailable).toEqual({status: "unavailable"});
    for (const result of invalid) expect(result.status).toBe("invalid");
  });

  it("reads wiki-only entries, sequences and posts by public title, slug, reference and URL", async () => {
    const user = await createDummyUser({isAdmin: true});
    const context = createAdminContext({currentUser: user, forumType: "LessWrong"});
    const data = "The **public** body";
    const contents = {originalContents: {type: "markdown", data}} as const;
    const tag = await createDummyTag(user, {name: "Goodhart's Law", wikiOnly: true, description: contents});
    const post = await createDummyPost(user, {title: "A title", contents});
    const sequence = await createSequence({data: {title: post.title, contents}}, context);
    const refs = [`tag:${tag._id}`, `post:${post._id}`, `sequence:${sequence._id}`];
    const results = await fetchItems([
      {type: "tag", name: tag.name}, {type: "post", name: post.title}, {type: "sequence", name: sequence.title},
      {type: "tag", slug: tag.slug}, {type: "post", slug: post.slug}, {ref: `/s/${sequence._id}`},
      {ref: `/api/tag/${tag.slug}`}, {ref: `/api/sequence/${sequence._id}/post/${post._id}`},
      {ref: `/api/sequence/${sequence._id}`}, ...refs.map(ref => ({ref})),
    ]);
    for (const [index, result] of results.entries()) {
      expect(result).toMatchObject({status: "ok", ref: refs[index % 3], body: data});
    }
    const canonical = await fetchItems(results.slice(0, 3).map(({url}: {url: string}) => ({ref: url, fields: ["ref"]})));
    expect(canonical).toEqual(refs.map(ref => ({ref, status: "ok"})));

    await context.Tags.rawUpdateOne({_id: tag._id}, {$set: {adminOnly: true}});
    await context.Sequences.rawUpdateOne({_id: sequence._id}, {$set: {hidden: true}});
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {onlyVisibleToEstablishedAccounts: true}});
    const restricted = await fetchItems([
      ...refs.map(ref => ({ref})), {type: "tag", slug: tag.slug},
      {type: "post", name: post.title}, {type: "sequence", name: sequence.title},
    ]);
    for (const result of restricted) expect(result).toEqual({status: "unavailable"});
  });
});
