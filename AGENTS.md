# AGENTS.md: ForumMagnum Codebase Patterns

This document explains some of the non-standard patterns, conventions, and abstractions used in the ForumMagnum codebase. ForumMagnum is a large web application built on NextJS with Apollo GraphQL and PostgreSQL, which is used to run LessWrong and the Alignment Forum.  (A pre-NextJS fork of the codebase runs the EA Forum.  Work on this codebase does not need to worry about accommodating forums other than LW and AF.) You should use that context to inform your understanding of what features are likely to exist, of the likely relationships between different abstractions, etc.

This document is not comprehensive.  When working on larger features or changes, look for several examples of similar types of code in the codebase to get a sense for the patterns, conventions, and coding style that are not fully described in this document.  Please always read those files yourself, rather than delegating to a subagent.  Here are some "types of code" of the kind that bear looking at previous examples:
- React components
- GraphQL query and mutation resolvers
- API routes
- Database migrations

One thing to keep in mind is that the codebase has evolved over time, and often has more than one pattern or convention in it for any particular thing.  If the preferred pattern for that concern isn't specified in this document, prefer the more modern one.  If it's not obvious which one is more modern, you can try checking git blame, or pausing and asking the developer.

Do not use deprecated fields or functions defined this codebase, even if existing code uses them in similar contexts.  In almost all such cases, there exist non-deprecated alternatives.  If you can't find an non-deprecated alternative, feel free to write your own but always explicitly leave a TODO comment indicating the developer should review this and flag it for the developer.

Reminder: after you finish making changes, go over them again to check whether any of them violated the style guide, and fix those violations if so.

## Path aliasing

By default, "@/*": ["./packages/lesswrong/*"].
We also have some aliasing for stub imports in tsconfig-server.json and tsconfig-client.json, which shouldn't come up much.
In the rest of this file, when referring to filenames, you can assume that `@` should be substitute for with `packages/lesswrong`.

## Collections & Schemas

Collections are our abstraction over database tables and GraphQL types. Each collection has a schema that defines a database table. Most (but not all) collections have associated GraphQL types and interfaces.

Collections must have:
- Schema definitions: `@/lib/collections/{collectionName}/newSchema.ts`
- Collection registration: `@/server/collections/{collectionName}/collection.ts`
- A usage in `@/server/collections/allCollections.ts`
- A usage in `@/lib/schema/allSchemas.ts`

Collections may have:
- GraphQL queries: `@/server/collections/{collectionName}/queries.ts`
- GraphQL mutations: `@/server/collections/{collectionName}/mutations.ts`
- Fragments: `@/lib/collections/{collectionName}/fragments.ts`
- Views: `@/lib/collections/{collectionName}/views.ts`

Each field can have a `database` spec (for PostgreSQL) and/or `graphql` spec (for the GraphQL API). If a field has a `database` section but no `graphql` section, it is not accesible via the graphql API. If a field has a graphql section but no database section, it must have a `resolver` function.

Database fields are typed with PostgreSQL types (`VARCHAR(27)`, `TEXT`, `BOOL`, `JSONB`, `TIMESTAMPTZ`, etc.)
GraphQL fields include permissions (`canRead`, `canUpdate`, `canCreate`) and optional resolvers
Custom resolvers can be defined inline for computed fields

### Example: Adding a Field with Custom Resolver

```typescript
// In @/lib/collections/posts/newSchema.ts

const schema = {
  // ... existing fields ...
  
  // Simple field with database storage and GraphQL exposure
  viewCount: {
    database: {
      type: "INTEGER",
      defaultValue: 0,
      nullable: false,
    },
    graphql: {
      // `outputType` can only be required if `canRead` includes `guests`.  Otherwise, it must be nullable.
      outputType: "Int!",
      // If `inputType` is not provided, it defaults to the value in `outputType`.
      // Therefore, if `outputType` is required, but you want `inputType` to be nullable,
      // you must manually specify it: `inputType: "Int"`.
      canRead: ["guests"],
      canUpdate: ["admins"],
      canCreate: ["admins"],
    },
  },
  
  // Computed field with custom resolver (no database storage)
  author: {
    graphql: {
      outputType: "User",
      canRead: ["guests"],
      // Regular resolver - runs in Node.js, can use loaders/context
      resolver: async (post, args, context) => {
        return await context.loaders.Users.load(post.userId);
      },
    },
  },
  
  // Field with resolver
  popularComments: {
    graphql: {
      outputType: "[Comment!]!",
      canRead: ["guests"],
      resolver: async (post, args, context) => {
        return await context.Comments.find(
          { postId: post._id, baseScore: { $gt: 10 } },
          { sort: { baseScore: -1 }, limit: 5 }
        ).fetch();
      },
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"Posts">>;

export default schema;
```

**See Also**:
- `@/lib/types/schemaTypes.ts` - Type definitions for schema specifications
- `@/lib/collections/{collectionName}/newSchema.ts` - A complete example schema
- `@/server/collections/{collectionName}/queries.ts` - Example queries file
- `@/server/collections/{collectionName}/mutations.ts` - Example mutation file

---

## Collection-Specific Queries & Views

**Purpose**: Views are named, reusable query patterns for collections. They define common selectors, sorts, and limits that can be referenced by name in both server and client code.

