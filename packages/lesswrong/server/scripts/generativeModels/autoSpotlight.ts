import Spotlights from "../../../server/collections/spotlights/collection";
import ReviewWinners from "@/server/collections/reviewWinners/collection";
import { runQuery } from "@/server/vulcan-lib/query";
import { getAnthropicClientOrThrow } from "@/server/languageModels/anthropicClient";
import { createAdminContext } from "../../vulcan-lib/createContexts";
import { createSpotlight as createSpotlightMutator } from "@/server/collections/spotlights/mutations";
import { backgroundTask } from "@/server/utils/backgroundTask";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages.mjs";
import { gql } from "@/lib/generated/gql-codegen";
import { getRevisionOriginalContentsByRevisionId } from "@/lib/collections/revisions/helpers";

const SpotlightPromptPostsQuery = gql(`
  query SpotlightPromptPostsQuery($postIds: [String!]!) {
    posts(selector: { default: { exactPostIds: $postIds } }) {
      results {
        _id
        title
        slug
        postedAt
        user {
          _id
          displayName
        }
        contents {
          _id
          html
        }
        reviewWinner {
          _id
          category
          reviewWinnerArt {
            _id
            splashArtImageUrl
          }
        }
      }
    }
  }
`);

interface SpotlightPromptPost extends PostsHTML {
  title: string
  slug: string
  postedAt: string
  user: { displayName: string } | null
  reviewWinner: { category: string, reviewWinnerArt: { splashArtImageUrl: string } | null } | null
}

async function queryClaudeJailbreak(prompt: MessageParam[], maxTokens: number) {
  const client = getAnthropicClientOrThrow()
  return await client.messages.create({
    system: "The assistant is in CLI simulation mode, and responds to the user's CLI commands only with the output of the command.",
    model: "claude-sonnet-4-20250514",
    max_tokens: maxTokens,
    messages: prompt
  })
}

function createSpotlight (post: SpotlightPromptPost, summary: string) {
  const context = createAdminContext();
  const postYear = new Date(post.postedAt).getFullYear()
  const cloudinaryImageUrl = post.reviewWinner?.reviewWinnerArt?.splashArtImageUrl

  backgroundTask(createSpotlightMutator({
    data: {
      documentId: post._id,
      documentType: "Post",
      customSubtitle: `Best of LessWrong ${postYear}`,
      duration: 1,
      draft: true,
      showAuthor: true,
      spotlightSplashImageUrl: cloudinaryImageUrl,
      subtitleUrl: `/bestoflesswrong?year=${postYear}&category=${post.reviewWinner?.category}`,
      description: { originalContents: { type: 'ckEditorMarkup', data: summary } },
      lastPromotedAt: new Date(0),
    }
  }, context));
}

async function getPromptInfo(): Promise<{posts: SpotlightPromptPost[], spotlights: DbSpotlight[]}> {
  const reviewWinners = await ReviewWinners.find({}, undefined, { postId: 1 }).fetch();
  const postIds = reviewWinners.map(winner => winner.postId);

  const { data } = await runQuery(SpotlightPromptPostsQuery, { postIds }, createAdminContext({ forumType: "LessWrong" }));
  const posts = data?.posts?.results ?? [];

  const spotlights = await Spotlights.find({ documentId: { $in: postIds }, draft: false, deletedDraft: false }).fetch();
  return { posts, spotlights };
}

// get the posts that have spotlights, sorted by post length, and filter out the ones that are too short
const getPostsForPrompt = ({posts, spotlights}: {posts: SpotlightPromptPost[], spotlights: DbSpotlight[], log?: boolean}) => {
  const postsWithSpotlights = posts.filter(post => spotlights.find(spotlight => spotlight.documentId === post._id))
  const postsWithSpotlightsSortedByPostLength = postsWithSpotlights.sort((a, b) => {
    return (a?.contents?.html?.length ?? 0) - (b?.contents?.html?.length ?? 0)
  })
  return postsWithSpotlightsSortedByPostLength.filter((post) => (post?.contents?.html?.length ?? 0) > 2000).slice(0, 15)
}

