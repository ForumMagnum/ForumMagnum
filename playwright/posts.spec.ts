import { test, expect } from "@playwright/test";
import { createNewPost, getUserKarma, loginNewUser, logout, publishPostFromPostEditPage, setPostContent, uniqueId, postActionsButtonSelector } from "./playwrightUtils";
import { getClassName } from "@/lib/jssStyles";
import type { LWPostsPageTopHeaderVoteStyles } from "@/components/votes/LWPostsPageTopHeaderVote";
import type { VoteArrowIconHollowStyles } from "@/components/votes/VoteArrowIconHollow";

test("create and edit post", async ({page, context}) => {
  await page.goto("/");
  await loginNewUser(context);
  await page.goto("/newPost");
  await page.waitForURL("/editPost*");

  // Create a post with a title and body
  const n = uniqueId.get();
  const title = `Test post ${n}`;
  const body = `Test body ${n}`;
  await setPostContent(page, {title, body});
  await publishPostFromPostEditPage({page, context});

  // Submitting navigates to the post page - check our new post is there
  await page.waitForURL(`/posts/**/test-post-${n}**`);
  await expect(page.getByText(title).first()).toBeVisible();
  await expect(page.getByText(body)).toBeVisible();

  // Click the edit button
  await page.locator(postActionsButtonSelector).first().click();
  await page.getByText("Edit", {exact: true}).click();
  await page.waitForURL("/editPost**");

  // Edit the post
  const newTitle = "Edited test post";
  const newBody = "Edited test body";
  await setPostContent(page, {title: newTitle, body: newBody});
  await publishPostFromPostEditPage({page, context});

  // Submitting navigates to the post page - check it has our edits
  await page.waitForURL("/posts/**/edited-test-post**");
  
  //title has .first() because the title is both a title element and in a flash message
  await expect(page.getByText(newTitle).first()).toBeVisible();
  await expect(page.getByText(newBody)).toBeVisible();
});

test("logged-out readers see a rendered Markdown draft through a share link", async ({page, context}) => {
  await loginNewUser(context);
  const response = await context.request.post("/graphql", {
    data: {
      query: `mutation CreateSharedDraft($data: CreatePostDataInput!) {
        createPost(data: $data) { data { _id linkSharingKey } }
      }`,
      variables: {
        data: {
          title: `Shared draft ${uniqueId.get()}`,
          draft: true,
          contents: { originalContents: { type: "markdown", data: "A **formatted** draft." } },
          sharingSettings: { anyoneWithLinkCan: "edit", explicitlySharedUsersCan: "comment" },
        },
      },
    },
  });
  const { data, errors } = await response.json();
  expect(errors).toBeUndefined();
  const { _id, linkSharingKey } = data.createPost.data;

  await logout(context);
  await page.goto(`/editPost?postId=${_id}&key=${linkSharingKey}`);
  await expect(page.locator("#postContent strong", { hasText: "formatted" })).toBeVisible();
});

test("can create 2 posts per day, but not 3", async ({page, context}) => {
  await page.goto("/");
  await loginNewUser(context);

  // Create two posts with a single user
  for (let i = 0; i < 2; i++) {
    await page.goto("/newPost");
    await page.waitForURL("/editPost*");
    await setPostContent(page, {title: `Test post ${i}`, body: `Test body ${i}`});
    await publishPostFromPostEditPage({page, context});
    await page.waitForURL("/posts/**");
  }

  // After creating two posts the post rate limit should be triggered
  await page.goto("/newPost");
  await expect(page.getByText("You can submit again in")).toBeVisible();
});

test("voting on a post gives karma", async ({page, context}) => {
  // Create and visit a new post
  await page.goto("/");
  await loginNewUser(context);
  const post = await createNewPost();
  const postAuthorId = post.author._id;
  expect(await getUserKarma(postAuthorId)).toBe(0);

  // Post should start with 1 karma from the author
  await page.goto(post.postPageUrl);
  const karmaDisplay = page.locator(`.${getClassName<LWPostsPageTopHeaderVoteStyles>("LWPostsPageTopHeaderVote", "voteScore")}`);
  await expect(karmaDisplay).toContainText("0");

  // Click the upvote button and give time for the page to update
  await page.locator(`.${getClassName<VoteArrowIconHollowStyles>("VoteArrowIconHollow", "up")}`).nth(1).click();
  await page.waitForTimeout(1000);

  // Post should now display  2 karma
  await expect(karmaDisplay).toContainText("1");

  // The post author should now have karma
  expect(await getUserKarma(postAuthorId)).toBe(1);
});

test("admins can move posts to draft", async ({page, context}) => {
  // Create and visit a new post
  const post = await createNewPost();
  await page.goto(post.postPageUrl);

  // The post is visible
  await expect(page.getByText(post.title).first()).toBeVisible();

  // An admin can move the post to draft
  await page.goto("/");
  await loginNewUser(context, {isAdmin: true});
  await page.goto(post.postPageUrl);
  await page.locator(postActionsButtonSelector).first().click();
  await page.getByText("Move to draft").click();
  await expect(page.getByText("[Draft]")).toBeVisible();

  // Non-admins now can't view the post
  await logout(context);
  await page.reload();
  await expect(page.getByText("404 Not Found")).toBeVisible();
  await expect(page.getByText(post.title)).not.toBeVisible();
});

test("cannot create posts with duplicate title", async ({page, context}) => {
  await page.goto("/");
  await loginNewUser(context);

  // Create a post with a title and body
  await page.goto("/newPost");
  const n = uniqueId.get();
  const title = `Test post ${n}`;
  const body = `Test body ${n}`;
  await setPostContent(page, {title, body});
  await publishPostFromPostEditPage({page, context});

  // Submitting navigates to the post page - check our new post is there
  // This will have a slug derived from the initial title, rather than the one we just set.
  await page.waitForURL(`/posts/**/test-post-${n}**`);
  await expect(page.getByText(title).first()).toBeVisible();
  await expect(page.getByText(body)).toBeVisible();

  // Create another post with the same title
  await page.goto("/newPost");
  await setPostContent(page, {title, body});
  await publishPostFromPostEditPage({page, context});

  // We should get an error
  const error = page.getByText("You recently published another post titled").first();
  await expect(error).toBeVisible();
});