**Location**: `@/lib/collections/{collectionName}/views.ts`

**Key Concepts**:
- Views are defined as part of the GraphQL interface in `@/lib/collections/{collectionName}/queries.ts`, where each view has its own input type, all of which are then aggregated into a single "selector" type like `ChapterSelector`:
```typescript
input ChaptersSequenceChaptersInput {
  sequenceId: String
  limit: String
}

input ChapterSelector {
  default: EmptyViewInput
  SequenceChapters: ChaptersSequenceChaptersInput
}
```
- `EmptyViewInput` is a shared input type that is defined in `@/server/vulcan-lib/apollo-server/initGraphQL.ts` and doesn't need to be defined in the view file.  It should be used if a view doesn't have any parameters.
- Views need to have corresponding view functions defined in `@/lib/collections/{collectionName}/views.ts` and added to the `CollectionViewSet` in that file.
- Views are only used when using the "default" resolvers for a given collection (those returned `getDefaultResolvers`).  These are a "single" and "multi" resolver for the collection, which compile a GraphQL query into a SQL query and automatically handle permissions checks.
- Importantly, if you write queries which are well-modeled by "fetch one" or "fetch many" with basic selector/sorting/limiting, you *should* use `getDefaultResolvers` to define those queries.  See `pacakges/lesswrong/server/collections/chapters/queries.ts` for an example of how it should be structured. (Do not implement deprecated fields.)
  - Similarly, if you write mutations which are well-modeled as creating or updating a collection record, possibly with some additional associated business logic, you should follow the pattern in `packages/lesswrong/server/collections/chapters/mutations.ts`.  (But, similarly, do not use deprecated helper functions when implementing these for new collections.  Also avoid using `userCanDo` to check for permissions; in ~all cases it should be possible to check whether a user has permission by way of being an owner of the document, an admin, or a member of a group that's allowed to perform that action.)
- If you need an access pattern that is not well-modeled by "fetch one" or "fetch many" with basic selector/sorting/limiting, you should write and use a custom query resolver.  By convention, we put these into `@/server/resolvers/{concept}Resolvers.ts`.  You will need to add them to the `initGraphQL.ts` file.  Don't forget about manually applying relevant permissions checks before returning results to users, if applicable.

### Example: Defining and Using Views

```typescript
// In @/lib/collections/chapters/views.ts
declare global {
  interface ChaptersViewTerms extends ViewTermsBase {
    view: ChaptersViewName
    sequenceId?: string
  }
}

function SequenceChapters(terms: ChaptersSequenceChaptersInput) {
  return {
    selector: { sequenceId: terms.sequenceId },
    options: { sort: { number: 1, createdAt: 1 }, limit: terms.limit ?? 20 },
  };
};

export const ChaptersViews = new CollectionViewSet('Chapters', {
  SequenceChapters
});


// Usage in GraphQL (client-side):
const ChaptersFragmentMultiQuery = gql(`
  query multiChapterChaptersListQuery($selector: ChapterSelector, $limit: Int) {
    chapters(selector: $selector, limit: $limit) {
      results {
        ...ChaptersFragment
      }
      totalCount
    }
  }
`);
// Then, later, inside of a component...
const { data, loading } = useQuery(ChaptersFragmentMultiQuery, {
  variables: {
    selector: { SequenceChapters: { sequenceId } },
    limit: 100,
  },
});

```

---

## Client-Side GraphQL Queries

**Purpose**: Execute type-safe GraphQL queries from React components with proper TypeScript inference.

**Key Concepts**:
- Use `gql` from `@/lib/generated/gql-codegen` (not from `graphql-tag` or `@apollo/client`)
- Use `useQuery` from `@/lib/crud/useQuery` (wrapper around a relatively complicated replacement for Apollo's useQuery, which otherwise has the same interface)
- Query results are fully typed based on the generated types.  Do not use `as any` or any other type casts to work around type errors that seem to be caused by missing generated types.
- Style note: define queries at the top level of the component file they're used in, not nested inside the component function.  Exception: when the same query is used in multiple files, define it in a separate file.

**Important Notes**:
- Use fragments to share field selections across queries
- Our `useQuery` wrapper handles SSR with Suspense automatically

---


## Client-Side GraphQL Mutations

**Key Concepts**:
- Use `useMutation` from `@apollo/client/react` (standard Apollo hook)
- Define mutations at the top level of the file, same as queries, using `gql` from `@/lib/generated/gql-codegen`

---

## Collection-Based Querying

**Key Concepts**:
- For simple queries: use `Collection.find()` or `Collection.findOne()`
- Queries use MongoDB-style selectors (translated to SQL automatically)
- Use Repos when you need JOINs, CTEs, or complex SQL features

### Example: Simple Collection Queries

```typescript
// Simple queries using Collection methods
const recentPosts = await Posts.find({
  draft: false,
  postedAt: { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
}, {
  sort: { postedAt: -1 },
  limit: 10,
}).fetch();

// Single document
const post = await Posts.findOne({
  slug: "my-post-slug",
});
```

### Example: Complex Queries with Repos

```typescript
// In @/server/repos/PostsRepo.ts
import AbstractRepo from "./AbstractRepo";
import Posts from "@/server/collections/posts/collection";

class PostsRepo extends AbstractRepo<"Posts"> {
  constructor() {
    super(Posts);
  }
  
  // Query with parameters (use $(argName) syntax with a dictionary of args)
  async getPostsByTag(tagId: string, minScore: number): Promise<DbPost[]> {
    return this.any(`
      -- PostsRepo.getPostsByTag
      SELECT p.*
      FROM "Posts" p
      WHERE p."tagRelevance" ? $(tagId)
      AND (p."tagRelevance"->$(tagId))::integer >= $(minScore)
      AND p."draft" IS NOT TRUE
      ORDER BY p."postedAt" DESC
    `, { tagId, minScore });
  }
}

// Usage in resolver:
const taggedPosts = await context.repos.posts.getPostsByTag(tagId, 10);
```

**Important Notes**:
- Use parameterized queries with named parameters (e.g. $startDate, $endDate) for clarity and to prevent SQL injection

---


## Collection-Based Writes

**Purpose**: Insert and update records in the database from server-side code.

**Key Concepts**:
- **Raw methods** (`rawInsert`, `rawUpdateOne`, `rawUpdateMany`): Direct database operations, no side effects
- **Mutation functions** (`createCollectionName`, `updateCollectionName`): Wrapped operations with validation, callbacks, denormalization, etc.
- **By default, use mutation functions when they exist** - they handle important business logic.
- Only use raw methods when you explicitly want to bypass all the associated logic

### Example: Raw Database Operations

```typescript
// Direct insert - no callbacks, no validation, no denormalization
const postId = await Posts.rawInsert({
  title: "My Post",
  userId: currentUser._id,
  draft: true,
  contents: null,
  // Must provide all required fields
});

// Direct update - no callbacks
await Posts.rawUpdateOne(
  { _id: postId },
  { $set: { draft: false, postedAt: new Date() } }
);

// Update many documents
await Posts.rawUpdateMany(
  { userId: authorId, draft: true },
  { $set: { deletedDraft: true } }
);
```

### Example: Using Mutation Functions (Preferred)

```typescript
// Usage in a resolver or server-side code:
const newComment = await createComment({
  data: {
    postId: post._id,
    contents: {
      originalContents: {
        type: "html",
        data: "<p>My comment</p>"
      }
    },
    parentCommentId: null,
  }
}, context);
```

**When to Use Which**:
- **Use mutation functions** (createX/updateX) when:
  - Creating/updating user-facing content (posts, comments, etc.)
  - You need validation, notifications, or denormalization
  - The document type has business rules or side effects
  
- **Use raw methods** when:
  - Bulk data imports
  - Migrations
  - Internal/system updates
  - You explicitly want to skip all business logic

**See Also**:
- `@/server/collections/comments/mutations.ts` - Examples of relatively involved create and update mutation functions

---

## Background Tasks

In server-side code, it is not safe to `void` a promise because the serverless environment may halt a server process after the conclusion of the current request. If you run asynchronous server-side code where you don't wish `await` a result, wrap the promise in `backgroundTask(p)`. This guarantees that the server will not terminate before the promise resolves (other than during timeouts or severe crashes) by awaiting it from inside `next/server/after`.

There are no other guarantees about the code inside the promise; it may start immediately, or may be deferred util a later stage of processing the request, or may start after the request has finished. On the client, `backgroundTask(p)` is equivalent to `void p`.

Background tasks are typically used for mutations that do not affect the current request, such as updating search indexes, creating notifications, analytics, etc.

Implementation: `@/server/utils/backgroundTask.ts`

---

## Package Manager

We use npm. Arguments starting with `-` must come after a `--` separator (e.g. `npm run unit -- path/to/test.ts --runInBand`); without it, npm consumes them instead of passing them to the script, and doesn't report an error. To run a binary that has no `package.json` script, use `npx --no <bin>`.

Every package with its own `package.json` and lockfile needs its own `.npmrc` with `legacy-peer-deps=true`. The root's setting is inherited through the environment by the installs that `scripts/postinstall.sh` runs, so a package without one resolves peers differently depending on how it's installed, and `npm ci` can fail when run directly.

---

## Code Generation

**Key Commands**:
- `npm run generate` - See below for when to run this.
- `npm run create-collection -- PascalCasedPluralObjects` - Create a new collection with all boilerplate files.  This is a rare operation; only do this if you're creating a new collection from scratch.

**When to run `npm run generate`**:
- After adding a field to any schema file (`newSchema.ts`)
- After modifying any GraphQL type definitions
- After adding a new collection view
- After creating a new custom GraphQL resolver
- After adding new collections
- After adding a new page.ts or route.ts under `app/`
- Before running type checks or builds

---

## Migrations

A migration is required for any change that modifies the database schema. Automatic migrations are at `@/server/migrations/yyyymmddThhmmss.migrationName.ts`; these are run automatically when a new version is deployed, inside a github action runner. Migrations are created from a template by running `npm run migrate -- create migrationName`. There are also "manual migrations", which are run manually by developers with `npm run repl`. Manual migrations are used when a migration performs operations that could time out if run inside a github action runner.

Migrations are run before the new version is deployed, without downtime, so if a migration modifies the database schema it must be backwards-compatible with the immediately preceding deployment. Eg, if a new column is added it must have a default value, and if a column is deleted it must have already been unused. If a schema change can't be made backwards-compatible, this might require using a manual migration that will be run after deployment finishes, or splitting a PR into two stages that will be deployed separately.

---

## Scripts

In the course of your work, you may occasionally decide (or be asked) to write and/or run scripts.  Despite being a NextJS codebase, we support running scripts that import arbitrary parts of the codebase via `npm run repl`.  If the script you're writing doesn't import any part of the codebase, then you don't need to use `npm run repl` - run it however you normally would.  If it does (for example, because it wants to talk to our database), then you should write it in the `packages/lesswrong/scripts/` directory and export the entrypoint function so that it can be invoked via the repl.  Default to running scripts against the dev db (via `npm run repl -- dev lw`) unless explicitly asked to do otherwise.

---

## Server and Client Code

Files in app/ are React server components and route handlers.
Files in @/components are mostly client components and are used on the client and during SSR. If a component is used directly from a page in app/, it should probably be a client component by default ("use client") at the top.  If a page benefits from having substantial server component functionality, that functionality should either be written in the page.tsx file itself, or in a component in the same directory as the page.tsx file.  Some components defined in @/components don't have the "use client" directive, mostly because they were written before the codebase was moved to NextJS.
Files in @/server are server-side-only.
Files in @/lib and @/themes are shared between client and server.
If a server-only or client-only file is imported from the wrong context, and the import uses a path starting with @ like @/server or @/client, it will be redirected to a stub file in @/stubs. This allows shared code, eg in schema files, to import server-only code safely. Stub files typically export the same functions, but throw exceptions if you call any of them. In some cases the stub file may contain an implementation of the same functionality, but using browser APIs. If a file may have some of its imports redirected to stubs, it must typecheck both with and without the redirection.

---

## Fragments

Fragments are reusable field selections that can be shared across queries. They're typically defined in `@/lib/collections/{collectionName}/fragments.ts`. Fragment names correspond to Typescript types with the same name, which are created by `npm run generate`. A fragment can be used inside any graphql query by writing `...FragmentName`. These are expanded at codegen time by `npm run generate`.
Fragments can inherit from other fragments using `...ParentFragmentName`. 
If a fragment corresponds to a database object, it must have (or inherit a fragment that has) an `_id` field to be stored correctly in the apollo-client cache.
If a query will load many results or is on a performance-sensitive page such as the front page, try to use the smallest suitable fragment to minimize loading time. When adding a field to existing fragments, try to add it to the most specific suitable fragment, to avoid downloading that field on pages that do not need it.

### Loading Patterns

Collections are accessed via context in GraphQL resolvers:

```typescript
// In a GraphQL resolver
async resolver(root, args, context: ResolverContext) {
  const { Posts, Comments, currentUser } = context;
  
  // Collection findOne
  const post = await Posts.findOne(args.postId);
  // Collection find (many) with limit, sorting, and a projection to reduce bandwidth usage if you don't need most of the fields
  const postIdsAndTitles = await Posts.find(
    { userId: currentUser._id },
    { limit: 10, sort: { postedAt: -1 } },
    { _id: 1, title: 1 }
  );
  
  // Repos for complex queries
  const topPosts = await context.repos.posts.getTopPosts(10);
  
  // DataLoaders for batched loading (prevents N+1).
  // Collection DataLoaders can only be used to look up collection records by their primary key (_id).
  // Results are cached within the context of a single request, so if you update a record in the middle of a request
  // and then fetch it with a DataLoader, it might be stale unless you explicitly cleared that DataLoader's cache.
  const author = await context.loaders.Users.load(post.userId);
  
  return post;
}
```

---

## Permissions

Permissions are checked at the GraphQL field level using the `canRead`, `canUpdate`, `canCreate` specifications in schemas. Important helper function:
- `accessFilter{Single,Multiple}` - Used on the server to run both document-level and field-level access filters on one or multiple collection-shaped documents.  Important to use when defining a custom field `resolver` (automatically applied to the outputs of `sqlResolver` executions) or a custom query resolver that returns collection-shaped objects, or data derived from collection-shaped objects.

Helper functions used on both the client and server:
- `userIsAdmin(user)` - Check admin status
- `userOwns(user, document)` - Check ownership

---

## Component Styling

Components are styled with Tailwind, with the classes written on the element:
```typescript
import classNames from 'classnames';

const LABEL_CLASSES = "text-[12px] text-dim";

const TestComponent = ({selected, className}: {
  selected: boolean
  className?: string
}) => {
  return <div className={classNames(
    "flex gap-2 rounded-sm p-4 hover:bg-grey-alpha/10",
    selected ? "text-primary-main" : "text-normal",
    className,
  )}>
    <span className={LABEL_CLASSES}>Foo</span>
    <span className={LABEL_CLASSES}>Bar</span>
  </div>;
};
```
If an element has multiple classes or conditional classes, combine them with the `classNames` function.
Write classes where they're used. If the same ones are used in several places, put them in a constant, and export it if other components share it (like `TAG_CHIP_CLASSES`).
Where classes that set the same property depend on a condition, write them as alternatives, like the color above, rather than writing one that's meant to override the other (see "Which styles win").
A comment about styles goes above the `className` attribute, or above the string that it's about in a call to `classNames`.
If a component needs HoCs or memoization applied, use `export default registerComponent("TestComponent", TestComponent, {})`, but only wrap components this way if an HoC or memoization is used.
Do not use inline the `style` attribute on JSX elements for styling purposes unless you need to do something dynamic that would be deeply impractical to implement with classes.

### Tailwind

- Classes are written the standard way, with no prefix: `flex hover:bg-grey-100 md:p-4`. Class names have to appear in full in the source; Tailwind can't see one assembled at runtime (`p-${n}`).
- Tailwind's rules are global, so a utility restyles anything on the page that has a class of the same name, including markup we don't write: stored post HTML, CKEditor, Lexical's theme classes, Excalidraw and other libraries. (JSS classes are safe; `Component-key` is never a utility name.) The names known to be taken are in `tailwindTheme.ts`, and Tailwind never generates them: `table`, `table-cell`, `container`, `static`, `size-full` and `text-justify`. Each has an alias with a `tw-` prefix that does work (`tw-table`, `md:tw-static`); a lint rule flags the plain name and `--fix` rewrites it. Don't give markup that isn't styled by Tailwind a class name that's also a utility, and when adding a theme token, check that the utility it creates isn't already something's class name (`text-small` and `text-tiny` are CKEditor's).
- The theme is in `@/themes/tailwindTheme.ts`, and replaces Tailwind's defaults rather than adding to them. A class that isn't in the theme generates nothing, without an error, so `rounded-lg` and `bg-red-500` do nothing. After changing the theme, run `npm run generate`.
- Sizes are in px rather than rem: `--spacing` is 4px, so `p-4` is 16px. Breakpoints `sm` to `xl` are the same as in `@/lib/breakpoints`; there are no `tiny` or `smallish` variants. Use arbitrary values for sizes that aren't on a scale: `text-[14px]`. `text-body2` is the font size of `type-body2`, for text that keeps the font it inherits. `max-w-section` is the width of the main column on most pages, `max-w-post-column` is that of a post's text, and `max-w-column` is that of the column the text is centered in. For part of an arbitrary value, use `--theme()`: `w-[calc(100%_-_--theme(--container-section))]`.
- `hover:` also applies on touch devices, where an element stays hovered after it's tapped. (Tailwind's default is to leave touch devices out.) Links are dimmed on hover by a global rule that works this way, so `hover:opacity-100` has to as well in order to cancel it.
- `after:` and `before:` create the pseudo-element. To restyle one that another class creates, use `[&::after]:`, which doesn't.
- `translate-*`, `scale-*` and `rotate-*` set the CSS properties of those names, not `transform`. So a transition has to list them (`transition-transform` does), a `transitionend` event has their name, and a `transform` in an inline style or a keyframe is added to them instead of replacing them.
- To style an element depending on the state of one of its ancestors, name the ancestor with `group/some-name`, and use `group-hover/some-name:` on the element.
- Keyframes go in `@/themes/animations.css`, and are used like `animate-[name_1s_ease]`. Their names are global.
- There's no Preflight (Tailwind's CSS reset). Don't assume the defaults it would've set, like `display: block` on images.
- In emails, the classes in an email component's markup are compiled when the email is rendered, into static CSS that gets inlined. A class that can't be expressed that way (eg `calc` mixing units) throws when rendering. Email clients only support a limited subset of CSS. HTML from the database (a post's body, a comment) has to go in through `EmailContentItemBody` or `markEmbeddedHtml`, so that its classes aren't compiled.
- User content must not be able to use utilities. Most tags in `sanitize` have a class allowlist; on the ones that accept any class (`a`, `figure`, `section`), it strips class names shaped like a utility, including the `tw-` aliases. Don't add a utility's name to an allowlist.

### Class names that selectors refer to

Some elements have a class name in the form `Component-part` (`Chip-label`) next to their utilities. It has no styles of its own; something else refers to it, such as a selector in another component (`[&_.Chip-label]:py-1`), the global styles, a playwright test, or saved HTML. Search for it before renaming or removing it. If you write a selector that refers to an element in another component, add a name like this to the element. It has to be written out in full, and there's a unit test that every name in a selector is on some element. (In JSS, the names are those of the style keys, so the elements have them already.)

### Which styles win

The order in which classes are written on an element makes no difference.
- Between two utilities, Tailwind's own ordering decides. One with a variant (`hover:`, `md:`, `dark:`) wins over one without, and one for fewer properties (`pt-2`, `border-t`) wins over one for more (`p-4`, `border`), but don't rely on the order of two for the same properties (`hidden` and `inline-block`). That includes when one is passed to a component as its `className`, and the component sets the same property itself: use the important modifier there (`p-4!`).
- Between a utility and a JSS class with the same specificity, **JSS wins**, because its styles come later in the page. The exception is sheets with a negative `stylePriority`, which come before Tailwind's stylesheet. Those are base styles, which are meant to be overridden, such as those of Material-UI components, `ContentStyles`, `ForumIcon` and `CommentFrame`.
- Global rules for `a:hover`, `input:focus` and `textarea:focus` win over a utility without a variant. For a link to stay underlined it needs `hover:underline`, and for an input to keep its border it needs `focus:border`.
- `ContentStyles` has rules for `a:hover` and `a:visited`, which win over `[&_a]:text-dim` in the same way. Inside of it, use `[&_a]:text-dim!`.
- Some of the `type-*` classes set margins (`type-title`, `type-subtitle`, `type-display1` and others). `mt-0` and `mb-0` override those, but `m-0` doesn't.
- To set the size of a `ForumIcon`, use `[--icon-size:16px]`. If a `size-*` or `w-*` applies to it as well, that one wins, so use `size-4!` in that case.
- `outline-none` also affects an outline that's set by a variant. To replace the focus outline, write `outline-none focus-visible:outline-2 focus-visible:outline-solid`.

### Colors

Colors are defined as part of the theme, as `theme.palette.colorName`; see `@/themes/defaultPalette.ts`. If you use a palette color, it will be automatically inverted in dark mode.  Whenever possible, prefer to use existing colors defined in our palette.

In Tailwind, colors mirror the palette. Most sections of it are exposed; if you need a color that isn't, add it to `getPaletteTokens` in `tailwindTheme.ts`:
- `theme.palette.text.dim` is `text-dim`
- `theme.palette.background.paper` is `bg-paper`
- `theme.palette.panelBackground.default` is `bg-panel-default`
- `theme.palette.primary.main` is `primary-main`, as in `text-primary-main` or `border-primary-main`. Note that `text-primary` is `theme.palette.text.primary`, which isn't the same thing.
- `theme.palette.grey[600]` is `grey-600`
- `theme.palette.greyAlpha(0.1)` is `grey-alpha/10`, as in `bg-grey-alpha/10`

Use `dark:` for anything that changes in dark mode other than by its palette color changing, including a switch to a different palette color (`text-lw-tertiary-main dark:text-grey-1000`). It follows the user's theme setting, not just their OS.

A color that's not from the palette still has to work in dark mode:
- If it's different in dark mode, write it with `light-dark`: `text-[light-dark(#123,#edf)]`.
- If it's the same in both modes, put the class in a call to `safeForDarkMode`: `safeForDarkMode("bg-[#c0a688]")`. It doesn't do anything other than tell the unit test for this that it's intended.
- If a component is always light or always dark, put a comment that starts with `// allowNonThemeColors` after its imports, which turns the test off for that file.

Where part of a page has its own color scheme (a message bubble, the email preview), use `scheme-light` and `scheme-dark`. Palette colors and `light-dark` follow that, but `dark:` goes by the page's theme.

Add something to the theme if it varies by forum, or if several components share it and its name says what it's for. Otherwise, write the value where it's used. Shades that aren't for anything in particular are `grey-600` and `grey-alpha/30`; don't add numbered names for them (like `dim3`).

### Typography

The default font (`theme.typography.commentStyle`) is set on `<body>` and inherited, so most components shouldn't set a font. Set one only where it wouldn't be inherited: inside something with a different font (like a post body), or on a form control (`<button>`, `<input>`, etc). Numerals are the exception: AF's lining numerals aren't on `<body>`, so where AF should have them (as in comments), add the class `type-content-numerals`, which does nothing on LW.

For text styles, use the `type-*` classes, which are generated from `theme.typography`: `"type-body2 type-post"`. Utilities for a single property (`text-dim`, `font-medium`) override them. Where two of them set the same property, `type-comment` and `type-post` win over the ones that set a size (like `type-body2`), whatever order they're written in. The font families are `font-sans`, `font-serif`, `font-header` and `font-mono`.

For things styled like a post or comment, use `ContentStyles`, or the hooks in the same file if the element is rendered by something else.

### JSS

Components used to be styled with JSS, and a few things still are: HTML that we don't put classes on (post bodies, the text editors, third-party widgets), global styles, and designs that Tailwind can't express or that would be too long to read as class names. Don't use it for anything else in new code. Define styles like so:
```typescript
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
const styles = defineStyles('ComponentName', (theme: ThemeType) => ({
  root: {
    '& .third-party-widget': {
      background: theme.palette.greyAlpha(0.1),
    },
  },
}));
```
Then, inside the component, call `const classes = useStyles(styles);` and use `classes.root`.

- Colors are `theme.palette.text.dim`, `theme.palette.greyAlpha(.3)` and so on, or `light-dark(#e2f1f4,#28383e)` or `safeForDarkMode("#c0a688")` if they're not from the palette. For a component that's always light or always dark, pass `allowNonThemeColors: true` in the options of `defineStyles`.
- Fonts are CSS variables: `fontFamily: "var(--lw-font-sans)"`, or `--lw-font-serif`, `--lw-font-header` or `--lw-font-mono`. There's a unit test that every `--lw-` variable is defined somewhere.
- `$name` refers to another style key in the same sheet. For an element that's styled with Tailwind, use `.ComponentName-name` instead, and write that name on the element.
- Don't spread groups of properties into a component's styles (`...theme.typography.body2`, `...someSharedStyles(theme)`), which puts another copy of them in the stylesheet for each component. Put a shared class on the element instead, next to the component's own class. In a nested selector, list the selectors together (`'& img, & hr': {...}`), or assign a shared object directly (`'& hr': hrStyles(theme)`).
- To vary something inside a component from outside of it, have the component read a CSS variable with a default (`--separator-bullet-spacing`, `--icon-size`).
- For a property that depends on the theme, use `property: theme.dark ? a : b` instead of spreading a conditional object. Styles can't contain null or undefined (there's a test for this), so if there's no value that's right for one of the cases, spread `...(theme.dark && {...})`.

The remaining spreads are in `stylePiping.ts`, `globalStyles.ts` and `ContentStylesValues.ts`, which put together the styles for HTML we don't put classes on. If you add to those, check that a selector isn't already a key in what you're spreading into: the later one replaces the whole rule, rather than being merged with it.

---

## Paths and Navigation

Use `useLocation` if you need to get anything related to the current client-side location, i.e. pathname, query parameters, hash, etc.  This is the interface of the object it returns:
```typescript
export type RouterLocation = {
  location: SegmentedUrl,
  pathname: string,
  url: string,
  hash: string,
  params: Record<string, string>,
  query: Record<string, string>, // TODO: this should be Record<string,string|string[]>; any client-side code using this needs to be aware it might get an array.  That won't be the case 99% of the time, though.
};
```

See `@/components/next/ClientAppGenerator.tsx` for more details about how the value returned by it is computed, if anything unusual comes up.

Use `useNavigate` for performing client-side navigations.  You need to preserve all parts of the path that you don't want changed, i.e. just providing a hash will delete any query parameters if they aren't also provided.  See `@/lib/routeUtil.tsx` for more details if needed.

## Editor

The current default editor provided to users is our implementation of lexical.  Other supported editors are ckEditor (the previous default editor, now only supported for existing documents that were written in ckEditor), markdown, and html (admin-only).  We used to support DraftJS and no longer do, but some older documents may still be written in DraftJS (these are autoconverted to lexical when opened).  If working on editor features, assume lexical is the editor in question unless otherwise specified (or strongly suggested by the surrounding context).

## Subagent Guidance

We are not token-constrained and do not need to save money.  As such, strongly prefer to use subagents of the same model family and version as you, even for basic exploration tasks, rather than using smaller/cheaper subagents.

## Database Design

When doing work that involves updating the database schema, strongly prefer normalized designs.  Almost everything should be at least 4NF or 5NF by default, absent compelling reasons otherwise.  (You should approximately never propose using a jsonb field, and very rarely propose using an array field.)  Our existing schema violates this rule in several places, but those were mostly poor design choices made earlier, rather than decisions that should be taken as examples to follow.

## Unit Tests

Unit tests should only be committed in cases where you encounter an actual bug in unit-testable code which can faithfully be reproduced via a failing unit test, or in cases where the user explicitly requests a unit test.  Do not add tests just to increase test coverage, or tests that test trivial functionality, implementation details, or code paths whose correctness in practice depend on external resources (such as database queries) that would be mocked or stubbed out during the tests.  (There's no issue with creating temporary test files for real-time testing/verification purposes; they just shouldn't be committed to the codebase.)  If you find that you've committed unit tests which don't meet the criteria in the first sentence, please remember to clean them up before committing your code.

## Fail loud and early

All code should fail loud and early when encountering unexpected or invalid invariants, rather than trying to "make things work".  Adding additional schema, complexity, or epicycles in order to avoid the need for a `throw` is almost never the right move - similarly, for trying to preserve backwards-compatibility when explicitly changing business logic or data models.  (We should avoid ever _losing_ data, but when practical this should be handled via migrations rather than by writing code that supports both legacy and new invariants.)

Another random thing that falls into this bucket: it's almost never the case that having any sort of fallback value for a missing environment variable is correct.

## Comments

Do not add new comments to the code, unless you are documenting a non-obvious property of a complicated state machine, or a very subtle behavior that was previously broken.  If you add new comments in the course of writing code that don't satisfy that criteria, please remember to clean them up before committing your changes.

## Style / Conventions
Never apply `as any` type casts, and try very hard to avoid any other type casts.  Consider whether you are applying a type cast because you've forgotten to run `npm run generate`.  If you absolutely must apply a type cast somewhere, always leave the following comment above it:
```typescript
// TODO: I AM AN INSTANCE OF ${MODEL_NAME} AND HAVE APPLIED A TYPE CAST HERE BECAUSE I COULDN'T MAKE IT WORK OTHERWISE, PLEASE FIX THIS
```

Never add new inline dynamic imports (i.e. `await import(...)` or `require(...)`).
Strongly prefer to avoid writing classes to encapsulate functionality.  Write top-level functions and only export those that are meant to be used by other parts of the codebase.
Strongly prefer to avoid declaring inline functions that capture scope; declare them at the top of the module and pass in all the necessary dependencies.  This does not include standard React component patterns like `useEffect` callbacks and defining event handlers inside of the component; those are fine.
Avoid writing code with high "cognitive complexity" for humans trying to read it.  Make judicious use of intermediate declarations with clear variable names rather than, for example, trying to stuff a five-layer-deep inline expression into a function argument.  Nested ternaries and ternaries that are evaluating some kind of complex expression(s) in their branches are especially pernicious.
If you need to combine multiple classNames, use `import classNames from 'classnames';` rather than combining them via template string.
Prefer interfaces to types where possible.
Prefer functional and concise assignments and declarations, unless there would be a substantial performance impact or other meaningful downside from doing so.
If you have a choice between writing an implementation that relies on mutation and an implementation which doesn't, pick the second one if it has no meaningful downsides in performance, correctness, comprehensibility, and maintainability.
Do not create barrel import/export files.
Do not use `ReturnType<...>`.  Instead, check the return type of the relevant function and use that type directly (with an additional import, if necessary).
If you have access to the typescript LSP, strongly prefer to use the tools it provides to check for type errors in files that you've changed while in the middle of coding, rather than using the project's top-level `npm run lint` or `npm run tsc` (which can take up to 30 seconds).  You should use the project-level command after finishing an entire feature, if you've made any changes to types/type signatures that might have been used from elsewhere in the codebase.
Avoid using `npx [command]`, like `npx jest` or `npx tsc`, if there's an appropriate command in our package.json that seems like it's intended to perform the relevant function.  (In those two cases, it'll be `npm run unit -- [test-file-path]` and `npm run tsc`.)
When asked to conduct a code review against `master`, ensure any diffs you perform are against `origin/master`, not against local `master`, which might be out of date.

Reminder: after you finish making changes, go over them again to check whether any of them violated the style guide, and fix those violations if so.


## Working in this codebase

**Work from latest master.** `git fetch` before branching, base branches on
`origin/master`, and diff against `origin/master` (three-dot merge-base diffs) — a stale
local `master` produces diffs that silently revert other people's merged work. Update
branches by merging `origin/master` into them, never by rebasing — merges keep the
accurate historical record. Do not rewrite published history (no rebase, no
force-push).

The goal when authoring is a diff that would survive a senior review with zero comments.
That reviewer asks, in order: (1) should this code exist at all? (2) does the codebase
already have a way to do this? (3) is the logic in the right layer, implemented exactly
once? (4) only then — is it correct? Grade your diff against the smaller diff an
experienced team member would have written.

**Extend, don't add sideways.** A common failure mode of agent-written code is growing
the codebase sideways: adding a parallel function/mechanism next to an existing one because changing
the existing one feels riskier. (Classic shapes: a copy-pasted query helper differing in
one constant; a second client-side cache added beside the first, both left active.)
Before adding any function, module, or mechanism, name the existing thing it most
resembles and extend it — or state in one sentence why you can't.

**Protect shared abstractions from local convenience.** A feature can work correctly
while making the shared code it uses harder to understand and safely reuse. Repeated
one-off flags, special cases, and escape hatches accumulate into an implicit contract
that every future caller must learn. Before extending shared code, state its responsibility
and decide whether the new behavior belongs there or with the caller. Keep domain-specific
state and policy with their owner; share coherent capabilities with explicit semantics.
Options must compose predictably: avoid hidden coupling, ambiguous combinations, and
parameters that silently disable other behavior. When the contract needs to change,
reshape it deliberately and review all consumers instead of layering on another exception.
Judge the result by the abstraction left for future callers, not just whether the current
feature works. The more widely code is shared, the stronger this standard should be.

**Policy predicates exactly once.** Visibility, permission, eligibility, and "does X
relate to Y" conditions get one implementation — including inside SQL strings. (Failure
shape: the same visibility condition hand-written into four queries, which then drift.)

**Fail loud and early.** Throw on unexpected or invalid invariants rather than "making
things work." No fallback values for missing env vars; no backwards-compat shims when
business logic changes (migrate the data instead); no epicycles added to avoid a `throw`.

**Configure only what the task varies.** Constants stay constants until a second real
consumer appears; each knob adds schema, UI, and admin burden for as long as it exists.
(Failure
shape: "make the copy editable" becoming thirteen per-kind settings.) For each new
setting ask: who will ever set this to a non-default value, and when? No concrete answer
→ it's a constant.

**App-level fallbacks: replace, don't accrete.** When a fix adds a second detector,
listener, or fallback for the same condition, remove the first or comment why both are
needed. "Can't hurt" is not a reason.

**Fix the trap, not just your instance.** When something in the codebase made you write
the wrong thing — a shadowing name, a misleading default, two near-identical helpers —
fix that thing in the same PR or name the follow-up PR. A fix at your own call site warns
exactly one reader.

**Session hygiene.** The PR presents the final state, not the history: squash migrations
to final form; delete scratch scripts, debug scaffolding, and analysis files; no drive-by
changes to unrelated code inside a feature diff. End every session with each changed file
assigned to a nameable PR or reverted. Small fixes surfaced by the work belong in the
current PR, not a someday list.

**Correct despite the checks.** For any new code, reflect on how it could fail and be
incorrect despite passing all existing checks.

**Answer every review comment.** When you act on a reviewer's comment — or decide not
to — say so on the PR: reply on the thread stating what changed or why you didn't, and
resolve it. For top-level review comments, post a response comment. Never fix silently.

**Finally: re-review your own diff** end to end — including untracked files — against
this document before finishing, and fix what you find. Passing typecheck and lint is
necessary, not sufficient.