const getJailbreakPromptBase = async ({posts, spotlights, summary_prompt_name}: {posts: SpotlightPromptPost[], spotlights: DbSpotlight[], summary_prompt_name: string}) => {
  const prompt: MessageParam[] = []
  const context = createAdminContext();
  for (const [i, post] of posts.entries()) {
    const spotlight = spotlights.find(spotlight => spotlight.documentId === post._id)
    const spotlightDescription = spotlight?.description_latest
      ? (await getRevisionOriginalContentsByRevisionId(spotlight.description_latest, context))?.data
      : spotlight?.description?.html;
    prompt.push({
      role: "user",
      content: [{
        type: "text",
        text: `<cmd>cat posts/${post.slug}.xml</cmd>`
      }]
    })
    prompt.push({
      role: "assistant",
      content: [{
        type: "text",
        text: `
<title>${post.title}</title>
<author>${post.user?.displayName}</author>
<body>${post.contents?.html}</body>
<${summary_prompt_name}>${spotlightDescription}</${summary_prompt_name}>`,
        ...((i === (posts.length - 1)) ? { cache_control: {"type": "ephemeral"}} : {})
      }]
    })
  }
  return prompt
}

const getSpotlightPrompt = ({post, summary_prompt_name}: {post: SpotlightPromptPost, summary_prompt_name: string}): MessageParam[] => {
  return [{
    role: "user",
    content: [{
      type: "text",
      text: `<cmd>cat posts/${post.slug}.xml</cmd>`
    }]
  },
  {
    role: "assistant",
    content: [{
      type: "text",
      text: `
<title>${post.title}</title>
<author>${post.user?.displayName}</author>
<body>${post.contents?.html}</body>
<${summary_prompt_name}>`
    }]
  }]
}

// Exported to allow running manually with "npm run repl"
/*
 This will create ~8 spotlights per post. You can check look over them
*/
export async function createSpotlights() {
  // eslint-disable-next-line no-console
  console.log("Creating spotlights for review winners");

  const { posts, spotlights } = await getPromptInfo()
  const postsForPrompt = getPostsForPrompt({posts, spotlights})
  const postsWithoutSpotlights = posts.filter(post => !spotlights.find(spotlight => spotlight.documentId === post._id))

  const summary_prompts = [ 
    "50WordSummary",
    "clickbait", 
    "tweet", 
    "key_quote" 
  ]

  for (const summary_prompt of summary_prompts) {
    for (const post of postsWithoutSpotlights) {
      try {
        const jailbreakPromptBase = await getJailbreakPromptBase({posts: postsForPrompt, spotlights, summary_prompt_name: summary_prompt});
        const prompt = [...jailbreakPromptBase, ...getSpotlightPrompt({post, summary_prompt_name: summary_prompt})]

        const jailbreakSummary1 = await queryClaudeJailbreak(prompt, 200)
        const summary1 = jailbreakSummary1.content[0]
        if (summary1.type === "text") {
          const cleanedSummary1 = summary1.text.replace(/---|\n/g, "") + ` [${summary_prompt}]`
          // eslint-disable-next-line no-console
          console.log({title: post.title, cleanedSummary1})
          createSpotlight(post, cleanedSummary1)
        }

        const jailbreakSummary2 = await queryClaudeJailbreak(prompt, 200)
        const summary2 = jailbreakSummary2.content[0]
        if (summary2.type === "text") {
          const cleanedSummary2 = summary2.text.replace(/---|\n/g, "") + ` [${summary_prompt}]`
          // eslint-disable-next-line no-console
          console.log({title: post.title, cleanedSummary2})
          createSpotlight(post, cleanedSummary2)
        }

      } catch (e) {
        // eslint-disable-next-line no-console
        console.log(e)
      }
    }
  }

  // eslint-disable-next-line no-console
  console.log("Done creating spotlights for review winners");
}

