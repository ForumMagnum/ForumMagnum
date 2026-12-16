import { markdownClasses, markdownResponse, renderReactToMarkdown } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { NextRequest } from "next/server";
import { MarkdownNode } from "@/server/markdownComponents/MarkdownNode";
import { markdownCollections, viewerCollection, type MarkdownCollectionName } from "@/server/reading/viewerCollections";

export async function renderCollectionMarkdown(req: NextRequest, name: MarkdownCollectionName): Promise<Response> {
  const resolverContext = await getContextFromReqAndRes({ req });
  const routePath = `/${name}`;
  const collection = await viewerCollection(name, resolverContext);
  if (!collection) {
    const markdown = await renderReactToMarkdown(
      <div>
        <div className={markdownClasses.title}>Collection Not Found</div>
        <div>No collection found for route: {routePath}</div>
      </div>,
      resolverContext.forumType
    );
    return new Response(markdown, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const descriptionMarkdown = collection.contents?.agentMarkdown || collection.contents?.plaintextDescription || "";

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>{markdownCollections[name].title}</div>
      <div>
        Collection URL (HTML): <a href={routePath}>{routePath}</a>
      </div>
      <div>
        Collection URL (Markdown): <a href={`/api${routePath}`}>{`/api${routePath}`}</a>
      </div>
      {collection.firstPageLink ? (
        <div>
          Start reading: <a href={collection.firstPageLink}>{collection.firstPageLink}</a>
        </div>
      ) : null}

      <h2>Description</h2>
      {descriptionMarkdown ? (
        <MarkdownNode markdown={descriptionMarkdown} />
      ) : (
        <div><em>No collection description available.</em></div>
      )}

      <h2>Books and Sequences</h2>
      {collection.books.length > 0 ? (
        <div>
          {collection.books.map(book => {
            return (
              <div key={book._id}>
                <h3>
                  {book.number !== undefined && book.number !== null ? `Book ${book.number}` : "Book"}
                  {book.title ? `: ${book.title}` : ""}
                </h3>
                {book.posts.length > 0 && <ul>
                  {book.posts.map(post => (
                    <li key={post._id}><a href={`/api${routePath}/${post.slug}`}>{post.title}</a></li>
                  ))}
                </ul>}
                {book.sequences.length > 0 ? (
                  <ul>
                    {book.sequences.map(sequence => {
                      return (
                        <li key={sequence._id}>
                          <a href={`/api/sequence/${sequence._id}`}>{sequence.title || sequence._id}</a>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div><em>No sequences listed for this book.</em></div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div><em>No books found in this collection.</em></div>
      )}
    </div>,
    resolverContext.forumType
  );
}
