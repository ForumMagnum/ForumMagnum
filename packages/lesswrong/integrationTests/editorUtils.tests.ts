import "./integrationTestSetup";
import { createDummyPost, createDummyUser } from "./utils";
import Revisions from "../server/collections/revisions/collection";
import { Posts } from "../server/collections/posts/collection";
import { runQuery } from "../server/vulcan-lib/query";
import { getLatestRev, syncDocumentWithLatestRevision } from "../server/editor/utils";
import { createAnonymousContext } from "../server/vulcan-lib/createContexts";
import { getRevisionOriginalContentsByRevisionId, getStoredOriginalContentsForRevision } from "@/lib/collections/revisions/helpers";
import { Images } from "../server/collections/images/collection";
import { saveOrUpdateLexicalRevision } from "../server/hocuspocus/hocuspocusCallbacks";
import { convertImagesInObject } from "../server/scripts/convertImagesToCloudinary";

async function getCurrentPostContents(postId: string) {
  const post = await Posts.findOne({_id: postId});
  if (!post?.contents_latest) {
    throw new Error("Post has no current revision");
  }
  return await getRevisionOriginalContentsByRevisionId(post.contents_latest, createAnonymousContext());
}

async function updatePost(user: DbUser, postId: string, newMarkup: string) {
  const query = `
    mutation PostsEdit {
      updatePost(
        selector: {_id:"${postId}"},
        data: {contents: {originalContents: {type: "ckEditorMarkup", data: "${newMarkup}"}}}
      ) {
        data {
          commentsLocked
        }
      }
    }
  `
  await runQuery(query, {}, {currentUser: user})
}

describe("syncDocumentWithLatestRevision", () => {
  it("updates with the latest revision", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost(user, {
      contents: {
        originalContents: {
          type: 'ckEditorMarkup',
          data: '<p>Post version 1</p>',
          yjsState: null
        }
      }
    })

    await updatePost(user, post._id, '<p>Post version 2</p>')
    await updatePost(user, post._id, '<p>Post version 3</p>')

    expect((await getCurrentPostContents(post._id))?.data).toMatch(/version 3/);

    const revisions = await Revisions.find({documentId: post._id}, {sort: {editedAt: 1}}).fetch()
    const lastRevision = revisions[revisions.length-1]
    const lastRevisionOriginalContents = lastRevision
      ? await getStoredOriginalContentsForRevision(lastRevision, createAnonymousContext())
      : null;
    expect(lastRevisionOriginalContents?.data).toMatch(/version 3/)
    await Revisions.rawRemove({_id: lastRevision._id})

    // Function we're actually testing
    await syncDocumentWithLatestRevision(Posts, post, 'contents', createAnonymousContext())

    expect((await getCurrentPostContents(post._id))?.data).toMatch(/version 2/);
  });
});

describe("editing a published post whose latest revision is 0.x", () => {
  it("creates a revision that logged-out readers can see", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost(user, {
      contents: {
        originalContents: {
          type: 'ckEditorMarkup',
          data: '<p>Post version 1</p>',
          yjsState: null
        }
      }
    })
    await Revisions.rawUpdateMany({documentId: post._id, fieldName: "contents"}, {$set: {version: "0.14.0", draft: false}});

    await updatePost(user, post._id, '<p>Post version 2</p>')

    const result = await runQuery(`{
      post(selector: {_id: "${post._id}"}) { result { contents { html version } } }
    }`, {}, createAnonymousContext());
    expect(result.data?.post.result.contents?.html).toMatch(/version 2/);
    expect(result.data?.post.result.contents?.version).toBe("1.0.0");
  });
});

describe("convertImagesInObject", () => {
  it("doesn't publish or supersede an autosave made after the post was saved", async () => {
    const user = await createDummyUser()
    const originalUrl = "https://example.com/autosave-race.png";
    const cdnHostedUrl = "https://res.cloudinary.com/test/autosave-race.png";
    const post = await createDummyPost(user, {
      contents: {
        originalContents: {
          type: 'lexical',
          data: `<p>Published text</p><img src="${originalUrl}">`,
          yjsState: null
        }
      }
    })
    await saveOrUpdateLexicalRevision("Posts", post._id, `<p>Unpublished text</p><img src="${originalUrl}">`, "", "LessWrong");
    await Images.rawInsert({ identifier: originalUrl, identifierType: "originalUrl", cdnHostedUrl, originalUrl: null });

    const context = createAnonymousContext();
    await convertImagesInObject("Posts", post._id, context);

    const result = await runQuery(`{
      post(selector: {_id: "${post._id}"}) { result { contents { html } } }
    }`, {}, createAnonymousContext());
    const publicHtml = result.data?.post.result.contents?.html;
    expect(publicHtml).toMatch(/Published text/);
    expect(publicHtml).toContain(cdnHostedUrl);

    const latestRevision = await getLatestRev(post._id, "contents", context);
    expect(latestRevision?.html).toMatch(/Unpublished text/);
  });
});
