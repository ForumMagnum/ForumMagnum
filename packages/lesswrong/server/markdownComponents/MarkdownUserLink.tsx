export function MarkdownUserLink({user}: {
  user: {slug: string, displayName: string}|null
}) {
  if (!user) return <span>[Anonymous]</span>
  return <a href={`/users/${user.slug}`}>{user.displayName}</a>
}

export function MarkdownByline({authors}: {
  authors: Array<{slug: string, displayName: string} | null>
}) {
  return <>By {authors.map((author, index) => (
    <span key={author?.slug ?? index}>{index > 0 && ", "}<MarkdownUserLink user={author} /></span>
  ))}</>;
}
